import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import { GradientButton, type FeatherName } from './GradientButton';

type Action = { title: string; onPress: () => void; icon?: FeatherName; variant?: 'ink' | 'brand' | 'champagne' | 'outline' };

// A calm, useful empty state: a woven medallion, a serif headline, one line of
// guidance and up to two actions. Empty screens are where new users decide
// whether to stay — always give them a next step.
export function EmptyState({
  icon,
  title,
  body,
  primary,
  secondary,
  compact = false
}: {
  icon: FeatherName;
  title: string;
  body: string;
  primary?: Action;
  secondary?: Action;
  compact?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const size = compact ? 112 : 148;
  const r = size / 2;

  return (
    <View style={styles.root}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <Circle cx={r} cy={r} r={r - 1} stroke={colors.champagneLine} strokeWidth={1} fill="none" />
          <Circle cx={r} cy={r} r={r - 14} stroke={colors.border} strokeWidth={1} fill={colors.card} />
          {/* two threads crossing through the medallion */}
          <Path
            d={`M${r * 0.18} ${r * 1.3} C ${r * 0.7} ${r * 0.4}, ${r * 1.3} ${r * 1.6}, ${r * 1.82} ${r * 0.7}`}
            stroke={colors.brandBorder}
            strokeWidth={1}
            fill="none"
          />
          <Path
            d={`M${r * 0.18} ${r * 0.7} C ${r * 0.7} ${r * 1.6}, ${r * 1.3} ${r * 0.4}, ${r * 1.82} ${r * 1.3}`}
            stroke={colors.champagneLine}
            strokeWidth={1}
            fill="none"
          />
        </Svg>
        <View style={styles.iconDisc}>
          <Feather name={icon} size={compact ? 22 : 26} color={colors.text} />
        </View>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {primary ? (
        <GradientButton
          title={primary.title}
          icon={primary.icon}
          variant={primary.variant ?? 'ink'}
          onPress={primary.onPress}
          size="md"
          style={styles.primary}
        />
      ) : null}
      {secondary ? (
        <GradientButton
          title={secondary.title}
          icon={secondary.icon}
          variant={secondary.variant ?? 'outline'}
          onPress={secondary.onPress}
          size="md"
          style={styles.secondary}
        />
      ) : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { alignItems: 'center', paddingHorizontal: spacing.xl, paddingVertical: spacing.xl },
    iconDisc: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: c.bg,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    title: {
      fontFamily: fonts.display,
      color: c.text,
      fontSize: 24,
      lineHeight: 30,
      letterSpacing: -0.3,
      textAlign: 'center',
      marginTop: spacing.lg
    },
    body: {
      fontFamily: fonts.sans,
      color: c.textMuted,
      fontSize: 14.5,
      lineHeight: 22,
      textAlign: 'center',
      marginTop: spacing.xs,
      maxWidth: 300
    },
    primary: { marginTop: spacing.xl, alignSelf: 'stretch' },
    secondary: { marginTop: spacing.sm, alignSelf: 'stretch' }
  });
