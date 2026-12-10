import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthField, AuthShell, BackButton, Eyebrow, useAuthText } from '../../components/auth/AuthKit';
import { GradientButton } from '../../components/GradientButton';
import { useAuth } from '../../hooks/useAuth';
import { ThemedStatusBar, useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import type { AuthMethod, AuthMode, AuthStackParamList } from '../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Auth'>;

export function AuthScreen({ route, navigation }: Props) {
  const { signIn, signUp } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const authText = useAuthText();
  const [mode, setMode] = useState<AuthMode>(route.params?.initialMode ?? 'login');
  const [authMethod, setAuthMethod] = useState<AuthMethod>('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === 'register';
  const isPhone = authMethod === 'phone';
  const isDisabled = isSubmitting || (isPhone ? false : !email || !password || (isRegister && !name));

  async function handleSubmit() {
    if (isPhone) {
      navigation.navigate('PhoneEntry');
      return;
    }
    try {
      setIsSubmitting(true);
      setError('');
      if (isRegister) await signUp({ name, email, password });
      else await signIn({ email, password });
    } catch (submitError) {
      setError((submitError as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <ThemedStatusBar />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingBottom: spacing.lg }}>
          <BackButton onPress={() => navigation.goBack()} />

          <View style={styles.head}>
            <Eyebrow>{isRegister ? 'Create account' : 'Welcome back'}</Eyebrow>
            <Text style={authText.title}>{isRegister ? 'Join Wovnn' : 'Sign in'}</Text>
            <Text style={authText.desc}>Professionals matching with professionals.</Text>
          </View>

          {/* Email / Phone toggle */}
          <View style={styles.toggle}>
            <Pressable accessibilityRole="button" onPress={() => setAuthMethod('email')} style={[styles.tab, !isPhone ? styles.tabActive : null]}>
              <Text style={[styles.tabLabel, !isPhone ? styles.tabLabelActive : null]}>Email</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setAuthMethod('phone')} style={[styles.tab, isPhone ? styles.tabActive : null]}>
              <Text style={[styles.tabLabel, isPhone ? styles.tabLabelActive : null]}>Phone</Text>
            </Pressable>
          </View>

          {isPhone ? (
            <View style={styles.phoneHintRow}>
              <Feather name="message-circle" size={15} color={colors.textMuted} style={{ marginTop: 3 }} />
              <Text style={styles.phoneHint}>We’ll verify your number with a one-time code on the next screen.</Text>
            </View>
          ) : (
            <View style={styles.fields}>
              {isRegister ? <AuthField value={name} onChangeText={setName} placeholder="Full name" autoCapitalize="words" /> : null}
              <AuthField value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" keyboardType="email-address" />
              <AuthField value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry />
            </View>
          )}

          {!isPhone && !isRegister ? (
            <Pressable
              onPress={() => navigation.navigate('ForgotPassword', { email })}
              hitSlop={10}
              style={styles.forgotWrap}
              accessibilityRole="button"
            >
              <Text style={styles.forgotLink}>Forgot password?</Text>
            </Pressable>
          ) : null}

          {error ? <Text style={authText.error}>{error}</Text> : null}

          <GradientButton
            title={isSubmitting ? 'Please wait…' : isPhone ? 'Continue' : isRegister ? 'Create account' : 'Sign in'}
            onPress={handleSubmit}
            disabled={isDisabled}
            loading={isSubmitting}
            style={{ marginTop: spacing.xl }}
          />

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>{isRegister ? 'Already have an account?' : 'New here?'}</Text>
            <Text style={styles.switchAction} onPress={() => setMode(isRegister ? 'login' : 'register')}>
              {isRegister ? 'Sign in' : 'Create one'}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthShell>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    head: { marginTop: spacing.xl, marginBottom: spacing.xl },
    // Segmented control: hairline track, ink fill on the active segment.
    toggle: {
      flexDirection: 'row',
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border,
      padding: 4,
      marginBottom: spacing.lg
    },
    tab: { flex: 1, borderRadius: 999, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
    tabActive: { backgroundColor: c.ink },
    tabLabel: { fontFamily: fonts.sansSemiBold, color: c.textMuted, fontSize: 14 },
    tabLabelActive: { color: c.onInk },
    fields: { gap: spacing.sm },
    phoneHintRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.sm },
    phoneHint: { flex: 1, fontFamily: fonts.sans, color: c.textMuted, fontSize: 14, lineHeight: 21 },
    forgotWrap: { alignSelf: 'flex-end', marginTop: spacing.sm, minHeight: 32, justifyContent: 'center' },
    forgotLink: { fontFamily: fonts.sansSemiBold, color: c.text, fontSize: 13, textDecorationLine: 'underline' },
    switchRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: spacing.lg },
    switchText: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 14 },
    switchAction: { fontFamily: fonts.sansBold, color: c.text, fontSize: 14, textDecorationLine: 'underline' }
  });
