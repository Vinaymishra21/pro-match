import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarkBackground } from '../../components/DarkBackground';
import { GradientButton } from '../../components/GradientButton';
import { WovnnMark } from '../../components/WovnnMark';
import { useOnboarding } from './OnboardingContext';
import { useAuth } from '../../hooks/useAuth';
import { professionTheme } from '../../theme/professionTheme';
import { ThemedStatusBar, useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';

// A quiet celebration: the woven mark inside a champagne ring, a serif line,
// and the profession as a small identity chip.
export function FinishScreen() {
  const { draft, finish } = useOnboarding();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const topPad = Math.max(insets.top, Platform.OS === 'android' ? 28 : 0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const reveal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(reveal, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [reveal]);

  const profession = draft.profession || user?.profession || null;
  const theme = professionTheme(profession);
  const name = (draft.name || user?.name || '').split(' ')[0];

  async function start() {
    try {
      setBusy(true);
      setErr('');
      await finish(); // pulls the completed profile into the app → RootNavigator switches to the tabs
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  const ringScale = reveal.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });
  const lift = reveal.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });

  return (
    <DarkBackground orbColor={colors.champagneLine}>
      <ThemedStatusBar />
      <View style={[styles.root, { paddingTop: topPad, paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.center}>
          <Animated.View style={[styles.ringOuter, { opacity: reveal, transform: [{ scale: ringScale }] }]}>
            <View style={styles.ringInner}>
              <WovnnMark size={64} />
            </View>
          </Animated.View>

          <Animated.View style={{ opacity: reveal, transform: [{ translateY: lift }], alignItems: 'center' }}>
            <Text style={styles.kicker}>Your profile is live</Text>
            <Text style={styles.title}>
              You’re all set{name ? ',' : '.'}
              {name ? (
                <>
                  {'\n'}
                  <Text style={styles.titleItalic}>{name}.</Text>
                </>
              ) : null}
            </Text>
            <View style={styles.rule} />
            <Text style={styles.subtitle}>
              Start discovering people in {profession || 'your field'} and beyond.
            </Text>
            {profession ? (
              <View style={styles.chip}>
                <View style={[styles.chipDot, { backgroundColor: theme.accent }]} />
                <Text style={styles.chipText}>
                  {theme.emoji} {profession}
                </Text>
              </View>
            ) : null}
            {err ? <Text style={styles.err}>{err}</Text> : null}
          </Animated.View>
        </View>

        <GradientButton title="Start discovering" onPress={start} loading={busy} />
      </View>
    </DarkBackground>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, paddingHorizontal: spacing.lg },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    ringOuter: {
      width: 132,
      height: 132,
      borderRadius: 66,
      borderWidth: 1,
      borderColor: c.champagneLine,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.xl
    },
    ringInner: {
      width: 108,
      height: 108,
      borderRadius: 54,
      borderWidth: 1,
      borderColor: c.gold,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center'
    },
    kicker: {
      fontFamily: fonts.sansBold,
      fontSize: 11,
      lineHeight: 15,
      letterSpacing: 1.6,
      textTransform: 'uppercase',
      color: c.gold,
      marginBottom: spacing.sm
    },
    title: {
      fontFamily: fonts.displayBold,
      fontSize: 38,
      lineHeight: 44,
      letterSpacing: -0.8,
      color: c.text,
      textAlign: 'center'
    },
    titleItalic: { fontFamily: fonts.displayItalic },
    rule: { width: 32, height: 1, backgroundColor: c.gold, marginVertical: spacing.md },
    subtitle: {
      fontFamily: fonts.sans,
      color: c.textMuted,
      fontSize: 15,
      lineHeight: 23,
      textAlign: 'center',
      paddingHorizontal: spacing.md
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: spacing.lg,
      paddingHorizontal: 14,
      height: 36,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border
    },
    chipDot: { width: 6, height: 6, borderRadius: 3 },
    chipText: { fontFamily: fonts.sansSemiBold, fontSize: 13, color: c.textDim },
    err: { fontFamily: fonts.sansSemiBold, color: c.danger, marginTop: spacing.md, textAlign: 'center' }
  });
