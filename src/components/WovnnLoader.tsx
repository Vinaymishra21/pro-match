import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { WovnnMark } from './WovnnMark';
import { useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';

const TRACK = 72;
const SEG = 22;

/**
 * Branded loading state: the woven mark, and beneath it a fine thread with a
 * claret stitch gliding slowly back and forth — calm, never a spinner.
 *
 * If the wait drags past `slowAfterMs`, a second line appears explaining the
 * delay. The free-tier backend sleeps and takes ~30s to wake, so a silent
 * loader reads as "broken" — this reads as "working on it".
 */
export function WovnnLoader({
  size = 56,
  message,
  slowMessage = 'Still connecting — the server may be waking up.',
  slowAfterMs = 3500
}: {
  size?: number;
  message?: string;
  slowMessage?: string;
  slowAfterMs?: number;
}) {
  const styles = useThemedStyles(makeStyles);
  const glide = useRef(new Animated.Value(0)).current;
  const slowFade = useRef(new Animated.Value(0)).current;
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const ease = Easing.inOut(Easing.cubic);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glide, { toValue: 1, duration: 1300, easing: ease, useNativeDriver: true }),
        Animated.timing(glide, { toValue: 0, duration: 1300, easing: ease, useNativeDriver: true })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [glide]);

  // Only surface the explanation once the wait is actually long.
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), slowAfterMs);
    return () => clearTimeout(timer);
  }, [slowAfterMs]);

  useEffect(() => {
    if (!slow) return;
    Animated.timing(slowFade, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [slow, slowFade]);

  const translateX = glide.interpolate({ inputRange: [0, 1], outputRange: [0, TRACK - SEG] });
  const markOpacity = glide.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.75, 1, 0.75] });

  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityLabel={message || 'Loading'}>
      <Animated.View style={{ opacity: markOpacity }}>
        <WovnnMark size={size} />
      </Animated.View>
      <View style={styles.track}>
        <Animated.View style={[styles.stitch, { transform: [{ translateX }] }]} />
      </View>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {slow ? <Animated.Text style={[styles.slow, { opacity: slowFade }]}>{slowMessage}</Animated.Text> : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xl },
    track: { width: TRACK, height: 1, backgroundColor: c.borderStrong, marginTop: spacing.sm, overflow: 'visible' },
    stitch: { position: 'absolute', top: -0.5, width: SEG, height: 2, borderRadius: 1, backgroundColor: c.primary },
    message: {
      fontFamily: fonts.displayItalic,
      color: c.textDim,
      fontSize: 15.5,
      marginTop: spacing.md,
      textAlign: 'center'
    },
    slow: {
      fontFamily: fonts.sans,
      color: c.textMuted,
      fontSize: 13,
      lineHeight: 19,
      marginTop: spacing.xs,
      textAlign: 'center',
      maxWidth: 260
    }
  });
