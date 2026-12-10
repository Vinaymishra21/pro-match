import { memo, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { WORLDS, resolveWorld } from '../constants/professions';
import { professionTheme } from '../theme/professionTheme';
import { useTheme, useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';

interface Row {
  world: string;
  title: string; // '' for a whole-world row
  emoji: string;
  sub: string;
}

// Searchable profession picker used in onboarding + profile. Selecting a role
// returns (world, title): the world is the matchable bucket (stored on
// profession), the title is the specific role (stored on jobTitle). Typing
// something not in the list offers an "Other" free-text entry an admin maps later.
export const ProfessionPicker = memo(function ProfessionPicker({
  onSelect,
  selectedWorld,
  selectedTitle
}: {
  onSelect: (world: string, title: string) => void;
  selectedWorld?: string;
  selectedTitle?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const rows = useMemo<Row[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return WORLDS.map((w) => ({ world: w.key, title: '', emoji: w.emoji, sub: `${w.titles.length} roles` }));
    }
    const out: Row[] = [];
    for (const w of WORLDS) {
      for (const t of w.titles) {
        if (t.toLowerCase().includes(q)) out.push({ world: w.key, title: t, emoji: w.emoji, sub: w.key });
      }
    }
    const sliced = out.slice(0, 24);
    // Free-text: if nothing matches the typed role exactly, offer to add it.
    if (!out.some((r) => r.title.toLowerCase() === q)) {
      const world = resolveWorld(query);
      sliced.push({
        world,
        title: query.trim(),
        emoji: professionTheme(world).emoji,
        sub: world === 'Other' ? 'Add — we’ll sort it into a world' : world
      });
    }
    return sliced;
  }, [query]);

  return (
    <View style={styles.wrap}>
      <View style={[styles.search, focused && styles.searchFocused]}>
        <Feather name="search" size={16} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search a role — Powerlifter, Driver, Homemaker…"
          placeholderTextColor={colors.textFaint}
          style={styles.searchInput}
          autoCapitalize="words"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
      <ScrollView style={styles.list} keyboardShouldPersistTaps="handled" nestedScrollEnabled showsVerticalScrollIndicator={false}>
        {rows.map((r, i) => {
          const isSel = selectedWorld === r.world && (selectedTitle || '') === (r.title || '');
          return (
            <Pressable
              key={`${r.world}-${r.title}-${i}`}
              style={({ pressed }) => [styles.row, isSel && styles.rowSel, pressed && !isSel && styles.rowPressed]}
              onPress={() => onSelect(r.world, r.title)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSel }}
            >
              <View style={styles.glyph}>
                <Text style={styles.rowEmoji}>{r.emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {r.title || r.world}
                </Text>
                <Text style={styles.rowSub} numberOfLines={1}>
                  {r.sub}
                </Text>
              </View>
              {isSel ? (
                <View style={styles.check}>
                  <Feather name="check" size={13} color={colors.onInk} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: { gap: spacing.sm },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: spacing.md,
      minHeight: 50
    },
    searchFocused: { borderColor: c.ink },
    searchInput: { flex: 1, color: c.text, fontSize: 15, fontFamily: fonts.sansMedium, paddingVertical: 12 },
    list: { maxHeight: 340 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      minHeight: 56,
      paddingVertical: 8,
      paddingHorizontal: spacing.xs,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: 'transparent'
    },
    rowSel: { backgroundColor: c.surface, borderColor: c.border },
    rowPressed: { backgroundColor: c.surface },
    glyph: {
      width: 38,
      height: 38,
      borderRadius: 19,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center'
    },
    rowEmoji: { fontSize: 18 },
    rowTitle: { color: c.text, fontSize: 15, fontFamily: fonts.sansSemiBold },
    rowSub: { color: c.textMuted, fontSize: 12.5, fontFamily: fonts.sans, marginTop: 1 },
    check: { width: 22, height: 22, borderRadius: 11, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }
  });
