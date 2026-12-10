import { memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentRef, type Ref } from 'react';
import { ActivityIndicator, Alert, FlatList, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { DarkBackground } from '../../components/DarkBackground';
import { useTopInset } from '../../hooks/useTopInset';
import { VerifiedTick } from '../../components/VerifiedTick';
import { ReportSheet } from '../../components/ReportSheet';
import { useAuth } from '../../hooks/useAuth';
import { useUnread } from '../../context/UnreadContext';
import { blockUser, getMessages, markMessagesRead, sendMessage, unmatch } from '../../services/apiService';
import { getSocket } from '../../services/socket';
import { professionTheme } from '../../theme/professionTheme';
import { ThemedStatusBar, useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import { buildPromptOpeners, ICEBREAKERS, promptPrefill } from './openers';
import type { DiscoverProfile, MessageRecord, RootStackParamList } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Chat'>;

// A local, not-yet-confirmed message (optimistic send) carries `pending`.
type ChatMessage = MessageRecord & { pending?: boolean };

function formatTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatLastSeen(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? `last seen ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
    : `last seen ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
}

// ——— Message bubble (memoised: typing/presence never re-render the list) ———
const Bubble = memo(function Bubble({ item, mine }: { item: ChatMessage; mine: boolean }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.bubbleRow, mine ? styles.bubbleRowMine : styles.bubbleRowOther]}>
      <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther, item.pending && styles.bubblePending]}>
        <Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>{item.text}</Text>
        <View style={styles.metaRow}>
          <Text style={[styles.timestamp, mine && styles.timestampMine]}>{formatTime(item.createdAt)}</Text>
          {mine ? (
            item.pending ? (
              <Feather name="clock" size={10} color={colors.onInk} style={styles.receipt} />
            ) : item.readAt ? (
              <Text style={[styles.timestamp, styles.timestampMine]}>· Read</Text>
            ) : (
              <Feather name="check" size={11} color={colors.onInk} style={styles.receipt} />
            )
          ) : null}
        </View>
      </View>
    </View>
  );
});

// ——— Composer: owns its own text state so keystrokes don't re-render the list ———
type ComposerHandle = { prefill: (text: string) => void };

