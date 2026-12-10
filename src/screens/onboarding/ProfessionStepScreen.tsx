import { useState } from 'react';
import { Text } from 'react-native';
import { useAuthText } from '../../components/auth/AuthKit';
import { OnboardingScaffold } from './OnboardingScaffold';
import { TOTAL_STEPS, useOnboarding } from './OnboardingContext';
import { ProfessionPicker } from '../../components/ProfessionPicker';
import { professionTheme } from '../../theme/professionTheme';

export function ProfessionStepScreen({ navigation }: any) {
  const { draft, persist } = useOnboarding();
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
