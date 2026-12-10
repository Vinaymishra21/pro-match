import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { DarkBackground } from '../../components/DarkBackground';
import { useTopInset } from '../../hooks/useTopInset';
import { EmptyState } from '../../components/EmptyState';
import { DEFAULT_FILTERS, DISTANCE_ANY_KM, FilterModal } from '../../components/FilterModal';
import { MatchCelebration, type MatchInfo } from '../../components/MatchCelebration';
import { SuperLikeToast } from '../../components/SuperLikeToast';
import { WovnnLoader } from '../../components/WovnnLoader';
import { ProfileDetailModal } from '../../components/ProfileDetailModal';
import { DeckActionButton } from '../../components/icons';
import { PROFESSIONS } from '../../constants/professions';
import { useAuth } from '../../hooks/useAuth';
import {
  getActiveProfessions,
  getDiscoverProfiles,
  swipeProfile,
  undoSwipe
} from '../../services/apiService';
import { ApiError } from '../../services/apiClient';
import type { FilterState } from '../../types';
import { professionTheme } from '../../theme/professionTheme';
import { useTheme, useThemedStyles, type ThemeMode } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import { useBoost } from '../../hooks/useBoost';
import type { DiscoverProfile, MainTabParamList, RootStackParamList, UnlockState } from '../../types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Discover'>,
  NativeStackScreenProps<RootStackParamList>
>;

// Refill the deck in the background once it runs this low.
const REFILL_BELOW = 5;

