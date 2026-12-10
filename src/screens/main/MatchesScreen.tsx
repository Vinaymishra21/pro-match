import { memo, useCallback, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { DarkBackground } from '../../components/DarkBackground';
import { useTopInset } from '../../hooks/useTopInset';
import { ReportSheet } from '../../components/ReportSheet';
import { EmptyState } from '../../components/EmptyState';
import { WovnnLoader } from '../../components/WovnnLoader';
import { useBoost } from '../../hooks/useBoost';
import { isProUser } from '../../utils/entitlements';
import { useAuth } from '../../hooks/useAuth';
import { blockUser, getMatches, unmatch } from '../../services/apiService';
import { professionTheme } from '../../theme/professionTheme';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import type { MainTabParamList, MatchRecord, RootStackParamList } from '../../types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Matches'>,
  NativeStackScreenProps<RootStackParamList>
>;

// Tab focus refetches are skipped if the last good load is this fresh.
const FOCUS_STALE_MS = 30_000;

// "now" / "14m" / "3h" / "Mon" / "Dec 3" — compact last-activity stamp.
function shortTime(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const ms = Date.now() - d.getTime();
  if (Number.isNaN(ms)) return '';
  const min = Math.floor(ms / 60000);
  if (min < 1) return 'now';
  if (min < 60) return `${min}m`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}h`;
  if (min < 60 * 24 * 6) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function Avatar({ item, size }: { item: MatchRecord; size: number }) {
  const styles = useThemedStyles(makeStyles);
  const photo = item.user.photos?.[0];
  const theme = professionTheme(item.user.profession);
  const dims = { width: size, height: size, borderRadius: size / 2 };
  if (photo) {
    return (
      <Image
        source={{ uri: photo }}
        style={[styles.avatarBase, dims]}
        contentFit="cover"
        cachePolicy="memory-disk"
        transition={180}
        recyclingKey={item.id}
      />
    );
  }
  return (
    <View style={[styles.avatarBase, dims, { backgroundColor: theme.soft }]}>
      <Text style={[styles.avatarLetter, { color: theme.accent, fontSize: size * 0.4 }]}>
        {(item.user.name || '?').charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

const MatchRow = memo(function MatchRow({
  item,
  onOpen,
  onActions
}: {
  item: MatchRecord;
  onOpen: (item: MatchRecord) => void;
  onActions: (item: MatchRecord) => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const theme = professionTheme(item.user.profession);
  const locked = Boolean(item.chatLocked);
  const unread = item.unreadCount || 0;
  const when = shortTime(item.lastMessageAt || item.createdAt);

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
      onPress={() => onOpen(item)}
      onLongPress={() => onActions(item)}
      delayLongPress={300}
      accessibilityRole="button"
      accessibilityLabel={`${item.user.name}${unread ? `, ${unread} unread` : ''}${locked ? ', Pro needed to chat' : ''}`}
    >
      <Avatar item={item} size={56} />
      <View style={styles.rowText}>
        <View style={styles.nameLine}>
          <Text style={[styles.name, unread > 0 && styles.nameUnread]} numberOfLines={1}>
            {item.user.name}
          </Text>
          {when ? <Text style={[styles.when, unread > 0 && styles.whenUnread]}>{when}</Text> : null}
        </View>
        <View style={styles.metaLine}>
          <Text style={styles.meta} numberOfLines={1}>
            {theme.emoji}  {locked ? 'Pro unlocks chat across worlds' : item.user.profession}
          </Text>
          {locked ? (
            <Feather name="lock" size={14} color={colors.gold} />
          ) : unread > 0 ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>{unread > 99 ? '99+' : unread}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
});

export function MatchesScreen({ navigation }: Props) {
  const { token, user } = useAuth();
  const { busy: boostBusy, activate: activateBoost } = useBoost();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const topPad = useTopInset();
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [reportTarget, setReportTarget] = useState<MatchRecord | null>(null);
  const lastLoadRef = useRef(0);

  const load = useCallback(async () => {
    try {
      const res = await getMatches(token);
      setMatches(res.matches || []);
      setError('');
      lastLoadRef.current = Date.now();
    } catch (loadError) {
      setError((loadError as Error).message);
    } finally {
      setLoaded(true);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      if (Date.now() - lastLoadRef.current < FOCUS_STALE_MS) return;
      load();
    }, [load])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
  }, [load]);

  const openMatch = useCallback(
    (item: MatchRecord) => {
      if (item.chatLocked) {
        navigation.navigate('Paywall', { focus: 'pro' });
        return;
      }
      navigation.navigate('Chat', {
        matchId: item.id,
        matchName: item.user.name || 'Chat',
        matchUserId: item.user.id
      });
    },
    [navigation]
  );

  async function doUnmatch(item: MatchRecord) {
    setMatches((prev) => prev.filter((m) => m.id !== item.id)); // optimistic
    try {
      await unmatch(item.id, token);
    } catch (err) {
      Alert.alert('Could not unmatch', (err as Error).message);
      load();
    }
  }

  async function doBlock(item: MatchRecord) {
    setMatches((prev) => prev.filter((m) => m.id !== item.id)); // optimistic
    try {
      await blockUser(item.user.id, token);
    } catch (err) {
      Alert.alert('Could not block', (err as Error).message);
      load();
    }
  }

  // Long-press a match → safety actions. Ref keeps the row callback stable.
  const actionsRef = useRef<(item: MatchRecord) => void>(() => {});
  actionsRef.current = (item: MatchRecord) => {
    const name = item.user.name || 'this person';
    Alert.alert(name, 'Manage this match', [
      { text: 'Report', onPress: () => setReportTarget(item) },
      {
        text: 'Unmatch',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Unmatch?', `You'll no longer see ${name} or your conversation.`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Unmatch', style: 'destructive', onPress: () => doUnmatch(item) }
          ])
      },
      {
        text: 'Block',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Block?', `${name} won't be able to see or contact you, and you won't see them.`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Block', style: 'destructive', onPress: () => doBlock(item) }
          ])
      },
      { text: 'Cancel', style: 'cancel' }
    ]);
  };
  const openMatchActions = useCallback((item: MatchRecord) => actionsRef.current(item), []);

  const renderItem = useCallback(
    ({ item }: { item: MatchRecord }) => <MatchRow item={item} onOpen={openMatch} onActions={openMatchActions} />,
    [openMatch, openMatchActions]
  );

  // New = no message yet. They get the avatar rail; the rest are conversations.
  const fresh = matches.filter((m) => !m.lastMessageAt);
  const conversations = matches.filter((m) => m.lastMessageAt);

  const header = (
    <View>
      <View style={styles.header}>
        <Text style={styles.kicker}>CONNECTIONS</Text>
        <Text style={styles.title}>Matches</Text>
        <Text style={styles.subtitle}>
          {matches.length
            ? `${matches.length} connection${matches.length > 1 ? 's' : ''} · hold to manage`
            : 'Your connections live here'}
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      {fresh.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>NEW MATCHES</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {fresh.map((m) => (
              <Pressable
                key={m.id}
                style={({ pressed }) => [styles.railItem, pressed ? { opacity: 0.7 } : null]}
                onPress={() => openMatch(m)}
                onLongPress={() => openMatchActions(m)}
                delayLongPress={300}
                accessibilityRole="button"
                accessibilityLabel={`New match ${m.user.name}${m.chatLocked ? ', Pro needed to chat' : ''}`}
              >
                <View style={[styles.railRing, m.chatLocked ? styles.railRingLocked : null]}>
                  <Avatar item={m} size={64} />
                  {m.chatLocked ? (
                    <View style={styles.railLock}>
                      <Feather name="lock" size={10} color={colors.gold} />
                    </View>
                  ) : null}
                </View>
                <Text style={styles.railName} numberOfLines={1}>
                  {(m.user.name || '').split(' ')[0]}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {matches.length > 0 ? (
        <Text style={styles.sectionLabel}>CONVERSATIONS</Text>
      ) : null}
      {matches.length > 0 && conversations.length === 0 ? (
        <Text style={styles.quietNote}>No conversations yet — tap a new match to say hello.</Text>
      ) : null}
    </View>
  );

  return (
    <DarkBackground>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[styles.list, { paddingTop: topPad + spacing.md }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          !loaded ? (
            <View style={styles.center}>
              <WovnnLoader message="Gathering your matches" />
            </View>
          ) : error || matches.length > 0 ? null : (
            <EmptyState
              icon="message-circle"
              title="Your first match is close"
              body="When a like is mutual, the conversation opens here. A Boost puts you at the front of the deck for half an hour."
              primary={{ title: boostBusy ? 'Boosting…' : 'Boost my profile', icon: 'zap', onPress: activateBoost }}
              secondary={
                isProUser(user)
                  ? { title: 'Read the Wovnn Guide', icon: 'book-open', onPress: () => navigation.navigate('Guide', { topic: 'profile' }) }
                  : { title: 'See Wovnn Pro', icon: 'star', onPress: () => navigation.navigate('Paywall', { focus: 'pro' }) }
              }
            />
          )
        }
      />

      <ReportSheet
        visible={Boolean(reportTarget)}
        userId={reportTarget?.user.id}
        name={reportTarget?.user.name || 'this person'}
        onClose={() => setReportTarget(null)}
        onReported={(blocked) => {
          if (blocked && reportTarget) {
            setMatches((prev) => prev.filter((m) => m.id !== reportTarget.id));
          }
        }}
      />
    </DarkBackground>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
    header: { marginBottom: spacing.lg },
    kicker: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.5, color: c.gold, marginBottom: 6 },
    title: { fontFamily: fonts.displayBold, fontSize: 33, lineHeight: 40, color: c.text, letterSpacing: -0.6 },
    subtitle: { fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 20, color: c.textMuted, marginTop: 4 },
    error: { fontFamily: fonts.sansMedium, fontSize: 13, color: c.danger, marginTop: spacing.sm },
    section: { marginBottom: spacing.lg },
    sectionLabel: {
      fontFamily: fonts.sansBold,
      fontSize: 10.5,
      letterSpacing: 1.5,
      color: c.textMuted,
      marginBottom: spacing.sm
    },
    rail: { gap: spacing.md, paddingRight: spacing.lg },
    railItem: { width: 72, alignItems: 'center' },
    railRing: {
      padding: 3,
      borderRadius: 40,
      borderWidth: 1.5,
      borderColor: c.brandBorder
    },
    railRingLocked: { borderColor: c.champagneLine },
    railLock: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.champagneLine,
      alignItems: 'center',
      justifyContent: 'center'
    },
    railName: { fontFamily: fonts.sansSemiBold, fontSize: 12.5, color: c.text, marginTop: 6 },
    quietNote: { fontFamily: fonts.displayItalic, fontSize: 15, lineHeight: 22, color: c.textMuted, marginTop: 2 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border
    },
    rowPressed: { opacity: 0.6 },
    avatarBase: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: c.surface },
    avatarLetter: { fontFamily: fonts.display },
    rowText: { flex: 1, marginLeft: 14 },
    nameLine: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.xs },
    name: { flexShrink: 1, fontFamily: fonts.display, fontSize: 18, color: c.text },
    nameUnread: { fontFamily: fonts.displayBold },
    when: { fontFamily: fonts.sans, fontSize: 12, color: c.textMuted },
    whenUnread: { color: c.brandText, fontFamily: fonts.sansSemiBold },
    metaLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs, marginTop: 3 },
    meta: { flex: 1, fontFamily: fonts.sans, fontSize: 13.5, color: c.textMuted },
    unreadBadge: {
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      paddingHorizontal: 6,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primary
    },
    unreadBadgeText: { fontFamily: fonts.sansBold, color: '#FFFFFF', fontSize: 11 },
    center: { paddingVertical: spacing.xxl, alignItems: 'center' }
  });
