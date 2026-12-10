// Deck action buttons shared by the Discover card and the profile sheet:
// rewind · pass · super like · like. Quiet hairline discs with Feather line
// icons; only the like (the romantic moment) carries the claret brand.
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useTheme, useThemedStyles, type ThemeMode } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';

type Kind = 'rewind' | 'pass' | 'super' | 'like';

const SPEC: Record<Kind, { size: number; icon: 'rotate-ccw' | 'x' | 'star' | 'heart'; iconSize: number; label: string }> = {
  rewind: { size: 44, icon: 'rotate-ccw', iconSize: 17, label: 'Rewind last swipe' },
  pass: { size: 58, icon: 'x', iconSize: 24, label: 'Pass' },
  super: { size: 50, icon: 'star', iconSize: 20, label: 'Super Like' },
  like: { size: 66, icon: 'heart', iconSize: 26, label: 'Like' }
};

export function DeckActionButton({
  kind,
  onPress,
  disabled
}: {
  kind: Kind;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const s = SPEC[kind];
  const disc = { width: s.size, height: s.size, borderRadius: s.size / 2 };
  const iconColor =
    kind === 'like' ? '#FFFFFF' : kind === 'super' ? colors.gold : kind === 'rewind' ? colors.textMuted : colors.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={s.label}
      hitSlop={kind === 'rewind' ? 6 : 0}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      {kind === 'like' ? (
        <LinearGradient colors={colors.brandGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.disc, styles.like, disc]}>
          <Feather name={s.icon} size={s.iconSize} color={iconColor} />
        </LinearGradient>
      ) : (
        <View style={[styles.disc, kind === 'super' ? styles.super : styles.plain, kind === 'rewind' && styles.rewind, disc]}>
          <Feather name={s.icon} size={s.iconSize} color={iconColor} />
        </View>
      )}
    </Pressable>
  );
}

const makeStyles = (c: ThemeColors, mode: ThemeMode) =>
  StyleSheet.create({
    disc: {
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: mode === 'dark' ? 0.3 : 0.08,
      shadowRadius: 18,
      elevation: 2
    },
    plain: { backgroundColor: c.card, borderWidth: 1, borderColor: c.borderStrong },
    rewind: { backgroundColor: 'transparent', borderColor: c.border, shadowOpacity: 0, elevation: 0 },
    super: { backgroundColor: c.card, borderWidth: 1, borderColor: c.champagneLine },
    like: { shadowColor: c.primary2, shadowOpacity: 0.28, elevation: 3 },
    pressed: { transform: [{ scale: 0.94 }] }
  });