export function DiscoverScreen({ navigation }: Props) {
  const { token, user } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const topPad = useTopInset();
  const myProfession = user?.profession || '';

  const [activeProfession, setActiveProfession] = useState(myProfession);
  const [profiles, setProfiles] = useState<DiscoverProfile[]>([]);
  const [unlock, setUnlock] = useState<UnlockState | null>(null);
  const [isPro, setIsPro] = useState(false);
  // No weekly explore cap: Pro, or the server's cold-start "all professions free" mode.
  const exploreUnlimited = isPro || Boolean(unlock?.unlimited);
  const [loading, setLoading] = useState(true);
  // True only while the fling animation runs — the network call is optimistic.
  const [submitting, setSubmitting] = useState(false);
  const [locked, setLocked] = useState(false); // genuinely profession-locked (needs Pro)
  const [error, setError] = useState(''); // generic/network error
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS as FilterState);
  // Match celebration overlay (set when a like creates a match).
  const [celebration, setCelebration] = useState<(MatchInfo & { matchId: string }) | null>(null);
  // Brief "Super Like sent" confirmation (set when a super like does NOT match).
  // `id` keys the component so back-to-back super likes restart the animation.
  const [superToast, setSuperToast] = useState<{ id: number; name?: string } | null>(null);
  // Full-screen profile detail (opened by tapping the card).
  const [detailOpen, setDetailOpen] = useState(false);
  const { boost, setBoost, busy: boostBusy, activate: handleBoost } = useBoost();
  const [nowMs, setNowMs] = useState(Date.now());
  // Professions that actually have browsable accounts (most active first).
  // Empty until loaded — the selector falls back to the static PROFESSIONS list.
  const [activeProfessions, setActiveProfessions] = useState<string[]>([]);

  // Deck bookkeeping for optimistic swipes + background refills.
  const profilesRef = useRef(profiles);
  profilesRef.current = profiles;
  const swipedRef = useRef(new Set<string>()); // ids swiped this session (incl. in-flight)
  const requestRef = useRef(0); // latest load id — stale responses are dropped
  const refillingRef = useRef(false);
  const exhaustedRef = useRef(false); // backend has nothing new for this deck

  // One-time fetch of the professions that have real accounts, so the selector
  // never advertises an empty deck. On failure we keep the static fallback.
  useEffect(() => {
    let cancelled = false;
    getActiveProfessions(token)
      .then((res) => {
        if (cancelled) return;
        const names = (res.professions || []).map((p) => p.profession).filter(Boolean);
        if (names.length) setActiveProfessions(names);
      })
      .catch(() => {
        // Fallback handled at render time (static PROFESSIONS list).
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const current = profiles[0] || null;
  const next = profiles[1] || null;

  // --- Swipe-gesture animation state ---
  const SCREEN_W = Dimensions.get('window').width;
  const SWIPE_THRESHOLD = SCREEN_W * 0.28;
  const pan = useRef(new Animated.ValueXY()).current;
  // Reset the card position whenever the top card changes — before paint, so
  // the next card never flashes at the old off-screen offset.
  useLayoutEffect(() => {
    pan.setValue({ x: 0, y: 0 });
  }, [current?.id, pan]);

  // Warm the next three cards' photos (memory + disk) so a swipe reveals the
  // next face instantly instead of flashing an empty card.
  const upcoming = profiles
    .slice(1, 4)
    .map((p) => p.photos?.[0])
    .filter(Boolean)
    .join('|');
  useEffect(() => {
    if (upcoming) Image.prefetch(upcoming.split('|'), 'memory-disk').catch(() => {});
  }, [upcoming]);

  // Count non-default filters for the badge on the filter button.
  const activeFilterCount =
    (filters.gender.length > 0 ? 1 : 0) +
    (filters.lookingFor.length > 0 ? 1 : 0) +
    (filters.religions.length > 0 ? 1 : 0) +
    (filters.languages.length > 0 ? 1 : 0) +
    (filters.verifiedOnly ? 1 : 0) +
    (filters.ageRange[0] !== 22 || filters.ageRange[1] !== 35 ? 1 : 0) +
    (filters.heightRange[0] !== 150 || filters.heightRange[1] !== 200 ? 1 : 0) +
    (typeof filters.distance === 'number' && filters.distance < DISTANCE_ANY_KM ? 1 : 0);

  // `append` = background refill: keep the deck on screen, add only new faces,
  // and fail silently (the user still has cards to swipe).
  const load = useCallback(
    async (profession: string, activeFilters: FilterState, append = false) => {
      const reqId = ++requestRef.current;
      try {
        if (!append) {
          setLoading(true);
          setLocked(false);
          setError('');
          exhaustedRef.current = false;
        }
        // Only send height bounds when the user narrowed from the full range —
        // otherwise we'd exclude profiles that simply haven't set a height.
        const heightNarrowed =
          activeFilters.heightRange[0] !== 150 || activeFilters.heightRange[1] !== 200;
        // Only send a radius when narrowed below the "Any distance" top end.
        const distanceNarrowed =
          typeof activeFilters.distance === 'number' && activeFilters.distance < DISTANCE_ANY_KM;
        const res = await getDiscoverProfiles(token, profession || undefined, {
          minAge: activeFilters.ageRange[0],
          maxAge: activeFilters.ageRange[1],
          minHeightCm: heightNarrowed ? activeFilters.heightRange[0] : undefined,
          maxHeightCm: heightNarrowed ? activeFilters.heightRange[1] : undefined,
          maxDistanceKm: distanceNarrowed ? activeFilters.distance : undefined,
          genders: activeFilters.gender,
          lookingFor: activeFilters.lookingFor,
          religions: activeFilters.religions,
          languages: activeFilters.languages,
          verifiedOnly: activeFilters.verifiedOnly
        });
        if (reqId !== requestRef.current) return; // profession/filters changed meanwhile
        // Drop anyone swiped while the request was in flight.
        const fetched = (res.profiles || []).filter((p) => !swipedRef.current.has(p.id));
        if (append) {
          const have = new Set(profilesRef.current.map((p) => p.id));
          const fresh = fetched.filter((p) => !have.has(p.id));
          if (!fresh.length) exhaustedRef.current = true;
          else setProfiles((prev) => [...prev, ...fresh.filter((p) => !prev.some((q) => q.id === p.id))]);
        } else {
          setProfiles(fetched);
          exhaustedRef.current = fetched.length === 0;
        }
        if (res.unlock) setUnlock(res.unlock);
        if (typeof res.isPro === 'boolean') setIsPro(res.isPro);
        if (res.myBoost) setBoost(res.myBoost);
      } catch (loadError) {
        if (append || reqId !== requestRef.current) return;
        setProfiles([]);
        const err = loadError as ApiError;
        // Only show the "deck locked → Go Pro" state for a real lock response.
        // Everything else (network down, auth, server) is a generic error.
        if (err.code === 'PROFESSION_LOCKED' || err.status === 403) {
          setLocked(true);
        } else {
          setError(err.message || 'Could not load profiles');
        }
      } finally {
        if (append) refillingRef.current = false;
        else if (reqId === requestRef.current) setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    load(activeProfession, filters);
  }, [activeProfession, filters, load]);

  // Running low → quietly fetch the next page (backend excludes swiped people).
  useEffect(() => {
    if (loading || locked || error || refillingRef.current || exhaustedRef.current) return;
    if (profiles.length >= REFILL_BELOW) return;
    refillingRef.current = true;
    load(activeProfession, filters, true);
  }, [profiles.length, loading, locked, error, activeProfession, filters, load]);

  function selectProfession(profession: string) {
    if (profession === activeProfession) return;

    const isOwn = profession === myProfession;
    const alreadyUnlocked = unlock?.professions.includes(profession);
    const noSlots = !exploreUnlimited && !isOwn && !alreadyUnlocked && (unlock?.remaining ?? 0) <= 0;

    if (noSlots) {
      const limit = unlock?.limit ?? 1;
      Alert.alert(
        'Weekly explores used up',
        `You've used your ${limit} free profession explore${limit === 1 ? '' : 's'} this week. Pro unlocks unlimited professions.`,
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Go Pro', onPress: () => navigation.navigate('Paywall', { focus: 'pro' }) }
        ]
      );
      return;
    }

    if (!exploreUnlimited && !isOwn && !alreadyUnlocked) {
      const remaining = unlock?.remaining ?? 0;
      const msg =
        remaining <= 1
          ? 'This is your last free profession explore this week.'
          : `This uses 1 of your ${remaining} free explores this week.`;
      Alert.alert(`Explore ${profession}?`, msg, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Explore', onPress: () => setActiveProfession(profession) }
      ]);
      return;
    }

    setActiveProfession(profession);
  }
  // Stable handler for the memoized chip row (always runs the latest logic).
  const selectRef = useRef(selectProfession);
  selectRef.current = selectProfession;
  const onSelectProfession = useCallback((p: string) => selectRef.current(p), []);

  // Sends the swipe in the background after the card has already left the
  // deck. On failure the card is put back on top.
  const sendSwipe = useCallback(
    async (target: DiscoverProfile, action: 'like' | 'pass', superLike: boolean) => {
      try {
        const res = await swipeProfile({ toUserId: target.id, action, superLike }, token);
        if (action === 'like' && res.matched && res.match) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setCelebration({
            matchId: res.match.id,
            matchUserId: target.id,
            name: target.name,
            profession: target.profession,
            photo: target.photos?.[0],
            myPhoto: user?.photos?.[0],
            // Super-like context: "they super liked me" beats "I super liked them".
            // (`?? res.superLike` keeps this working against an older backend.)
            superLike: res.theySuperLiked ? 'them' : (res.iSuperLiked ?? res.superLike) ? 'you' : null
          });
        } else if (res.superLike && !res.matched) {
          // Super like landed but no instant match — confirm it briefly without
          // blocking the deck (the fling already gave heavy haptic feedback).
          setSuperToast({ id: Date.now(), name: target.name });
        }
      } catch (swipeError) {
        const err = swipeError as ApiError;
        // The swipe didn't take — put the card back on top.
        swipedRef.current.delete(target.id);
        setProfiles((prev) => (prev.some((p) => p.id === target.id) ? prev : [target, ...prev]));
        if (err.code === 'INSUFFICIENT_SUPERLIKE') {
          Alert.alert(
            'Out of Super Likes',
            'Super Likes get you noticed first. Pro includes more every week, or get credits to pay as you go.',
            [
              { text: 'Not now', style: 'cancel' },
              { text: 'Get credits', onPress: () => navigation.navigate('Paywall', { focus: 'credits' }) },
              { text: 'Go Pro', onPress: () => navigation.navigate('Paywall', { focus: 'pro' }) }
            ]
          );
          return;
        }
        Alert.alert('Could not swipe', err.message);
      }
    },
    [token, navigation, user]
  );

  // Fling the top card off-screen, drop it from the deck the moment the
  // animation ends, then record the swipe in the background. A Super Like
  // flings the card UP (the recognisable gesture) instead of sideways.
  const flingOff = useCallback(
    (action: 'like' | 'pass', superLike = false) => {
      if (!current || submitting) return;
      const target = current;
      // Tactile feedback on every decision — the single biggest "feel" upgrade.
      Haptics.impactAsync(
        superLike
          ? Haptics.ImpactFeedbackStyle.Heavy
          : action === 'like'
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light
      );
      setSubmitting(true);
      const toX = superLike ? 0 : action === 'like' ? SCREEN_W * 1.4 : -SCREEN_W * 1.4;
      const toY = superLike ? -SCREEN_W * 1.6 : 0;
      Animated.timing(pan, {
        toValue: { x: toX, y: toY },
        duration: 230,
        useNativeDriver: false // pan is also driven by the JS PanResponder
      }).start(() => {
        swipedRef.current.add(target.id);
        setProfiles((prev) => prev.filter((p) => p.id !== target.id));
        setSubmitting(false);
        sendSwipe(target, action, superLike);
      });
    },
    [current, submitting, pan, SCREEN_W, sendSwipe]
  );

  const handleSuperLike = useCallback(() => flingOff('like', true), [flingOff]);

  // Rewind the last swipe: restores that person to the top of the deck.
  async function handleUndo() {
    if (submitting) return;
    try {
      setSubmitting(true);
      const res = await undoSwipe(token);
      if (res.profile) {
        const restored = res.profile;
        swipedRef.current.delete(restored.id);
        setProfiles((prev) =>
          prev.some((p) => p.id === restored.id) ? prev : [restored, ...prev]
        );
      }
    } catch (undoError) {
      const err = undoError as ApiError;
      if (err.code === 'UNDO_LIMIT') {
        // Free user out of rewinds → prompt Pro.
        Alert.alert(
          'Out of rewinds',
          'You’ve used your free rewind. Go Pro for unlimited rewinds and more.',
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Go Pro', onPress: () => navigation.navigate('Paywall', { focus: 'pro' }) }
          ]
        );
      } else if (err.code === 'NOTHING_TO_UNDO') {
        Alert.alert('Nothing to undo', 'You haven’t swiped anyone yet.');
      } else {
        Alert.alert('Could not undo', err.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  // Keep the PanResponder (created once) calling the latest flingOff.
  const flingRef = useRef(flingOff);
  flingRef.current = flingOff;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
      onPanResponderRelease: (_e, g) => {
        if (g.dx > SWIPE_THRESHOLD) {
          flingRef.current('like');
        } else if (g.dx < -SWIPE_THRESHOLD) {
          flingRef.current('pass');
        } else {
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: false }).start();
        }
      }
    })
  ).current;

  // Tick a clock while a boost is active so the header countdown stays live.
  useEffect(() => {
    if (!boost?.active) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, [boost?.active]);

  const boostMsLeft = boost?.active && boost.expiresAt ? new Date(boost.expiresAt).getTime() - nowMs : 0;
  const boostActive = boostMsLeft > 0;
  const boostMinsLeft = boostActive ? Math.max(1, Math.ceil(boostMsLeft / 60000)) : 0;
  const boostLabel = boostMinsLeft < 60 ? `${boostMinsLeft}m` : `${Math.round(boostMinsLeft / 60)}h`;

  const isOwnDeck = activeProfession === myProfession;

  const professionList = useMemo(
    () =>
      [
        myProfession,
        ...(activeProfessions.length ? activeProfessions : PROFESSIONS).filter((p) => p && p !== myProfession)
      ].filter(Boolean),
    [myProfession, activeProfessions]
  );

  const openDetail = useCallback(() => setDetailOpen(true), []);
  const closeDetail = useCallback(() => setDetailOpen(false), []);
  const reload = () => load(activeProfession, filters);

  return (
    <DarkBackground>
      <View style={[styles.container, { paddingTop: topPad + spacing.sm }]}>
        {/* Header */}
        <Text style={styles.kicker} numberOfLines={1}>
          {isOwnDeck ? 'Your profession · always free' : `Exploring · ${activeProfession}`}
        </Text>
        <View style={styles.topBar}>
          <Text style={styles.title} numberOfLines={1}>Discover</Text>
          <View style={styles.topRight}>
            {isPro ? (
              <View style={styles.proBadge}>
                <Text style={styles.proBadgeText}>PRO</Text>
              </View>
            ) : unlock && !exploreUnlimited ? (
              <Pressable
                style={styles.exploreCounter}
                onPress={() => navigation.navigate('Paywall', { focus: 'pro' })}
                accessibilityRole="button"
                accessibilityLabel={`${unlock.remaining} profession explores left this week`}
              >
                <Feather name="unlock" size={12} color={colors.textMuted} />
                <Text style={styles.exploreCounterText}>{unlock.remaining} left</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={[styles.iconBtn, boostActive && styles.iconBtnBoost]}
              onPress={handleBoost}
              disabled={boostBusy}
              accessibilityRole="button"
              accessibilityLabel={boostActive ? `Boost active, ${boostLabel} left` : 'Boost my profile'}
            >
              <Feather name="zap" size={17} color={boostActive ? colors.gold : colors.text} />
              {boostActive ? <Text style={styles.boostText}>{boostLabel}</Text> : null}
            </Pressable>
            <Pressable
              style={styles.iconBtn}
              onPress={() => setShowFilters(true)}
              accessibilityRole="button"
              accessibilityLabel={activeFilterCount ? `Filters, ${activeFilterCount} active` : 'Filters'}
            >
              <Feather name="sliders" size={17} color={colors.text} />
              {activeFilterCount > 0 ? (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </View>

        <ProfessionChips
          professions={professionList}
          active={activeProfession}
          myProfession={myProfession}
          unlocked={unlock?.professions}
          unlimited={exploreUnlimited}
          onSelect={onSelectProfession}
        />

        {/* Card area */}
        <View style={styles.cardArea}>
          {loading ? (
            <View style={styles.center}>
              <WovnnLoader message="Finding people near you" />
            </View>
          ) : locked ? (
            <View style={styles.center}>
              <EmptyState
                icon="lock"
                title={`${activeProfession} is locked`}
                body="You've used your free profession explores this week. Go Pro to explore unlimited professions."
                primary={{ title: 'Go Pro', icon: 'star', variant: 'champagne', onPress: () => navigation.navigate('Paywall', { focus: 'pro' }) }}
              />
            </View>
          ) : error ? (
            <View style={styles.center}>
              <EmptyState
                icon="wifi-off"
                title="Couldn't load profiles"
                body={error}
                primary={{ title: 'Try again', icon: 'refresh-cw', onPress: reload }}
              />
            </View>
          ) : !current ? (
            <View style={styles.center}>
              <EmptyState
                icon="compass"
                title="You're all caught up"
                body={`No more ${isOwnDeck ? 'people in your profession' : activeProfession} right now. Check back soon.`}
                primary={{ title: 'Refresh', icon: 'refresh-cw', onPress: reload }}
                secondary={{ title: 'Adjust filters', icon: 'sliders', onPress: () => setShowFilters(true) }}
              />
            </View>
          ) : (
            <>
              {/* Next card waits underneath, already decoded, and settles up as you drag. */}
              {next ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      transform: [
                        {
                          scale: pan.x.interpolate({
                            inputRange: [-SCREEN_W, 0, SCREEN_W],
                            outputRange: [1, 0.955, 1],
                            extrapolate: 'clamp'
                          })
                        }
                      ]
                    }
                  ]}
                >
                  <ProfileCard profile={next} />
                </Animated.View>
              ) : null}
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    transform: [
                      { translateX: pan.x },
                      { translateY: pan.y },
                      {
                        rotate: pan.x.interpolate({
                          inputRange: [-SCREEN_W, 0, SCREEN_W],
                          outputRange: ['-10deg', '0deg', '10deg']
                        })
                      }
                    ]
                  }
                ]}
                {...panResponder.panHandlers}
              >
                <Pressable
                  style={styles.fill}
                  onPress={openDetail}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${current.name}'s full profile`}
                >
                  <ProfileCard profile={current} />
                </Pressable>

                {/* LIKE / PASS marks that fade in as you drag */}
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.stamp,
                    styles.stampLike,
                    { opacity: pan.x.interpolate({ inputRange: [0, SWIPE_THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' }) }
                  ]}
                >
                  <Feather name="heart" size={15} color="#FFFFFF" />
                  <Text style={styles.stampText}>LIKE</Text>
                </Animated.View>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.stamp,
                    styles.stampNope,
                    { opacity: pan.x.interpolate({ inputRange: [-SWIPE_THRESHOLD, 0], outputRange: [1, 0], extrapolate: 'clamp' }) }
                  ]}
                >
                  <Feather name="x" size={15} color="#FFFFFF" />
                  <Text style={styles.stampText}>PASS</Text>
                </Animated.View>
              </Animated.View>
            </>
          )}
        </View>

        {/* Action buttons */}
        {current && !error && !locked && !loading ? (
          <View style={styles.actions}>
            <DeckActionButton kind="rewind" onPress={handleUndo} disabled={submitting} />
            <DeckActionButton kind="pass" onPress={() => flingOff('pass')} disabled={submitting} />
            <DeckActionButton kind="super" onPress={handleSuperLike} disabled={submitting} />
            <DeckActionButton kind="like" onPress={() => flingOff('like')} disabled={submitting} />
          </View>
        ) : null}
      </View>

      <FilterModal
        visible={showFilters}
        onClose={() => setShowFilters(false)}
        filters={filters}
        onApply={setFilters}
      />

      <ProfileDetailModal
        profile={current}
        visible={detailOpen}
        onClose={closeDetail}
        onLike={() => flingOff('like')}
        onPass={() => flingOff('pass')}
        onSuperLike={handleSuperLike}
      />

      {superToast ? (
        <SuperLikeToast
          key={superToast.id}
          name={superToast.name}
          topOffset={topPad + spacing.sm}
          onDone={() => setSuperToast(null)}
        />
      ) : null}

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

