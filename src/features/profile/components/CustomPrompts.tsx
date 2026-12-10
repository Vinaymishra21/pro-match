import { memo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { promptPool } from '../constants/profileOptions';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { ThemeColors } from '../../../theme/themes';
import { spacing } from '../../../theme/spacing';
import { fonts } from '../../../theme/typography';

const MAX_PROMPTS = 3;
const MAX_CHARS = 250;

type Prompt = { prompt: string; answer: string };

// Lets users pick up to 3 prompts from a pool and answer them.
export const CustomPrompts = memo(function CustomPrompts({
  value = [],
  onChange
}: {
  value?: Prompt[];
  onChange: (next: Prompt[]) => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [picking, setPicking] = useState(false);
  const [focusIndex, setFocusIndex] = useState(-1);

  const used = value.map((p) => p.prompt);
  const available = promptPool.filter((p) => !used.includes(p));

  function addPrompt(prompt: string) {
    if (value.length >= MAX_PROMPTS) return;
    onChange([...value, { prompt, answer: '' }]);
    setPicking(false);
  }

  function updateAnswer(index: number, answer: string) {
    if (answer.length > MAX_CHARS) return;
    onChange(value.map((p, i) => (i === index ? { ...p, answer } : p)));
  }

  function removePrompt(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <View>
      {value.map((item, index) => (
        <View key={`${item.prompt}-${index}`} style={[styles.card, focusIndex === index && styles.cardFocused]}>
          <View style={styles.cardHeader}>
            <Text style={styles.prompt}>{item.prompt}</Text>
            <Pressable
              onPress={() => removePrompt(index)}
              hitSlop={10}
              style={styles.remove}
              accessibilityRole="button"
              accessibilityLabel="Remove prompt"
            >
              <Feather name="x" size={16} color={colors.textMuted} />
            </Pressable>
          </View>
          <TextInput
            value={item.answer}
            onChangeText={(t) => updateAnswer(index, t)}
            placeholder="Your answer…"
            placeholderTextColor={colors.textFaint}
            multiline
            style={styles.input}
            onFocus={() => setFocusIndex(index)}
            onBlur={() => setFocusIndex(-1)}
          />
          <Text style={styles.count}>
            {item.answer.length}/{MAX_CHARS}
          </Text>
        </View>
      ))}

      {value.length < MAX_PROMPTS ? (
        <Pressable
          style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.6 }]}
          onPress={() => setPicking(true)}
          accessibilityRole="button"
        >
          <Feather name="plus" size={16} color={colors.text} />
          <Text style={styles.addLabel}>
            Add a prompt ({value.length}/{MAX_PROMPTS})
          </Text>
        </Pressable>
      ) : null}

      <Modal visible={picking} transparent animationType="slide" onRequestClose={() => setPicking(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPicking(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Choose a prompt</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {available.map((p) => (
                <Pressable
                  key={p}
                  style={({ pressed }) => [styles.option, pressed && { opacity: 0.6 }]}
                  onPress={() => addPrompt(p)}
                  accessibilityRole="button"
                >
                  <Text style={styles.optionText}>{p}</Text>
                  <Feather name="plus" size={17} color={colors.textMuted} />
                </Pressable>
              ))}
              {available.length === 0 ? <Text style={styles.empty}>You've used all available prompts.</Text> : null}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 22,
      padding: 18,
      marginBottom: spacing.sm
    },
    cardFocused: { borderColor: c.ink },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
    prompt: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase', color: c.textMuted, flex: 1, marginTop: 4 },
    remove: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
    input: {
      marginTop: spacing.xs,
      minHeight: 56,
      textAlignVertical: 'top',
      color: c.text,
      fontFamily: fonts.display,
      fontSize: 17,
      lineHeight: 24
    },
    count: { fontFamily: fonts.sansMedium, color: c.textMuted, fontSize: 11, textAlign: 'right' },
    addBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.borderStrong,
      borderRadius: 999,
      minHeight: 50
    },
    addLabel: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: c.text },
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
    sheetTitle: { fontFamily: fonts.display, fontSize: 22, color: c.text, marginBottom: spacing.sm },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 52,
      paddingVertical: spacing.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.borderStrong
    },
    optionText: { fontFamily: fonts.sansMedium, fontSize: 15, lineHeight: 21, color: c.text, flex: 1, marginRight: spacing.sm },
    empty: { fontFamily: fonts.sans, fontSize: 14, color: c.textMuted, textAlign: 'center', paddingVertical: spacing.lg }
  });
