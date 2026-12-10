import { useCallback, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useTheme, useThemedStyles, type ThemeMode } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';

// How long the toast stays fully visible before it dismisses itself.
const VISIBLE_MS = 1600;

/**
 * Non-blocking "Super Like sent" confirmation. Drops in from the top with a
 * champagne star, then fades away on its own (~1.6s) — or on tap. The wrapper is `pointerEvents="box-none"` so the
 * deck underneath stays fully swipeable the whole time.
 */
export function SuperLikeToast({
  name,
  topOffset,
  onDone
}: {
  name?: string;
  topOffset: number;
  onDone: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();

  // `enter` drives the toast in and out; cleaned up on unmount.
  const enter = useRef(new Animated.Value(0)).current;
  const dismissedRef = useRef(false);

  // Pin the latest onDone in a ref so `dismiss` stays referentially stable —
  // otherwise every parent re-render (each subsequent swipe) would re-run the
  // mount effect and restart the auto-dismiss timer.
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const dismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    Animated.timing(enter, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true
    }).start(({ finished }) => {
      if (finished) onDoneRef.current();
    });
  }, [enter]);

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true
    }).start();
    const timer = setTimeout(dismiss, VISIBLE_MS);
    return () => {
      clearTimeout(timer);
      enter.stopAnimation();
    };
  }, [enter, dismiss]);

  return (
    <View style={[styles.wrap, { top: topOffset }]} pointerEvents="box-none">
      <Animated.View
        style={{
          opacity: enter,
          transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }]
        }}
      >
        <Pressable onPress={dismiss} style={styles.card} accessibilityRole="alert">
          <LinearGradient colors={colors.goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.badge}>
            <Feather name="star" size={16} color="#1A1420" />
          </LinearGradient>
          <View style={styles.textCol}>
            <Text style={styles.kicker}>Super Like sent</Text>
            <Text style={styles.line} numberOfLines={1}>
              You Super Liked {name || 'them'}
            </Text>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const makeStyles = (c: ThemeColors, mode: ThemeMode) =>
  StyleSheet.create({
    wrap: {
      position: 'absolute',
      left: spacing.lg,
      right: spacing.lg,
      alignItems: 'center',
      // Above the deck + action buttons (Android siblings with elevation).
      zIndex: 50,
      elevation: 50
    },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.champagneLine,
      borderRadius: 999,
      paddingVertical: 8,
      paddingLeft: 8,
      paddingRight: 22,
      maxWidth: '100%',
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: mode === 'dark' ? 0.35 : 0.08,
      shadowRadius: 20,
      elevation: 3
    },
    badge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    textCol: { flexShrink: 1 },
    kicker: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.5, textTransform: 'uppercase', color: c.gold },
    line: { fontFamily: fonts.display, fontSize: 16, lineHeight: 21, color: c.text, marginTop: 1 }
  });
