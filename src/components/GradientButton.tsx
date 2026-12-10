import { useCallback, useRef, type ComponentProps } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';

export type FeatherName = ComponentProps<typeof Feather>['name'];

// The one button. Variants:
//   ink       — solid ink pill (ivory in dark). The default primary action.
//   brand     — claret gradient. Reserve for romantic moments (like, match, send).
//   champagne — Pro / premium purchases.
//   outline   — secondary action next to a primary.
type GradientButtonProps = {
  title: string;
  onPress: () => void | Promise<void>;
  variant?: 'ink' | 'brand' | 'champagne' | 'outline';
  disabled?: boolean;
  loading?: boolean;
  /** Legacy: explicit gradient stops (implies a gradient fill). */
  colors?: readonly [string, string, ...string[]];
  icon?: FeatherName;
  style?: StyleProp<ViewStyle>;
  size?: 'md' | 'lg';
};

const AnimatedView = Animated.createAnimatedComponent(View);

export function GradientButton({
  title,
  onPress,
  variant = 'ink',
  disabled = false,
  loading = false,
  colors: explicitColors,
  icon,
  style,
  size = 'lg'
}: GradientButtonProps) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;

  const handleIn = useCallback(() => {
    Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, tension: 300, friction: 10 }).start();
  }, [scale]);
  const handleOut = useCallback(() => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 200, friction: 8 }).start();
  }, [scale]);
  const handlePress = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    return onPress();
  }, [onPress]);

  const isDisabled = disabled || loading;
  const fill: readonly [string, string, ...string[]] | null = explicitColors
    ? explicitColors
    : variant === 'brand'
      ? colors.brandGradient
      : variant === 'champagne'
        ? colors.goldGradient
        : null;
  const fg = variant === 'outline' ? colors.text : variant === 'champagne' ? '#1A1420' : fill ? '#FFFFFF' : colors.onInk;
  const shape = [styles.button, size === 'md' ? styles.md : styles.lg];

  const content = loading ? (
    <ActivityIndicator color={fg} />
  ) : (
    <View style={styles.row}>
      {icon ? <Feather name={icon} size={size === 'md' ? 16 : 18} color={fg} /> : null}
      <Text style={[styles.label, size === 'md' && styles.labelMd, { color: fg }]}>{title}</Text>
    </View>
  );

  return (
    <AnimatedView style={[{ transform: [{ scale }] }, isDisabled && styles.disabled, style]}>
      <Pressable
        onPress={handlePress}
        onPressIn={handleIn}
        onPressOut={handleOut}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
      >
        {fill ? (
          <LinearGradient colors={fill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={shape}>
            {content}
          </LinearGradient>
        ) : (
          <View
            style={[
              shape,
              variant === 'outline'
                ? { borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: 'transparent' }
                : { backgroundColor: colors.ink }
            ]}
          >
            {content}
          </View>
        )}
      </Pressable>
    </AnimatedView>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  lg: { height: 56, paddingHorizontal: 28 },
  md: { height: 44, paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { fontFamily: fonts.sansBold, fontSize: 16, lineHeight: 20, letterSpacing: 0.2 },
  labelMd: { fontSize: 14 },
  disabled: { opacity: 0.45 }
});