function Composer({
  ref,
  onSend,
  onTyping
}: {
  ref?: Ref<ComposerHandle>;
  /** Resolves false when the send failed — the text is restored. */
  onSend: (text: string) => Promise<boolean>;
  onTyping: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [text, setText] = useState('');
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  useImperativeHandle(ref, () => ({
    prefill: (next: string) => {
      setText(next);
      inputRef.current?.focus();
    }
  }));

  const canSend = Boolean(text.trim());

  async function send() {
    const trimmed = text.trim();
    if (!trimmed) return;
    setText('');
    const ok = await onSend(trimmed);
    // Restore on failure so the user doesn't lose it (unless they typed anew).
    if (!ok) setText((cur) => cur || trimmed);
  }

  return (
    <View style={styles.composer}>
      <TextInput
        ref={inputRef}
        value={text}
        onChangeText={(next) => {
          setText(next);
          onTyping();
        }}
        placeholder="Write something kind…"
        placeholderTextColor={colors.textMuted}
        style={styles.composerInput}
        multiline
        // RN-web renders a 2-row textarea by default; native grows from one line.
        numberOfLines={Platform.OS === 'web' ? 1 : undefined}
        onSubmitEditing={send}
      />
      <Pressable
        onPress={send}
        disabled={!canSend}
        hitSlop={6}
        style={({ pressed }) => [styles.sendBtn, canSend ? styles.sendBtnOn : null, pressed ? { opacity: 0.8 } : null]}
        accessibilityRole="button"
        accessibilityLabel="Send message"
      >
        <Feather name="arrow-up" size={18} color={canSend ? '#FFFFFF' : colors.textFaint} />
      </Pressable>
    </View>
  );
}

export function ChatScreen({ route, navigation }: Props) {
  const { token, user } = useAuth();
  const { refresh: refreshUnread } = useUnread();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const topPad = useTopInset();
  const { matchId, matchName, matchUserId } = route.params;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [otherUser, setOtherUser] = useState<DiscoverProfile | null>(null);
  const [error, setError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const [otherOnline, setOtherOnline] = useState(false);
  const [otherLastSeen, setOtherLastSeen] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const composerRef = useRef<ComposerHandle>(null);
  // Only auto-scroll to the bottom for NEW messages, never when prepending history.
  const pendingScrollEnd = useRef(false);
  // Timers: auto-clear a stale "typing" flag, and debounce my own typing-stop.
  const typingClearRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const myId = user?.id;

  // Append a server message, de-duping by id. The sender also receives its own
  // broadcast over the socket: if that echo beats the REST response, it takes
  // the place of my matching pending (optimistic) bubble instead of doubling it.
  const appendMessage = useCallback((message: MessageRecord) => {
    pendingScrollEnd.current = true;
    setMessages((prev) => {
      if (prev.some((m) => m.id === message.id)) return prev;
      const i = prev.findIndex((m) => m.pending && m.senderId === message.senderId && m.text === message.text);
      if (i < 0) return [...prev, message];
      const next = prev.slice();
      next[i] = message;
      return next;
    });
  }, []);

  // Older-history pagination: fetch the page before our oldest message and
  // prepend it. maintainVisibleContentPosition keeps the scroll from jumping.
  const loadOlder = useCallback(async () => {
    const oldest = messages[0]?.createdAt;
    if (!oldest || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await getMessages(matchId, token, oldest);
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [...(res.messages || []).filter((m) => !seen.has(m.id)), ...prev];
      });
      setHasMore(Boolean(res.hasMore));
    } catch {
      // Non-fatal: keep what we have; the user can retry by scrolling again.
    } finally {
      setLoadingOlder(false);
    }
  }, [messages, loadingOlder, matchId, token]);

  // Initial history via REST.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setError('');
        const response = await getMessages(matchId, token);
        if (active) {
          pendingScrollEnd.current = true;
          // Keep any optimistic bubble sent before history arrived.
          setMessages((prev) => [...(response.messages || []), ...prev.filter((m) => m.pending)]);
          setHasMore(Boolean(response.hasMore));
          setOtherUser(response.otherUser ?? null);
          // Opening marked their messages read server-side → sync the tab badge.
          refreshUnread();
        }
      } catch (loadError) {
        if (active) setError((loadError as Error).message);
      }
    })();
    return () => {
      active = false;
    };
  }, [matchId, token]);

  // Live updates via Socket.IO: join the match room, listen for new messages.
  useEffect(() => {
    if (!token) return undefined;

    const socket = getSocket(token);
    const handleNew = (message: MessageRecord) => {
      if (message.matchId !== matchId) return;
      appendMessage(message);
      // Their message arrived while I'm viewing → mark read + sync the badge.
      if (message.senderId !== myId) {
        markMessagesRead(matchId, token).then(refreshUnread).catch(() => {});
      }
    };
    // The other person opened the chat → mark my delivered messages as read.
    const handleRead = (payload: { matchId: string; readerId: string; readAt: string }) => {
      if (payload.matchId !== matchId || payload.readerId === myId) return;
      setMessages((prev) =>
        prev.map((m) => (m.senderId === myId && !m.readAt && !m.pending ? { ...m, readAt: payload.readAt } : m))
      );
    };
    // The other person is typing (auto-clears if their "stopped" event is lost).
    const handleTyping = (payload: { matchId: string; userId: string; typing: boolean }) => {
      if (payload.matchId !== matchId || payload.userId === myId) return;
      setOtherTyping(payload.typing);
      if (typingClearRef.current) clearTimeout(typingClearRef.current);
      if (payload.typing) typingClearRef.current = setTimeout(() => setOtherTyping(false), 4000);
    };
    // The other person's online/last-seen status (only their id is ever sent here).
    const handlePresence = (payload: { userId: string; online: boolean; lastSeen: string | null }) => {
      if (payload.userId === myId) return;
      setOtherOnline(payload.online);
      setOtherLastSeen(payload.lastSeen || null);
    };
    const joinRoom = () => socket.emit('match:join', matchId);

    joinRoom();
    socket.on('message:new', handleNew);
    socket.on('messages:read', handleRead);
    socket.on('typing', handleTyping);
    socket.on('presence', handlePresence);
    socket.on('connect', joinRoom); // re-join after a reconnect

    return () => {
      socket.emit('match:leave', matchId);
      socket.off('message:new', handleNew);
      socket.off('messages:read', handleRead);
      socket.off('typing', handleTyping);
      socket.off('presence', handlePresence);
      socket.off('connect', joinRoom);
      if (typingClearRef.current) clearTimeout(typingClearRef.current);
    };
  }, [matchId, token, appendMessage, myId, refreshUnread]);

  function confirmUnmatch() {
    Alert.alert('Unmatch?', `You'll no longer see ${matchName} or this conversation.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unmatch',
        style: 'destructive',
        onPress: async () => {
          try {
            await unmatch(matchId, token);
            navigation.goBack();
          } catch (e) {
            Alert.alert('Could not unmatch', (e as Error).message);
          }
        }
      }
    ]);
  }

  function openActions() {
    Alert.alert(matchName, 'Manage this match', [
      { text: 'Report', onPress: () => setReportOpen(true) },
      { text: 'Unmatch', style: 'destructive', onPress: confirmUnmatch },
      {
        text: 'Block',
        style: 'destructive',
        onPress: () => {
          if (!matchUserId) {
            Alert.alert('Unavailable', 'Reopen this chat from Matches to block.');
            return;
          }
          Alert.alert('Block?', `${matchName} won't be able to see or contact you.`, [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Block',
              style: 'destructive',
              onPress: async () => {
                try {
                  await blockUser(matchUserId, token);
                  navigation.goBack();
                } catch (e) {
                  Alert.alert('Could not block', (e as Error).message);
                }
              }
            }
          ]);
        }
      },
      { text: 'Cancel', style: 'cancel' }
    ]);
  }

  const emitTyping = useCallback(
    (typing: boolean) => {
      if (!token) return;
      getSocket(token).emit('typing', { matchId, typing });
    },
    [token, matchId]
  );

  // Emit "typing" as the user types; debounce a "stopped" after 2s of no input.
  const handleTyping = useCallback(() => {
    emitTyping(true);
    if (typingStopRef.current) clearTimeout(typingStopRef.current);
    typingStopRef.current = setTimeout(() => emitTyping(false), 2000);
  }, [emitTyping]);

  // Optimistic send: show a pending bubble now, swap in the server copy after.
  const handleSend = useCallback(
    async (trimmed: string) => {
      if (typingStopRef.current) clearTimeout(typingStopRef.current);
      emitTyping(false);
      const tmpId = `tmp-${Date.now()}`;
      pendingScrollEnd.current = true;
      setMessages((prev) => [
        ...prev,
        { id: tmpId, matchId, senderId: myId || 'me', text: trimmed, createdAt: new Date().toISOString(), pending: true }
      ]);
      try {
        const response = await sendMessage(matchId, trimmed, token);
        const server = response.message;
        setMessages((prev) => {
          if (!server) return prev.map((m) => (m.id === tmpId ? { ...m, pending: false } : m));
          // The socket echo may already have replaced the temp bubble.
          if (prev.some((m) => m.id === server.id)) return prev.filter((m) => m.id !== tmpId);
          const i = prev.findIndex((m) => m.id === tmpId);
          if (i < 0) return [...prev, server];
          const next = prev.slice();
          next[i] = server;
          return next;
        });
        return true;
      } catch (sendError) {
        setMessages((prev) => prev.filter((m) => m.id !== tmpId));
        Alert.alert('Message not sent', (sendError as Error).message);
        return false;
      }
    },
    [emitTyping, matchId, myId, token]
  );

  const renderItem = useCallback(
    ({ item }: { item: ChatMessage }) => <Bubble item={item} mine={item.senderId === myId} />,
    [myId]
  );

  // Opener suggestions for an empty chat: riff on their profile, or an icebreaker.
  const promptOpeners = useMemo(() => buildPromptOpeners(otherUser), [otherUser]);
  const firstName = matchName?.split(' ')[0] || 'them';
  const pickOpener = useCallback((prefill: string) => composerRef.current?.prefill(prefill), []);

  const openers = useMemo(
    () => (
      <View style={styles.openerWrap}>
        <Text style={styles.openerKicker}>A NEW THREAD</Text>
        <Text style={styles.openerTitle}>Break the ice</Text>
        <Text style={styles.openerSub}>Skip the “hi” — open with something they’ll want to reply to.</Text>

        {promptOpeners.length > 0 ? (
          <>
            <Text style={styles.openerGroup}>Riff on {firstName}’s profile</Text>
            {promptOpeners.map((o) => (
              <Pressable
                key={o.id}
                style={({ pressed }) => [styles.promptCard, pressed ? { opacity: 0.7 } : null]}
                onPress={() => pickOpener(promptPrefill(o))}
                accessibilityRole="button"
              >
                <Text style={styles.promptLabel}>{o.label}</Text>
                <Text style={styles.promptAnswer} numberOfLines={2}>
                  “{o.answer}”
                </Text>
                <View style={styles.promptCtaRow}>
                  <Feather name="corner-down-right" size={13} color={colors.brandText} />
                  <Text style={styles.promptCta}>Reply to this</Text>
                </View>
              </Pressable>
            ))}
          </>
        ) : null}

        <Text style={styles.openerGroup}>Or try an icebreaker</Text>
        <View style={styles.chipWrap}>
          {ICEBREAKERS.map((line) => (
            <Pressable
              key={line}
              style={({ pressed }) => [styles.chip, pressed ? styles.chipPressed : null]}
              onPress={() => pickOpener(line)}
              accessibilityRole="button"
            >
              <Text style={styles.chipText}>{line}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    ),
    [styles, colors, promptOpeners, firstName, pickOpener]
  );

  const avatar = otherUser?.photos?.[0];
  const theme = professionTheme(otherUser?.profession);
  const presence = otherTyping
    ? 'typing…'
    : otherOnline
    ? 'Online now'
    : otherLastSeen
    ? formatLastSeen(otherLastSeen)
    : otherUser?.profession || 'Matched · say hello';

  return (
    <DarkBackground>
      <ThemedStatusBar />
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={0}
        style={styles.flex}
      >
        <View
          style={[
            styles.container,
            // Floor insets.top: edge-to-edge Android can report it as 0.
            { paddingTop: topPad + spacing.xs, paddingBottom: insets.bottom + spacing.sm }
          ]}
        >
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => navigation.goBack()}
              hitSlop={12}
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Feather name="chevron-left" size={20} color={colors.text} />
            </Pressable>
            {avatar ? (
              <Image source={{ uri: avatar }} style={styles.headerAvatar} contentFit="cover" cachePolicy="memory-disk" transition={180} />
            ) : (
              <View style={[styles.headerAvatar, { backgroundColor: theme.soft }]}>
                <Text style={[styles.headerAvatarLetter, { color: theme.accent }]}>
                  {(matchName || '?').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.headerCenter}>
              <View style={styles.nameRow}>
                <Text style={styles.heading} numberOfLines={1}>
                  {matchName}
                </Text>
                {otherUser?.professionVerified ? <VerifiedTick size={14} /> : null}
              </View>
              <View style={styles.presenceRow}>
                {otherOnline && !otherTyping ? <View style={styles.onlineDot} /> : null}
                <Text style={[styles.headerSub, otherTyping && styles.headerSubActive]} numberOfLines={1}>
                  {presence}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={openActions}
              hitSlop={12}
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}
              accessibilityRole="button"
              accessibilityLabel="Match options"
            >
              <Feather name="more-horizontal" size={20} color={colors.text} />
            </Pressable>
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.messageList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
            scrollEventThrottle={200}
            onScroll={(e) => {
              if (e.nativeEvent.contentOffset.y < 60 && hasMore && !loadingOlder) loadOlder();
            }}
            onContentSizeChange={() => {
              if (pendingScrollEnd.current) {
                pendingScrollEnd.current = false;
                listRef.current?.scrollToEnd({ animated: true });
              }
            }}
            ListHeaderComponent={loadingOlder ? <ActivityIndicator style={styles.olderSpinner} color={colors.textMuted} /> : null}
            ListEmptyComponent={openers}
          />

          <Composer ref={composerRef} onSend={handleSend} onTyping={handleTyping} />
        </View>
      </KeyboardAvoidingView>

      <ReportSheet
        visible={reportOpen}
        userId={matchUserId}
        name={matchName}
        onClose={() => setReportOpen(false)}
        onReported={(blocked) => {
          if (blocked) navigation.goBack();
        }}
      />
    </DarkBackground>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    container: { flex: 1, paddingHorizontal: spacing.lg },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingBottom: spacing.sm,
      marginBottom: spacing.xs,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border
    },
    iconBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border
    },
    headerAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      backgroundColor: c.surface
    },
    headerAvatarLetter: { fontFamily: fonts.display, fontSize: 17 },
    headerCenter: { flex: 1 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%' },
    heading: { flexShrink: 1, fontFamily: fonts.display, fontSize: 18, lineHeight: 23, color: c.text },
    presenceRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
    onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.success },
    headerSub: { fontFamily: fonts.sans, fontSize: 12, color: c.textMuted, flexShrink: 1 },
    headerSubActive: { color: c.brandText, fontFamily: fonts.sansSemiBold },
    messageList: { paddingTop: spacing.sm, paddingBottom: spacing.md, flexGrow: 1 },
    olderSpinner: { paddingVertical: spacing.sm },
    openerWrap: { paddingTop: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
    openerKicker: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.5, color: c.gold },
    openerTitle: { fontFamily: fonts.displayBold, fontSize: 26, lineHeight: 32, letterSpacing: -0.4, color: c.text },
    openerSub: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 21, color: c.textMuted, marginBottom: spacing.xs },
    openerGroup: {
      fontFamily: fonts.sansBold,
      fontSize: 10.5,
      letterSpacing: 1.4,
      textTransform: 'uppercase',
      color: c.textMuted,
      marginTop: spacing.sm
    },
    promptCard: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 20,
      padding: spacing.md,
      gap: 6
    },
    promptLabel: { fontFamily: fonts.sansSemiBold, fontSize: 12, color: c.textMuted },
    promptAnswer: { fontFamily: fonts.displayItalic, fontSize: 16, lineHeight: 22, color: c.text },
    promptCtaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
    promptCta: { fontFamily: fonts.sansSemiBold, fontSize: 12.5, color: c.brandText },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    chip: {
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: 22,
      paddingHorizontal: 14,
      paddingVertical: 10,
      maxWidth: '100%'
    },
    chipPressed: { backgroundColor: c.surfaceStrong },
    chipText: { fontFamily: fonts.sansMedium, fontSize: 13, color: c.text },
    bubbleRow: { flexDirection: 'row', marginBottom: 6 },
    bubbleRowMine: { justifyContent: 'flex-end' },
    bubbleRowOther: { justifyContent: 'flex-start' },
    bubble: { maxWidth: '80%', borderRadius: 22, paddingHorizontal: 15, paddingTop: 10, paddingBottom: 7 },
    bubbleMine: { backgroundColor: c.ink, borderBottomRightRadius: 6 },
    bubbleOther: { backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderBottomLeftRadius: 6 },
    bubblePending: { opacity: 0.55 },
    bubbleText: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 21, color: c.text },
    bubbleTextMine: { color: c.onInk },
    metaRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 4, marginTop: 3 },
    timestamp: { fontFamily: fonts.sans, fontSize: 10.5, color: c.textMuted },
    timestampMine: { color: c.onInk, opacity: 0.65 },
    receipt: { opacity: 0.65 },
    composer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: spacing.xs,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 26,
      paddingLeft: spacing.md,
      paddingRight: 5,
      paddingVertical: 5,
      marginTop: spacing.xs
    },
    composerInput: {
      flex: 1,
      minHeight: 40,
      maxHeight: 120,
      paddingTop: 10,
      paddingBottom: 10,
      color: c.text,
      fontFamily: fonts.sans,
      fontSize: 15
    },
    sendBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surfaceStrong
    },
    sendBtnOn: { backgroundColor: c.primary },
    error: { fontFamily: fonts.sansMedium, fontSize: 13, color: c.danger, marginBottom: spacing.sm }
  });
