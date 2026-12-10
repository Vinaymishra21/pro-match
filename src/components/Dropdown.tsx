import { memo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';

type DropdownProps = {
  value: string;
  options: string[];
  placeholder?: string;
  onChange: (value: string) => void;
};

// A simple, on-brand single-select dropdown rendered as a bottom sheet.
export const Dropdown = memo(function Dropdown({ value, options, placeholder = 'Select…', onChange }: DropdownProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        style={({ pressed }) => [styles.field, pressed && styles.fieldPressed]}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={value || placeholder}
      >
        <Text style={[styles.fieldText, !value ? styles.placeholder : null]}>{value || placeholder}</Text>
        <Feather name="chevron-down" size={17} color={colors.textMuted} />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handle} />
            <ScrollView showsVerticalScrollIndicator={false}>
              {options.map((opt) => {
                const active = opt === value;
                return (
                  <Pressable
                    key={opt}
                    style={({ pressed }) => [styles.option, active && styles.optionActive, pressed && styles.fieldPressed]}
                    onPress={() => {
                      onChange(opt);
                      setOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.optionText, active ? styles.optionTextActive : null]}>{opt}</Text>
                    {active ? <Feather name="check" size={17} color={colors.text} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: spacing.md,
      minHeight: 50,
      marginBottom: spacing.sm
    },
    fieldPressed: { backgroundColor: c.surface },
    fieldText: { fontFamily: fonts.sansMedium, fontSize: 15, color: c.text },
    placeholder: { color: c.textMuted, fontFamily: fonts.sans },
    backdrop: { flex: 1, backgroundColor: 'rgba(13,10,16,0.5)', justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: c.card,
      borderTopWidth: 1,
      borderColor: c.border,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.xl,
      maxHeight: '70%'
    },
    handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: c.borderStrong, marginBottom: spacing.md },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 50,
      paddingHorizontal: spacing.sm,
      borderRadius: 14
    },
    optionActive: { backgroundColor: c.surface },
    optionText: { fontFamily: fonts.sansMedium, fontSize: 15.5, color: c.textDim },
    optionTextActive: { color: c.text, fontFamily: fonts.sansBold }
  });
