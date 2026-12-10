import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthShell, BrandMark } from '../../components/auth/AuthKit';
import { HeroCarousel } from '../../components/auth/HeroCarousel';
import { useAuth } from '../../hooks/useAuth';
import { DEV_BYPASS_AUTH } from '../../constants/config';
import { API_BASE_URL } from '../../constants/api';
import { darkTheme } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import type { AuthStackParamList } from '../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

// The hero is photography under a midnight scrim in BOTH themes, so this
// screen speaks in the dark palette: ivory type, an ivory primary pill.
const d = darkTheme;

export function WelcomeScreen({ navigation }: Props) {
  const { devBypass } = useAuth();

  async function handleDevSkip() {
    try {
      await devBypass();
    } catch (error) {
      Alert.alert('Dev login failed', `${(error as Error).message}\n\nIs the backend running?`);
    }
  }

  return (
    <AuthShell hero={<HeroCarousel />}>
      <StatusBar style="light" />
      <View style={styles.top}>
        <BrandMark tone="light" />
      </View>

      <View style={styles.bottom}>
        <Text style={styles.kicker}>Dating, by the work you love</Text>
        <Text style={styles.headline}>
          {'Fall for someone\nwho loves their\n'}
          <Text style={styles.accent}>craft.</Text>
        </Text>
        <Text style={styles.body}>
          Surgeons, designers, engineers, chefs — meet people through the work that shapes them, so every first hello starts somewhere real.
        </Text>

        <View style={styles.actions}>
          <Pressable
            onPress={() => navigation.navigate('SignUpMethod')}
            style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.primaryLabel}>Create an account</Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('LoginMethod')}
            style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryLabel}>I already have an account</Text>
          </Pressable>

          {DEV_BYPASS_AUTH ? (
            <Pressable style={styles.devButton} onPress={handleDevSkip} accessibilityRole="button">
              <Text style={styles.devLabel}>Skip login (dev)</Text>
            </Pressable>
          ) : null}
        </View>

        <Text style={styles.legal}>
          By continuing you agree to our{' '}
          <Text style={styles.legalLink} onPress={() => Linking.openURL(`${API_BASE_URL}/terms`)}>
            Terms
          </Text>
          {' and '}
          <Text style={styles.legalLink} onPress={() => Linking.openURL(`${API_BASE_URL}/privacy`)}>
            Privacy Policy
          </Text>
          .
        </Text>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  top: { paddingTop: spacing.sm },
  bottom: { flex: 1, justifyContent: 'flex-end' },
  kicker: {
    fontFamily: fonts.sansBold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: d.gold,
    marginBottom: spacing.sm
  },
  headline: {
    fontFamily: fonts.displayBold,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -0.9,
    color: d.text
  },
  accent: { fontFamily: fonts.displayItalic, color: d.text },
  body: {
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 23,
    color: d.textDim,
    marginTop: spacing.sm,
    maxWidth: 340
  },
  actions: { gap: spacing.sm, marginTop: spacing.xl },
  primary: {
    height: 56,
    borderRadius: 999,
    backgroundColor: d.ink,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryLabel: { fontFamily: fonts.sansBold, fontSize: 16, letterSpacing: 0.2, color: d.onInk },
  secondary: {
    height: 56,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(246,241,234,0.42)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  secondaryLabel: { fontFamily: fonts.sansBold, fontSize: 16, letterSpacing: 0.2, color: d.text },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  devButton: {
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: d.borderStrong
  },
  devLabel: { fontFamily: fonts.sansSemiBold, color: d.textMuted, fontSize: 13 },
  legal: {
    fontFamily: fonts.sans,
    color: d.textMuted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: spacing.md
  },
  legalLink: { fontFamily: fonts.sansSemiBold, color: d.textDim, textDecorationLine: 'underline' }
});
