// @ts-nocheck
import { memo, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Image } from 'expo-image';
import { VerifiedTick } from '../../../components/VerifiedTick';
import { professionTheme } from '../../../theme/professionTheme';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { ThemeColors } from '../../../theme/themes';
import { spacing } from '../../../theme/spacing';
import { fonts } from '../../../theme/typography';

const AVATAR = 92;
const STROKE = 2;
const R = (AVATAR - STROKE) / 2;
const CIRC = 2 * Math.PI * R;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const MODES = [
  ['overview', 'Overview'],
  ['edit', 'Edit'],
  ['preview', 'Preview']
];

// Avatar inside a fine completion ring: claret while in progress, champagne
// once complete. No photo yet → the initial on a soft profession tint.
function CompletionRing({ percent, photo, initial, profession }) {
  const { colors } = useTheme();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(anim, { toValue: percent, useNativeDriver: false, tension: 26, friction: 11 }).start();
  }, [anim, percent]);

  const offset = anim.interpolate({ inputRange: [0, 100], outputRange: [CIRC, 0], extrapolate: 'clamp' });
  const pt = professionTheme(profession);

  return (
    <View style={{ width: AVATAR, height: AVATAR }}>
      <Svg width={AVATAR} height={AVATAR} style={StyleSheet.absoluteFill}>
        <Circle cx={AVATAR / 2} cy={AVATAR / 2} r={R} fill="none" stroke={colors.border} strokeWidth={STROKE} />
        <AnimatedCircle
          cx={AVATAR / 2}
          cy={AVATAR / 2}
          r={R}
          fill="none"
          stroke={percent >= 100 ? colors.gold : colors.primary}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${AVATAR / 2} ${AVATAR / 2})`}
        />
      </Svg>
      <View style={[ringStyles.avatarInner, { backgroundColor: pt.soft }]}>
        {photo ? (
          <Image
            source={{ uri: photo }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={180}
          />
        ) : (
          <Text style={[ringStyles.avatarInitial, { color: pt.accent }]}>{initial}</Text>
        )}
      </View>
    </View>
  );
}

const ringStyles = StyleSheet.create({
  avatarInner: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: AVATAR - 12,
    height: AVATAR - 12,
    borderRadius: (AVATAR - 12) / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarInitial: { fontFamily: fonts.display, fontSize: 32 }
});

export const ProfileHeaderCard = memo(function ProfileHeaderCard({
  percent,
  missing,
  mode,
  onModeChange,
  name,
  age,
  photo,
  profession,
  verified
}) {
  const styles = useThemedStyles(makeStyles);
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacityAnim, { toValue: 1, duration: 360, useNativeDriver: true }).start();
  }, [opacityAnim]);

  const hasProfession = Boolean(profession) && profession !== 'Not set';
  const initial = (String(name || '').trim()[0] || '?').toUpperCase();
  const isComplete = percent === 100;

  return (
    <Animated.View style={[styles.card, { opacity: opacityAnim }]}>
      <View style={styles.identityRow}>
        <CompletionRing percent={percent} photo={photo} initial={initial} profession={profession} />
        <View style={styles.identityText}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {name || 'Your name'}
              {name && age ? <Text style={styles.age}>, {age}</Text> : null}
            </Text>
            {verified ? <VerifiedTick size={17} /> : null}
          </View>

          {hasProfession ? (
            <View style={styles.professionPill}>
              <View style={[styles.professionDot, { backgroundColor: professionTheme(profession).accent }]} />
              <Text style={styles.professionText} numberOfLines={1}>
                {profession}
              </Text>
            </View>
          ) : (
            <View style={[styles.professionPill, styles.addProfession]}>
              <Text style={styles.professionText}>Add profession</Text>
            </View>
          )}

          <Text style={styles.percent}>{isComplete ? 'Profile complete' : `${percent}% complete`}</Text>
        </View>
      </View>

      {mode === 'edit' && !isComplete && missing?.length ? (
        <View style={styles.missingWrap}>
          <Text style={styles.missingLabel}>COMPLETE THESE NEXT</Text>
          <View style={styles.badgesWrap}>
            {missing.map((item) => (
              <View key={item} style={styles.badge}>
                <Text style={styles.badgeText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.toggleRow} accessibilityRole="tablist">
        {MODES.map(([key, label]) => {
          const active = mode === key;
          return (
            <Pressable
              key={key}
              onPress={() => onModeChange(key)}
              style={[styles.toggle, active && styles.toggleActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.toggleLabel, active && styles.toggleLabelActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 24,
      padding: spacing.lg,
      marginBottom: spacing.md,
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.05,
      shadowRadius: 20,
      elevation: 2
    },
    identityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    identityText: { flex: 1, gap: 7, minWidth: 0 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    name: { fontFamily: fonts.displayBold, color: c.text, fontSize: 25, letterSpacing: -0.5, flexShrink: 1 },
    age: { fontFamily: fonts.display, color: c.textDim },
    professionPill: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      paddingHorizontal: 11,
      paddingVertical: 5,
      maxWidth: '100%'
    },
    addProfession: { borderStyle: 'dashed', borderColor: c.borderStrong, backgroundColor: 'transparent' },
    professionDot: { width: 7, height: 7, borderRadius: 4 },
    professionText: { fontFamily: fonts.sansSemiBold, color: c.textDim, fontSize: 12, flexShrink: 1 },
    percent: { fontFamily: fonts.sansMedium, color: c.textMuted, fontSize: 12 },
    missingWrap: { marginTop: spacing.md },
    missingLabel: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.5, color: c.gold, marginBottom: spacing.xs },
    badgesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    badge: { borderColor: c.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
    badgeText: { fontFamily: fonts.sansMedium, color: c.textDim, fontSize: 12 },
    toggleRow: {
      marginTop: spacing.lg,
      backgroundColor: c.surface,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border,
      flexDirection: 'row',
      padding: 4
    },
    toggle: { flex: 1, borderRadius: 999, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
    toggleActive: { backgroundColor: c.ink },
    toggleLabel: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: c.textMuted },
    toggleLabelActive: { color: c.onInk }
  });
