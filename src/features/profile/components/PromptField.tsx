// @ts-nocheck
import { memo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { ThemeColors } from '../../../theme/themes';
import { spacing } from '../../../theme/spacing';
import { fonts } from '../../../theme/typography';

const MAX_CHARS = 300;

// A single headline prompt (e.g. "Why did you choose your profession?").
// `icon` is a Feather name. Hairline card; ink border while focused.
export const PromptField = memo(function PromptField({ title, hint, icon, value, onChangeText, placeholder }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef(null);
  const charCount = (value || '').length;
  const filled = charCount > 0;
  const progress = Math.min(charCount / MAX_CHARS, 1);

  function handleEmptyPress() {
    setIsFocused(true);
    setTimeout(() => inputRef.current?.focus(), 60);
  }

  return (
    <View style={[styles.card, isFocused && styles.cardFocused]}>
      <View style={styles.headerRow}>
        {icon ? (
          <View style={styles.iconCircle}>
            <Feather name={icon} size={16} color={colors.text} />
          </View>
        ) : null}
        <View style={styles.headerText}>
          <Text style={styles.title}>{title}</Text>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </View>
      </View>

      {!filled && !isFocused ? (
        <Pressable
          onPress={handleEmptyPress}
          style={({ pressed }) => [styles.emptyState, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel={`Answer: ${title}`}
        >
          <Feather name="edit-3" size={15} color={colors.textMuted} />
          <Text style={styles.emptyLabel}>Tap to answer</Text>
        </Pressable>
      ) : (
        <>
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={(text) => {
              if (text.length <= MAX_CHARS) onChangeText(text);
            }}
            placeholder={placeholder}
            placeholderTextColor={colors.textFaint}
            multiline
            numberOfLines={3}
            style={styles.input}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
          />
          <View style={styles.footer}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress * 100}%` }, progress > 0.9 && { backgroundColor: colors.gold }]} />
            </View>
            <Text style={styles.charCount}>
              {charCount}/{MAX_CHARS}
            </Text>
          </View>
        </>
      )}
    </View>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.border,
      padding: 18,
      marginBottom: spacing.sm
    },
    cardFocused: { borderColor: c.ink },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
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
    headerText: { flex: 1 },
    title: { fontFamily: fonts.display, fontSize: 17, lineHeight: 22, color: c.text },
    hint: { fontFamily: fonts.sans, fontSize: 12.5, color: c.textMuted, marginTop: 2 },
    emptyState: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 56,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.borderStrong,
      borderRadius: 16
    },
    emptyLabel: { fontFamily: fonts.sansMedium, fontSize: 13.5, color: c.textMuted },
    input: {
      minHeight: 72,
      textAlignVertical: 'top',
      color: c.text,
      fontFamily: fonts.display,
      fontSize: 17,
      lineHeight: 24,
      paddingTop: 4,
      paddingBottom: spacing.xs
    },
    footer: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs, gap: spacing.sm },
    track: { flex: 1, height: 2, borderRadius: 1, backgroundColor: c.surfaceStrong, overflow: 'hidden' },
    fill: { height: 2, borderRadius: 1, backgroundColor: c.ink },
    charCount: { fontFamily: fonts.sansMedium, color: c.textMuted, fontSize: 11 }
  });
