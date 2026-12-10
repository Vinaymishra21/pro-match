import { EmptyState } from '../../components/EmptyState';
import { memo, useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { DarkBackground } from '../../components/DarkBackground';
import { useTopInset } from '../../hooks/useTopInset';
import { MatchCelebration, type MatchInfo } from '../../components/MatchCelebration';
import { ProfileDetailModal } from '../../components/ProfileDetailModal';
import { WovnnLoader } from '../../components/WovnnLoader';
import { useAuth } from '../../hooks/useAuth';
import { getIncomingLikes, revealLiker, swipeProfile } from '../../services/apiService';
import { ApiError } from '../../services/apiClient';
import { professionTheme } from '../../theme/professionTheme';
import { useTheme, useThemedStyles, type ThemeMode } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import type { DiscoverProfile, IncomingLike, MainTabParamList, RootStackParamList } from '../../types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Likes'>,
  NativeStackScreenProps<RootStackParamList>
>;

const COLUMN_GAP = spacing.md;
const CARD_WIDTH = (Dimensions.get('window').width - spacing.lg * 2 - COLUMN_GAP) / 2;
// Explicit height (not aspectRatio): the revealed card has only absolutely
// positioned children, so it has no intrinsic height to resolve against.
const CARD_HEIGHT = CARD_WIDTH / 0.74;
// Tab focus refetches are skipped if the last good load is this fresh.
const FOCUS_STALE_MS = 30_000;

// "An" before vowel-initial professions ("An Architect"), "A" otherwise.
// Mirrors the server's teaser phrasing — this is only the fallback.
function articleFor(word: string) {
  return /^[aeiou]/i.test(word || '') ? 'An' : 'A';
}

export function LikesScreen({ navigation }: Props) {
  const { token, user } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const topPad = useTopInset();
  const [likes, setLikes] = useState<IncomingLike[]>([]);
  const [isPro, setIsPro] = useState(false);
  const [credits, setCredits] = useState(0);
  // Fallback only — the server sends the real cost with every likes fetch.
  const [revealCost, setRevealCost] = useState(20);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [revealingId, setRevealingId] = useState<string | null>(null);
  // Tapping an unblurred card opens the full profile. These people already
  // liked you, so liking back is always a match; passing removes them.
  const [detail, setDetail] = useState<IncomingLike | null>(null);
  const [celebration, setCelebration] = useState<(MatchInfo & { matchId: string }) | null>(null);
  const lastLoadRef = useRef(0);

  const load = useCallback(async () => {
    try {
      const res = await getIncomingLikes(token);
      setLikes(res.likes || []);
      setIsPro(res.isPro);
      setCredits(res.credits);
      setRevealCost(res.revealCost);
      setError('');
      lastLoadRef.current = Date.now();
    } catch (err) {
      // Surface the failure instead of showing a false "no likes" empty state.
      setError((err as Error).message || "Couldn't load your likes.");
    } finally {
      setLoading(false);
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

  function removeLike(likerId: string) {
    setLikes((prev) => prev.filter((l) => l.likerId !== likerId));
  }

  // They already liked you → liking back always creates a match.
  async function handleLike() {
    const target = detail;
    if (!target) return;
    setDetail(null);
    try {
      const res = await swipeProfile({ toUserId: target.likerId, action: 'like' }, token);
      removeLike(target.likerId);
      if (res.matched && res.match) {
        setCelebration({
          matchId: res.match.id,
          matchUserId: target.likerId,
          name: target.name,
          profession: target.profession,
          photo: target.photos?.[0],
          myPhoto: user?.photos?.[0],
          superLike: res.theySuperLiked ? 'them' : (res.iSuperLiked ?? res.superLike) ? 'you' : null
        });
      }
    } catch (e) {
      Alert.alert('Could not like', (e as Error).message);
    }
  }

  // Passing drops them from your likes for good.
  async function handlePass() {
    const target = detail;
    if (!target) return;
    setDetail(null);
    try {
      await swipeProfile({ toUserId: target.likerId, action: 'pass' }, token);
      removeLike(target.likerId);
    } catch (e) {
      Alert.alert('Could not pass', (e as Error).message);
    }
  }

  const doReveal = useCallback(
    async (like: IncomingLike) => {
      try {
        setRevealingId(like.likerId);
        const res = await revealLiker(like.likerId, token);
        setCredits(res.credits);
        // Optimistic: open the tapped card immediately. Merge into the LATEST list
        // by likerId so previously-revealed cards are never dropped.
        setLikes((prev) => prev.map((l) => (l.likerId === like.likerId ? { ...l, ...res.liker } : l)));
        // Reconcile with the server (source of truth).
        load();
      } catch (err) {
        const e = err as ApiError;
        // Out of credits → straight to the buy-credits / Pro paywall.
        if (e.code === 'INSUFFICIENT_CREDITS') {
          navigation.navigate('Paywall', { focus: 'credits' });
          return;
        }
        Alert.alert('Could not reveal', e.message);
      } finally {
        setRevealingId(null);
      }
    },
    [token, load, navigation]
  );

  const confirmReveal = useCallback(
    (like: IncomingLike) => {
      if (credits < revealCost) {
        Alert.alert(
          'Not enough credits',
          `Revealing one person costs ${revealCost} credits (you have ${credits}). Pro shows everyone who likes you — no reveal costs.`,
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Get credits', onPress: () => navigation.navigate('Paywall', { focus: 'credits' }) },
            { text: 'Go Pro', onPress: () => navigation.navigate('Paywall', { focus: 'pro' }) }
          ]
        );
        return;
      }
      Alert.alert(
        'Reveal this person?',
        `Spend ${revealCost} credits to see who in ${like.profession} liked you. Pro shows everyone who likes you — no credits needed.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Go Pro', onPress: () => navigation.navigate('Paywall', { focus: 'pro' }) },
          { text: `Reveal (${revealCost})`, onPress: () => doReveal(like) }
        ]
      );
    },
    [credits, revealCost, navigation, doReveal]
  );

  const renderItem = useCallback(
    ({ item }: { item: IncomingLike }) => (
      <LikeCard
        like={item}
        revealing={revealingId === item.likerId}
        revealCost={revealCost}
        onReveal={confirmReveal}
        onOpen={setDetail}
      />
    ),
    [revealingId, revealCost, confirmReveal]
  );

  const blurredCount = likes.filter((l) => l.blurred).length;

  const header = (
    <View>
      <View style={styles.header}>
        <Text style={styles.kicker}>WHO LIKES YOU</Text>
        <Text style={styles.title}>
          {likes.length > 0 ? `${likes.length} ` : ''}
          {likes.length === 1 ? 'person likes you' : 'people like you'}
        </Text>
        {!isPro ? (
          <Pressable
            style={({ pressed }) => [styles.pill, pressed ? { opacity: 0.6 } : null]}
            onPress={() => navigation.navigate('Paywall', { focus: 'credits' })}
            accessibilityRole="button"
            accessibilityLabel={`${credits} credits. Get more credits`}
          >
            <Feather name="disc" size={13} color={colors.gold} />
            <Text style={styles.pillText}>{credits} credits</Text>
            <Feather name="chevron-right" size={14} color={colors.textMuted} />
          </Pressable>
        ) : (
          <View style={[styles.pill, styles.pillPro]}>
            <Feather name="award" size={13} color={colors.gold} />
            <Text style={styles.pillText}>Pro · everyone revealed</Text>
          </View>
        )}
      </View>

      {/* Pro upsell (only when there are blurred likes) */}
      {!isPro && blurredCount > 0 ? (
        <Pressable
          onPress={() => navigation.navigate('Paywall', { focus: 'pro' })}
          style={({ pressed }) => [styles.upsell, pressed ? { opacity: 0.85 } : null]}
          accessibilityRole="button"
        >
          <View style={styles.upsellIcon}>
            <Feather name="star" size={16} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.upsellKicker}>WOVNN PRO</Text>
            <Text style={styles.upsellTitle}>See everyone at once</Text>
            <Text style={styles.upsellSub}>
              Reveal all {blurredCount} {blurredCount === 1 ? 'like' : 'likes'} instantly — no credits.
            </Text>
          </View>
          <Feather name="arrow-right" size={18} color={colors.gold} />
        </Pressable>
      ) : null}
    </View>
  );

  const empty = loading ? (
    <View style={styles.center}>
      <WovnnLoader message="Loading your likes" />
    </View>
  ) : error ? (
    <EmptyState
      compact
      icon="wifi-off"
      title="Couldn't load your likes"
      body="Check your connection and try again."
      primary={{ title: 'Try again', icon: 'refresh-cw', onPress: load }}
    />
  ) : (
    <EmptyState
      icon="heart"
      title="Likes will gather here"
      body="Clear photos and a well-told profession are what make people stop. A few small changes go a long way."
      primary={{ title: 'Polish my profile', icon: 'edit-3', onPress: () => navigation.navigate('Profile') }}
      secondary={{ title: 'What works on Wovnn', icon: 'book-open', onPress: () => navigation.navigate('Guide', { topic: 'profile' }) }}
    />
  );

  return (
    <DarkBackground>
      <FlatList
        data={likes}
        keyExtractor={(item) => item.likerId}
        numColumns={2}
        renderItem={renderItem}
        columnWrapperStyle={styles.columns}
        contentContainerStyle={[styles.scroll, { paddingTop: topPad + spacing.md }]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        initialNumToRender={6}
        windowSize={7}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      />

      {/* A revealed like IS a full public profile — the modal only reads
          profile fields, so the cast is safe. */}
      <ProfileDetailModal
        profile={(detail as unknown as DiscoverProfile) ?? null}
        visible={Boolean(detail)}
        onClose={() => setDetail(null)}
        onLike={handleLike}
        onPass={handlePass}
      />

      {celebration ? (
        <MatchCelebration
          key={celebration.matchId}
          match={celebration}
          onKeepSwiping={() => setCelebration(null)}
          onSendMessage={() => {
            const c = celebration;
            setCelebration(null);
            navigation.navigate('Chat', { matchId: c.matchId, matchUserId: c.matchUserId, matchName: c.name || 'Chat' });
          }}
        />
      ) : null}
    </DarkBackground>
  );
}

const SuperBadge = ({ styles, color }: { styles: ReturnType<typeof makeStyles>; color: string }) => (
  <View style={styles.superBadge}>
    <Feather name="star" size={10} color={color} />
    <Text style={styles.superBadgeText}>SUPER LIKE</Text>
  </View>
);

const LikeCard = memo(function LikeCard({
  like,
  revealing,
  revealCost,
  onReveal,
  onOpen
}: {
  like: IncomingLike;
  revealing: boolean;
  revealCost: number;
  onReveal: (like: IncomingLike) => void;
  onOpen: (like: IncomingLike) => void;
}) {
  const { colors, mode } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const theme = professionTheme(like.profession);
  const isSuper = Boolean(like.superLike);

  if (like.blurred) {
    return (
      <Pressable
        style={({ pressed }) => [styles.card, styles.cardLocked, isSuper && styles.cardSuper, pressed ? { opacity: 0.9 } : null]}
        onPress={() => onReveal(like)}
        disabled={revealing}
        accessibilityRole="button"
        accessibilityLabel={`Hidden like from ${articleFor(like.profession || '')} ${like.profession}. Reveal for ${revealCost} credits`}
      >
        {/* A soft wash of the profession colour + its glyph, frosted over. */}
        <View style={[styles.mysteryOrb, { backgroundColor: theme.accent }]} />
        <View style={styles.mystery}>
          <Text style={styles.mysteryEmoji}>{theme.emoji}</Text>
        </View>
        <BlurView intensity={mode === 'dark' ? 50 : 60} tint={mode === 'dark' ? 'dark' : 'light'} style={styles.lockOverlay}>
          <View style={styles.lockTop}>
            <View style={styles.lockGlyph}>
              <Feather name="lock" size={13} color={colors.textDim} />
            </View>
          </View>
          <View>
            <Text style={styles.lockTeaser} numberOfLines={3}>
              {like.teaser || `${articleFor(like.profession || '')} ${like.profession} liked you`}
            </Text>
            {like.crossProfession ? <Text style={styles.crossTag}>Another world</Text> : null}
            <View style={styles.revealBtn}>
              {revealing ? (
                <ActivityIndicator size="small" color={colors.onInk} />
              ) : (
                <>
                  <Feather name="eye" size={12} color={colors.onInk} />
                  <Text style={styles.revealBtnText}>Reveal · {revealCost}</Text>
                </>
              )}
            </View>
          </View>
        </BlurView>
        {isSuper ? <SuperBadge styles={styles} color={colors.gold} /> : null}
      </Pressable>
    );
  }

  // Revealed card
  const photo = like.photos && like.photos.length > 0 ? like.photos[0] : null;
  return (
    <Pressable
      onPress={() => onOpen(like)}
      style={({ pressed }) => [styles.card, isSuper && styles.cardSuper, pressed ? { opacity: 0.92 } : null]}
      accessibilityRole="button"
      accessibilityLabel={`${like.name}, ${like.profession}`}
    >
      {/* Always paint a base: a missing OR failed photo never leaves a blank card. */}
      <LinearGradient colors={theme.gradient} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={styles.mystery}>
          <Text style={styles.avatarLetter}>{(like.name || '?').charAt(0).toUpperCase()}</Text>
        </View>
      </LinearGradient>
      {photo ? (
        <Image
          source={{ uri: photo }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={180}
          recyclingKey={like.likerId}
        />
      ) : null}
      {isSuper ? <SuperBadge styles={styles} color={'#E8D3A2'} /> : null}
      <LinearGradient colors={['transparent', 'rgba(13,10,16,0.82)']} style={styles.captionFade}>
        <Text style={styles.cardName} numberOfLines={1}>
          {like.name}
          {like.age ? <Text style={styles.cardAge}>{`  ${like.age}`}</Text> : null}
        </Text>
        <Text style={styles.cardProf} numberOfLines={1}>
          {theme.emoji}  {like.profession}
        </Text>
      </LinearGradient>
    </Pressable>
  );
});

const makeStyles = (c: ThemeColors, mode: ThemeMode) =>
  StyleSheet.create({
    scroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
    columns: { gap: COLUMN_GAP, marginBottom: COLUMN_GAP },
    header: { marginBottom: spacing.lg },
    kicker: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.5, color: c.gold, marginBottom: 6 },
    title: {
      fontFamily: fonts.displayBold,
      fontSize: 33,
      lineHeight: 40,
      color: c.text,
      letterSpacing: -0.6,
      marginBottom: spacing.sm
    },
    pill: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 999,
      paddingHorizontal: 12,
      minHeight: 32
    },
    pillPro: { borderColor: c.champagneLine },
    pillText: { fontFamily: fonts.sansSemiBold, fontSize: 12.5, color: c.textDim },
    upsell: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.champagneLine,
      borderRadius: 20,
      padding: spacing.md,
      marginBottom: spacing.lg
    },
    upsellIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.champagneLine,
      alignItems: 'center',
      justifyContent: 'center'
    },
    upsellKicker: { fontFamily: fonts.sansBold, fontSize: 10, letterSpacing: 1.4, color: c.gold },
    upsellTitle: { fontFamily: fonts.display, fontSize: 17, color: c.text, marginTop: 2 },
    upsellSub: { fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18, color: c.textMuted, marginTop: 2 },
    card: {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      borderRadius: 22,
      overflow: 'hidden',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.06,
      shadowRadius: 18,
      elevation: 2
    },
    cardLocked: { backgroundColor: c.card },
    cardSuper: { borderColor: mode === 'dark' ? 'rgba(217,184,120,0.55)' : 'rgba(138,100,36,0.5)' },
    superBadge: {
      position: 'absolute',
      top: 10,
      left: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: 'rgba(13,10,16,0.55)',
      borderWidth: 1,
      borderColor: 'rgba(217,184,120,0.5)',
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 3,
      zIndex: 5
    },
    superBadgeText: { fontFamily: fonts.sansBold, fontSize: 9, letterSpacing: 1.1, color: '#E8D3A2' },
    mysteryOrb: {
      position: 'absolute',
      width: CARD_WIDTH * 1.1,
      height: CARD_WIDTH * 1.1,
      borderRadius: CARD_WIDTH,
      top: CARD_HEIGHT * 0.12,
      left: -CARD_WIDTH * 0.05,
      opacity: mode === 'dark' ? 0.45 : 0.3
    },
    mystery: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    mysteryEmoji: { fontSize: 72, opacity: 0.85 },
    avatarLetter: { fontFamily: fonts.display, fontSize: 56, color: 'rgba(255,255,255,0.85)' },
    lockOverlay: {
      ...StyleSheet.absoluteFill,
      justifyContent: 'space-between',
      padding: 14,
      backgroundColor: mode === 'dark' ? 'rgba(13,10,16,0.25)' : 'rgba(255,253,249,0.25)'
    },
    lockTop: { flexDirection: 'row', justifyContent: 'flex-end' },
    lockGlyph: {
      width: 28,
      height: 28,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.borderStrong,
      alignItems: 'center',
      justifyContent: 'center'
    },
    lockTeaser: { fontFamily: fonts.displayItalic, fontSize: 15.5, lineHeight: 21, color: c.text },
    crossTag: {
      fontFamily: fonts.sansSemiBold,
      fontSize: 10,
      letterSpacing: 1.1,
      textTransform: 'uppercase',
      color: c.textMuted,
      marginTop: 6
    },
    revealBtn: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: c.ink,
      borderRadius: 999,
      paddingHorizontal: 12,
      height: 32,
      minWidth: 96,
      justifyContent: 'center',
      marginTop: spacing.sm
    },
    revealBtnText: { fontFamily: fonts.sansBold, fontSize: 12, color: c.onInk },
    captionFade: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: 14,
      paddingTop: spacing.xl,
      paddingBottom: 14
    },
    // On the photo's dark fade — ivory in both modes.
    cardName: { fontFamily: fonts.display, fontSize: 19, color: '#F6F1EA' },
    cardAge: { fontFamily: fonts.sans, fontSize: 15, color: 'rgba(246,241,234,0.85)' },
    cardProf: { fontFamily: fonts.sansMedium, fontSize: 12, color: 'rgba(246,241,234,0.85)', marginTop: 2 },
    center: { paddingVertical: spacing.xxl, alignItems: 'center' }
  });
