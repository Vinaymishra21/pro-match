import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useAuthText } from '../../components/auth/AuthKit';
import { OnboardingScaffold } from './OnboardingScaffold';
import { TOTAL_STEPS, useOnboarding } from './OnboardingContext';
import { ProfessionPicker } from '../../components/ProfessionPicker';
import { professionTheme } from '../../theme/professionTheme';
import { useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';

export function ProfessionStepScreen({ navigation }: any) {
  const { draft, persist } = useOnboarding();
  const styles = useThemedStyles(makeStyles);
  const authText = useAuthText();
  const [world, setWorld] = useState(draft.profession);
  const [title, setTitle] = useState(draft.jobTitle);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function next() {
    if (!world) return;
    try {
      setBusy(true);
      setErr('');
      await persist({ profession: world, jobTitle: title });
      navigation.navigate('Photos');
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <OnboardingScaffold
      step={3}
      total={TOTAL_STEPS}
      title="What's your profession?"
      subtitle="Your superpower — you'll match within your field, and it becomes your signature colour across the app."
      onNext={next}
      nextLabel={world ? `Continue as ${professionTheme(world).emoji} ${title || world}` : 'Select a profession'}
      nextDisabled={!world}
      loading={busy}
      onBack={() => navigation.goBack()}
    >
      <ProfessionPicker
        onSelect={(nextWorld, nextTitle) => {
          setWorld(nextWorld);
          setTitle(nextTitle);
        }}
        selectedWorld={world}
        selectedTitle={title}
      />
      {err ? <Text style={authText.error}>{err}</Text> : null}
    </OnboardingScaffold>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
    cardWrap: { width: '48%' },
    card: {
      height: 104,
      borderRadius: 20,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      padding: spacing.md,
      justifyContent: 'space-between'
    },
    cardSelected: {
      borderWidth: 0,
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.4,
      shadowRadius: 16,
      elevation: 6
    },
    cardEmoji: { fontSize: 28 },
    cardLabel: { fontSize: 15, fontWeight: '800', color: c.text },
    cardLabelSelected: { fontSize: 15, fontWeight: '900', color: '#fff' },
    check: {
      position: 'absolute',
      top: 10,
      right: 10,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.35)',
      alignItems: 'center',
      justifyContent: 'center'
    },
    checkMark: { color: '#fff', fontWeight: '900', fontSize: 13 }
  });
