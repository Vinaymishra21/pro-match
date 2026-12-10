import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { DarkBackground } from '../../components/DarkBackground';
import { WovnnMark } from '../../components/WovnnMark';
import { ThemedStatusBar, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';

export function SplashScreen({ onComplete }: { onComplete?: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(rise, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      if (onComplete) onComplete();
    }, 900);
    return () => clearTimeout(timer);
  }, [onComplete, rise]);

  const translateY = rise.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });

  return (
    <DarkBackground>
      <ThemedStatusBar />
      <Animated.View style={[styles.center, { opacity: rise, transform: [{ translateY }] }]}>
        <WovnnMark size={76} />
        <Text style={styles.logo}>Wovnn</Text>
        <View style={styles.rule} />
        <Text style={styles.tagline}>Where ambition meets attraction.</Text>
      </Animated.View>
    </DarkBackground>
  );
}

// NOTE: this screen intentionally uses SYSTEM fonts — it renders while the
// custom fonts (Fraunces / Plus Jakarta Sans) are still loading in App.tsx,
// so referencing them here would warn and fall back anyway.
const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    logo: { fontFamily: SERIF, fontSize: 40, color: c.text, letterSpacing: -0.8, marginTop: spacing.xs },
    rule: { width: 28, height: 1, backgroundColor: c.champagneLine, marginVertical: spacing.md },
    tagline: { fontFamily: SERIF, fontStyle: 'italic', color: c.textMuted, fontSize: 15.5, textAlign: 'center' }
  });