// Neutral profession selector: hairline chips, the active one in ink; the
// profession's identity is only a small coloured dot.
const ProfessionChips = memo(function ProfessionChips({
  professions,
  active,
  myProfession,
  unlocked,
  unlimited,
  onSelect
}: {
  professions: string[];
  active: string;
  myProfession: string;
  unlocked?: string[];
  unlimited: boolean;
  onSelect: (profession: string) => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {professions.map((profession) => {
          const isActive = profession === active;
          const isOpen = unlimited || profession === myProfession || unlocked?.includes(profession);
          return (
            <Pressable
              key={profession}
              onPress={() => onSelect(profession)}
              hitSlop={{ top: 4, bottom: 4 }}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${profession}${isOpen ? '' : ', locked'}`}
              style={[styles.chip, isActive && styles.chipActive]}
            >
              <View style={[styles.chipDot, { backgroundColor: professionTheme(profession).accent }]} />
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{profession}</Text>
              {!isOpen ? <Feather name="lock" size={11} color={colors.textMuted} style={styles.chipLock} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
});

// "2 km away" / "<1 km away" — shown when the backend computed a distance.
function distanceLabel(km: number) {
  return km < 1 ? '<1 km away' : `${Math.round(km)} km away`;
}

const ProfileCard = memo(function ProfileCard({ profile }: { profile: DiscoverProfile }) {
  const styles = useThemedStyles(makeStyles);
  const theme = professionTheme(profile.profession);
  const photo = profile.photos && profile.photos.length > 0 ? profile.photos[0] : null;
  const photoCount = profile.photos ? profile.photos.length : 0;
  const hasDistance = typeof profile.distanceKm === 'number';
  const place = [profile.location, hasDistance ? distanceLabel(profile.distanceKm as number) : '']
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.card}>
      {photo ? (
        <Image
          source={{ uri: photo }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={180}
          recyclingKey={profile.id}
        />
      ) : (
        <LinearGradient colors={theme.gradient} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={styles.cardEmojiWrap}>
            <Text style={styles.cardBigEmoji}>{theme.emoji}</Text>
          </View>
        </LinearGradient>
      )}

      {/* Long, soft scrim — the photo melts into ink, never a hard band */}
      <LinearGradient
        colors={['rgba(14,10,18,0)', 'rgba(14,10,18,0.10)', 'rgba(14,10,18,0.48)', 'rgba(14,10,18,0.86)']}
        locations={[0, 0.3, 0.62, 1]}
        style={styles.cardScrim}
        pointerEvents="none"
      />

      {profile.boosted ? (
        <View style={styles.boostedTag}>
          <Feather name="zap" size={11} color="#FFFFFF" />
          <Text style={styles.boostedTagText}>Boosted</Text>
        </View>
      ) : null}

      {/* Photo count rail — hints there's more to see */}
      {photoCount > 1 ? (
        <View style={styles.dotRail} pointerEvents="none">
          <View style={styles.dotActive} />
          {Array.from({ length: Math.min(photoCount - 1, 4) }).map((_, i) => (
            <View key={i} style={styles.dot} />
          ))}
        </View>
      ) : null}

      <View style={styles.cardInfo} pointerEvents="none">
        <View style={styles.metaRow}>
          <View style={[styles.metaDot, { backgroundColor: theme.accent }]} />
          <Text style={styles.metaKicker} numberOfLines={1}>{profile.profession}</Text>
          {profile.professionVerified ? (
            <>
              <Text style={styles.metaSep}>·</Text>
              <Feather name="check-circle" size={12} color="rgba(255,255,255,0.86)" />
              <Text style={styles.metaKicker}>Verified</Text>
            </>
          ) : null}
        </View>
        <View style={styles.nameRow}>
          <Text style={styles.cardName} numberOfLines={1}>
            {profile.name}
            {profile.age ? <Text style={styles.cardAge}>{`  ${profile.age}`}</Text> : null}
          </Text>
          <View style={styles.moreBtn}>
            <Feather name="arrow-up-right" size={16} color="#FFFFFF" />
          </View>
        </View>
        {profile.headline || profile.bio ? (
          <Text style={styles.cardHeadline} numberOfLines={2}>
            {profile.headline || profile.bio}
          </Text>
        ) : null}
        {place ? (
          <View style={styles.placeRow}>
            <Feather name="map-pin" size={12} color="rgba(255,255,255,0.66)" />
            <Text style={styles.cardLocation} numberOfLines={1}>{place}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
});

const makeStyles = (c: ThemeColors, mode: ThemeMode) =>
  StyleSheet.create({
    container: { flex: 1, paddingHorizontal: spacing.lg },
    kicker: {
      fontFamily: fonts.sansBold,
      fontSize: 10.5,
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      color: c.gold
    },
    topBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 2,
      marginBottom: spacing.md
    },
    title: { flex: 1, fontFamily: fonts.displayBold, fontSize: 33, lineHeight: 40, color: c.text, letterSpacing: -0.6, marginRight: spacing.sm },
    topRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 0 },
    proBadge: {
      borderWidth: 1,
      borderColor: c.champagneLine,
      borderRadius: 999,
      paddingHorizontal: 11,
      paddingVertical: 5,
      marginRight: 2
    },
    proBadgeText: { fontFamily: fonts.sansBold, color: c.gold, fontSize: 10.5, letterSpacing: 1.6 },
    exploreCounter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 999,
      paddingHorizontal: 11,
      height: 32
    },
    exploreCounterText: { fontFamily: fonts.sansSemiBold, color: c.textDim, fontSize: 12 },
    iconBtn: {
      minWidth: 44,
      height: 44,
      borderRadius: 22,
      paddingHorizontal: 13,
      flexDirection: 'row',
      gap: 5,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: mode === 'dark' ? c.surface : 'rgba(255,253,249,0.6)',
      alignItems: 'center',
      justifyContent: 'center'
    },
    iconBtnBoost: { borderColor: c.champagneLine },
    boostText: { fontFamily: fonts.sansSemiBold, color: c.gold, fontSize: 12.5 },
    filterBadge: {
      position: 'absolute',
      top: -2,
      right: -2,
      minWidth: 17,
      height: 17,
      borderRadius: 9,
      backgroundColor: c.primary,
      borderWidth: 1.5,
      borderColor: c.bg,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 3
    },
    filterBadgeText: { fontFamily: fonts.sansBold, color: c.white, fontSize: 9.5 },
    chipRow: { gap: spacing.xs, paddingVertical: 4, paddingRight: spacing.lg },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 36,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 999,
      paddingHorizontal: 14
    },
    chipActive: { backgroundColor: c.ink, borderColor: c.ink },
    chipDot: { width: 6, height: 6, borderRadius: 3, marginRight: 8 },
    chipText: { fontFamily: fonts.sansMedium, color: c.textDim, fontSize: 13 },
    chipTextActive: { fontFamily: fonts.sansSemiBold, color: c.onInk },
    chipLock: { marginLeft: 6 },
    cardArea: { flex: 1, marginTop: spacing.md },
    fill: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    card: {
      flex: 1,
      borderRadius: 24,
      overflow: 'hidden',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border
    },
    // Everything below sits ON the photo scrim — white in both modes.
    cardScrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%' },
    cardEmojiWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    cardBigEmoji: { fontSize: 110, opacity: 0.5 },
    dotRail: { position: 'absolute', right: 12, top: '40%', alignItems: 'center', gap: 6 },
    dotActive: { width: 3, height: 16, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.92)' },
    dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.45)' },
    boostedTag: {
      position: 'absolute',
      top: 16,
      left: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: 'rgba(14,10,18,0.32)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.22)',
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5
    },
    boostedTagText: { fontFamily: fonts.sansSemiBold, color: '#FFFFFF', fontSize: 11, letterSpacing: 0.3 },
    cardInfo: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 22, paddingBottom: 22 },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    metaDot: { width: 6, height: 6, borderRadius: 3, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
    metaKicker: {
      fontFamily: fonts.sansBold,
      fontSize: 10.5,
      letterSpacing: 1.4,
      textTransform: 'uppercase',
      color: 'rgba(255,255,255,0.86)',
      flexShrink: 1
    },
    metaSep: { color: 'rgba(255,255,255,0.5)', fontSize: 12 },
    nameRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
    cardName: { flex: 1, fontFamily: fonts.displayBold, color: '#FFFFFF', fontSize: 34, lineHeight: 42, letterSpacing: -0.8 },
    cardAge: { fontFamily: fonts.displayItalic, fontSize: 28, color: 'rgba(255,255,255,0.82)', letterSpacing: -0.4 },
    moreBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.32)',
      backgroundColor: 'rgba(255,255,255,0.08)',
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: spacing.sm
    },
    cardHeadline: { fontFamily: fonts.sans, color: 'rgba(255,255,255,0.82)', fontSize: 14.5, lineHeight: 21, marginTop: 4, maxWidth: 320 },
    placeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
    cardLocation: { fontFamily: fonts.sansMedium, color: 'rgba(255,255,255,0.66)', fontSize: 12.5, flexShrink: 1 },
    stamp: {
      position: 'absolute',
      top: 26,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 999,
      borderWidth: 1
    },
    stampLike: { right: 22, backgroundColor: 'rgba(168,48,77,0.72)', borderColor: 'rgba(255,255,255,0.35)' },
    stampNope: { left: 22, backgroundColor: 'rgba(14,10,18,0.55)', borderColor: 'rgba(255,255,255,0.3)' },
    stampText: { fontFamily: fonts.sansBold, color: '#FFFFFF', fontSize: 12, letterSpacing: 1.8 },
    actions: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 18,
      paddingTop: spacing.md,
      paddingBottom: spacing.md
    }
  });
