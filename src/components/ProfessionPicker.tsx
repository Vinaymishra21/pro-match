import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { WORLDS, resolveWorld } from '../constants/professions';
import { professionTheme } from '../theme/professionTheme';
import { useTheme, useThemedStyles, type ThemeMode } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { spacing } from '../theme/spacing';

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
export function ProfessionPicker({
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
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search a role — Powerlifter, Driver, Homemaker…"
        placeholderTextColor={colors.textFaint}
        style={styles.search}
        autoCapitalize="words"
      />
      <ScrollView style={styles.list} keyboardShouldPersistTaps="handled" nestedScrollEnabled showsVerticalScrollIndicator={false}>
        {rows.map((r, i) => {
          const isSel = selectedWorld === r.world && (selectedTitle || '') === (r.title || '');
          return (
            <Pressable
              key={`${r.world}-${r.title}-${i}`}
              style={[styles.row, isSel && styles.rowSel]}
              onPress={() => onSelect(r.world, r.title)}
            >
              <Text style={styles.rowEmoji}>{r.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{r.title || r.world}</Text>
                <Text style={styles.rowSub} numberOfLines={1}>{r.sub}</Text>
              </View>
              {isSel ? <Text style={styles.check}>✓</Text> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const makeStyles = (c: ThemeColors, mode: ThemeMode) =>
  StyleSheet.create({
    wrap: { gap: spacing.sm },
    search: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: spacing.md,
      paddingVertical: 13,
      color: c.text,
      fontSize: 15,
      fontWeight: '600'
    },
    list: { maxHeight: 340 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: 11,
      paddingHorizontal: spacing.sm,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'transparent'
    },
    rowSel: {
      backgroundColor: c.surface,
      borderColor: c.border
    },
    rowEmoji: { fontSize: 22, width: 28, textAlign: 'center' },
    rowTitle: { color: c.text, fontSize: 15, fontWeight: '700' },
    rowSub: { color: c.textMuted, fontSize: 12, fontWeight: '500', marginTop: 1 },
    check: { color: c.brandText, fontSize: 16, fontWeight: '900' }
  });
