import { type ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';

// The app backdrop ("Atelier"): an ivory/midnight base, two soft radial glows
// with a true falloff (no hard-edged circles), and a faint woven-thread texture
// across the top that fades out — Wovnn's quiet signature. `orbColor` tints the
// top glow (e.g. to the active profession). Name kept for existing imports.
export function DarkBackground({ children, orbColor }: { children: ReactNode; orbColor?: string }) {
  const { colors, mode } = useTheme();
  const { width, height } = useWindowDimensions();
  const thread = mode === 'dark' ? 'rgba(246,241,234,0.045)' : 'rgba(26,20,32,0.04)';
  const band = Math.min(360, height * 0.42);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="glowTop" cx="0.1" cy="0.02" r="0.75">
            <Stop offset="0" stopColor={orbColor ?? colors.orbTop} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.bg} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="glowBottom" cx="0.95" cy="0.9" r="0.7">
            <Stop offset="0" stopColor={colors.orbBottom} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.bg} stopOpacity="0" />
          </RadialGradient>
          {/* Two diagonal thread sets crossing = a loose weave. */}
          <Pattern id="weave" width="14" height="14" patternUnits="userSpaceOnUse">
            <Path d="M0 14 L14 0 M-3.5 3.5 L3.5 -3.5 M10.5 17.5 L17.5 10.5" stroke={thread} strokeWidth="1" />
            <Path d="M0 0 L14 14" stroke={thread} strokeWidth="0.6" />
          </Pattern>
          <LinearGradient id="weaveFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.bg} stopOpacity="0" />
            <Stop offset="1" stopColor={colors.bg} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill="url(#glowTop)" />
        <Rect x="0" y="0" width={width} height={height} fill="url(#glowBottom)" />
        <Rect x="0" y="0" width={width} height={band} fill="url(#weave)" />
        <Rect x="0" y="0" width={width} height={band} fill="url(#weaveFade)" />
      </Svg>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1 }
});
