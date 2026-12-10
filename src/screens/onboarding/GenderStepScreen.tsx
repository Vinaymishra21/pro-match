import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FieldLabel, useAuthText } from '../../components/auth/AuthKit';
import { OnboardingScaffold } from './OnboardingScaffold';
import { TOTAL_STEPS, useOnboarding } from './OnboardingContext';
import { genderOptions } from '../../features/profile/constants/profileOptions';
import { useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && !on && styles.chipPressed]}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
    >
      <Text style={[styles.chipText, on ? styles.chipTextOn : null]}>{label}</Text>
    </Pressable>
  );
}

export function GenderStepScreen({ navigation }: any) {
  const { draft, persist } = useOnboarding();
  const styles = useThemedStyles(makeStyles);
  const authText = useAuthText();
  const [gender, setGender] = useState(draft.gender);
  const [pref, setPref] = useState<string[]>(draft.genderPreference || []);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  function togglePref(opt: string) {
    setPref((p) => (p.includes(opt) ? p.filter((x) => x !== opt) : [...p, opt]));
  }

  async function save(goNext: () => void) {
    try {
      setBusy(true);
      setErr('');
      await persist({ gender, genderPreference: pref });
      goNext();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <OnboardingScaffold
      step={6}
      total={TOTAL_STEPS}
      title="You & who you'd like to meet"
      subtitle="This powers your matches. You can change it anytime — or skip for now."
      onNext={() => save(() => navigation.navigate('About'))}
      loading={busy}
      onBack={() => navigation.goBack()}
      onSkip={() => navigation.navigate('About')}
    >
      <FieldLabel>I am</FieldLabel>
      <View style={styles.wrap}>
        {genderOptions.map((g) => (
          <Chip key={g} label={g} on={gender === g} onPress={() => setGender(gender === g ? '' : g)} />
        ))}
      </View>

      <View style={{ height: spacing.xl }} />

      <FieldLabel>Interested in</FieldLabel>
      <View style={styles.wrap}>
        {genderOptions.map((g) => (
          <Chip key={g} label={g} on={pref.includes(g)} onPress={() => togglePref(g)} />
        ))}
      </View>
      {err ? <Text style={authText.error}>{err}</Text> : null}
    </OnboardingScaffold>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    chip: {
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: 999,
      paddingHorizontal: 18,
      minHeight: 44,
      justifyContent: 'center',
      backgroundColor: 'transparent'
    },
    chipPressed: { backgroundColor: c.surface },
    chipOn: { borderColor: c.ink, backgroundColor: c.ink },
    chipText: { fontFamily: fonts.sansSemiBold, color: c.textDim, fontSize: 14.5 },
    chipTextOn: { color: c.onInk }
  });
