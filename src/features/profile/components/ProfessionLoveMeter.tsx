// @ts-nocheck
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { ThemeColors } from '../../../theme/themes';
import { spacing } from '../../../theme/spacing';
import { fonts } from '../../../theme/typography';

// Labels are stored values — keep them byte-identical.
export const LOVE_LEVELS = ['It pays the bills', 'I like it', 'I love it', "It's my calling"];

export const ProfessionLoveMeter = memo(function ProfessionLoveMeter({ value, onChange }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const selectedIndex = LOVE_LEVELS.indexOf(value);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <Feather name="heart" size={16} color={colors.text} />
        </View>
        <Text style={styles.title}>How much do you love your profession?</Text>
      </View>

      {/* A four-step scale: each step fills up to the chosen one. */}
      <View style={styles.scale}>
        {LOVE_LEVELS.map((label, i) => {
          const selected = i === selectedIndex;
          const filled = selectedIndex >= 0 && i <= selectedIndex;
          return (
            <Pressable
              key={label}
              onPress={() => onChange(label)}
              style={({ pressed }) => [styles.step, pressed && { opacity: 0.7 }]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={label}
            >
              <View style={[styles.bar, filled && styles.barFilled]} />
              <Text style={[styles.stepLabel, selected && styles.stepLabelSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    container: {
      backgroundColor: c.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.border,
      padding: 18,
      marginBottom: spacing.sm
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
    iconCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center'
    },
    title: { fontFamily: fonts.display, fontSize: 17, lineHeight: 22, color: c.text, flex: 1 },
    scale: { flexDirection: 'row', gap: 6 },
    step: { flex: 1, minHeight: 56, paddingTop: 4 },
    bar: { height: 4, borderRadius: 2, backgroundColor: c.surfaceStrong, marginBottom: 10 },
    barFilled: { backgroundColor: c.primary },
    stepLabel: { fontFamily: fonts.sansMedium, fontSize: 12, lineHeight: 16, color: c.textMuted },
    stepLabelSelected: { fontFamily: fonts.sansBold, color: c.text }
  });
