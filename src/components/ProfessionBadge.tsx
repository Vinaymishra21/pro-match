import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { professionTheme } from '../theme/professionTheme';
import { useTheme, useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { fonts } from '../theme/typography';

// Quiet profession pill: hairline outline, the profession's colour as a small
// identity dot, optional verified check.
export function ProfessionBadge({
  profession,
  size = 'md',
  verified = false
}: {
  profession?: string | null;
  size?: 'sm' | 'md';
  verified?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const sm = size === 'sm';
  return (
    <View style={[styles.pill, sm ? styles.sm : styles.md]}>
      <View style={[styles.dot, { backgroundColor: professionTheme(profession).accent }]} />
      <Text style={[styles.label, sm && styles.labelSm]} numberOfLines={1}>
        {profession || 'No profession'}
      </Text>
      {verified ? <Feather name="check-circle" size={sm ? 11 : 13} color={colors.success} /> : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border
    },
    md: { paddingHorizontal: 13, paddingVertical: 6 },
    sm: { paddingHorizontal: 10, paddingVertical: 3 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    label: { fontFamily: fonts.sansSemiBold, color: c.textDim, fontSize: 13, flexShrink: 1 },
    labelSm: { fontSize: 11 }
  });
