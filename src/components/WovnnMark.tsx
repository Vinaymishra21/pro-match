import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { darkTheme } from '../theme/themes';

// The Wovnn mark — two fine threads (claret + ink) that cross twice: at the
// first crossing the claret passes over, at the second it dips under, like a
// single stitch of a weave. The "under" is a real gap in the dashed stroke
// (no background-coloured halo), so it reads on any surface or photo.
//
// `tone="light"` forces an ivory thread for use over dark photography.
const A = 'M 14 42 C 34 42, 40 78, 60 78 C 80 78, 86 42, 106 42';
const B = 'M 14 78 C 34 78, 40 42, 60 42 C 80 42, 86 78, 106 78';
// Each half-curve is 60.8 units long and point-symmetric, so crossing 1 sits at
// 30.4 and crossing 2 at 91.2 along either path. Gaps are 20 wide, centred.
const GAP_AT_FIRST = '20.4 20 200';
const GAP_AT_SECOND = '81.2 20 200';

export function WovnnMark({ size = 72, tone }: { size?: number; tone?: 'light' }) {
  const { colors } = useTheme();
  const ink = tone === 'light' ? darkTheme.text : colors.text;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Path d={A} stroke={colors.primary} strokeWidth={6} strokeLinecap="round" fill="none" strokeDasharray={GAP_AT_SECOND} />
      <Path d={B} stroke={ink} strokeWidth={6} strokeLinecap="round" fill="none" strokeDasharray={GAP_AT_FIRST} />
    </Svg>
  );
}

// Fraunces is only available once App.tsx has loaded fonts; the splash renders
// before that, so it asks for a system serif instead.
const SYSTEM_SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

// Mark + serif wordmark, side by side.
export function WovnnWordmark({
  size = 30,
  tone,
  systemFont
}: {
  size?: number;
  tone?: 'light';
  systemFont?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <WovnnMark size={size * 1.35} tone={tone} />
      <Text
        style={{
          fontFamily: systemFont ? SYSTEM_SERIF : fonts.display,
          fontSize: size,
          lineHeight: size * 1.2,
          letterSpacing: -0.4,
          color: tone === 'light' ? darkTheme.text : colors.text
        }}
      >
        Wovnn
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 4 } });
