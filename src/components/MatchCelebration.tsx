import { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { GradientButton } from './GradientButton';
import { professionTheme } from '../theme/professionTheme';
import { darkTheme as night } from '../theme/themes';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';

const { width } = Dimensions.get('window');

export type MatchInfo = {
  name?: string;
  profession?: string;
  photo?: string;
  myPhoto?: string;
  /** The matched person's user id — carried through so Chat can block/report them. */
  matchUserId?: string;
  /**
   * Super-like context for the match: 'them' = they super liked me (the most
   * flattering framing wins), 'you' = my swipe was the super like.
   */
  superLike?: 'them' | 'you' | null;
};

// Full-screen match moment. Deliberately a midnight takeover in BOTH modes
// (reads the dark palette directly): claret + champagne, a serif headline and
// two portraits joined by a single woven thread. Quiet, not confetti-loud.
export function MatchCelebration({
  match,
  onSendMessage,
  onKeepSwiping
}: {
  match: MatchInfo;
  onSendMessage: () => void;
  onKeepSwiping: () => void;
}) {
  const theme = professionTheme(match.profession);

  const superContext = match.superLike ?? null;
  const isSuper = superContext === 'them' || superContext === 'you';
  const name = match.name || 'someone';

  const title = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;

  // Title settles, portraits drift together, actions rise — one slow breath.
  useEffect(() => {
    const entry = Animated.stagger(160, [
      Animated.timing(title, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, friction: 9, tension: 40, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true })
    ]);
    entry.start();
    return () => entry.stop();
  }, [pop, title, rise]);

  const kicker = isSuper ? 'Super match' : match.profession || 'A new connection';
  const sub =
    superContext === 'them'
      ? `${name} Super Liked you`
      : superContext === 'you'
      ? `You Super Liked ${name} — and it's mutual`
      : `You and ${name} liked each other`;

  // Rendered inside a Modal so it lives in its own native window above ALL app
  // content. On Android, sibling views with `elevation` (e.g. the swipe action
  // buttons) would otherwise paint over — and steal touches from — an inline
  // absolute-positioned overlay, regardless of zIndex.
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onKeepSwiping}>
      <View style={styles.overlay}>
        <LinearGradient colors={['#16101B', '#0D0A10', '#1E0D16']} style={StyleSheet.absoluteFill} />

        <Animated.View
          style={{
            alignItems: 'center',
            opacity: title,
            transform: [{ translateY: title.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }]
          }}
        >
          <View style={styles.kickerRow}>
            {isSuper ? <Feather name="star" size={11} color={night.gold} /> : <View style={[styles.kickerDot, { backgroundColor: theme.accent }]} />}
            <Text style={styles.kicker}>{kicker}</Text>
          </View>
          <Text style={styles.title}>
            It's a <Text style={styles.titleAccent}>match</Text>
          </Text>
          <Text style={[styles.sub, superContext === 'them' && styles.subSuper]}>{sub}</Text>
        </Animated.View>

        {/* Two portraits, one thread */}
        <Animated.View
          style={[
            styles.stage,
            { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }
          ]}
        >
          <Svg width={AV * 2.6} height={AV} style={styles.thread} pointerEvents="none">
            <Path
              d={`M0 ${AV * 0.62} C ${AV * 0.9} ${AV * 0.1}, ${AV * 1.7} ${AV * 0.9}, ${AV * 2.6} ${AV * 0.38}`}
              stroke={isSuper ? night.gold : night.primary}
              strokeWidth={1}
              strokeOpacity={0.7}
              fill="none"
            />
          </Svg>
          <View style={styles.avatarRow}>
            <Avatar photo={match.myPhoto} theme={theme} side="left" />
            <View style={[styles.badge, isSuper && styles.badgeSuper]}>
              <Feather name={isSuper ? 'star' : 'heart'} size={18} color={isSuper ? night.onInk : '#FFFFFF'} />
            </View>
            <Avatar photo={match.photo} theme={theme} side="right" />
          </View>
        </Animated.View>

        <Animated.View
          style={[
            styles.actions,
            { opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }
          ]}
        >
          <GradientButton title="Send a message" icon="message-circle" variant="brand" onPress={onSendMessage} />
          <Pressable onPress={onKeepSwiping} style={styles.secondary} accessibilityRole="button">
            <Text style={styles.secondaryText}>Keep swiping</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

function Avatar({
  photo,
  theme,
  side
}: {
  photo?: string;
  theme: ReturnType<typeof professionTheme>;
  side: 'left' | 'right';
}) {
  return (
    <View style={[styles.avatarRing, { transform: [{ rotate: side === 'left' ? '-4deg' : '4deg' }] }]}>
      <View style={styles.avatar}>
        {photo ? (
          <Image source={{ uri: photo }} style={styles.avatarImg} contentFit="cover" cachePolicy="memory-disk" transition={180} />
        ) : (
          <LinearGradient colors={theme.gradient} style={styles.avatarImg}>
            <Text style={styles.avatarEmoji}>{theme.emoji}</Text>
          </LinearGradient>
        )}
      </View>
    </View>
  );
}

const AV = Math.min(128, width * 0.33);

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: spacing.sm },
  kickerDot: { width: 6, height: 6, borderRadius: 3 },
  kicker: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: night.gold },
  title: { fontFamily: fonts.displayBold, fontSize: 46, lineHeight: 54, color: night.text, letterSpacing: -1, textAlign: 'center' },
  titleAccent: { fontFamily: fonts.displayItalic, color: night.brandText },
  sub: { fontFamily: fonts.sans, color: night.textDim, fontSize: 15.5, lineHeight: 23, marginTop: spacing.xs, textAlign: 'center' },
  subSuper: { color: night.gold, fontFamily: fonts.sansSemiBold },
  stage: { alignItems: 'center', justifyContent: 'center', marginVertical: spacing.xxl + spacing.sm },
  thread: { position: 'absolute' },
  avatarRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  avatarRing: { padding: 4, borderRadius: AV, borderWidth: 1, borderColor: night.champagneLine },
  avatar: { width: AV, height: AV, borderRadius: AV / 2, overflow: 'hidden', backgroundColor: night.card },
  avatarImg: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  avatarEmoji: { fontSize: 44 },
  badge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: night.primary2,
    borderWidth: 3,
    borderColor: night.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: -16,
    zIndex: 2,
    elevation: 3
  },
  badgeSuper: { backgroundColor: night.gold },
  actions: { width: '100%', maxWidth: 360, gap: spacing.xs },
  secondary: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: fonts.sansSemiBold, color: night.textDim, fontSize: 15, letterSpacing: 0.2 }
});
