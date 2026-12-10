import { useState, type ReactNode } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AuthField, AuthShell, BackButton, Eyebrow, useAuthText } from '../../components/auth/AuthKit';
import { GradientButton } from '../../components/GradientButton';
import { useAuth } from '../../hooks/useAuth';
import { DEV_BYPASS_AUTH } from '../../constants/config';
import { ThemedStatusBar, useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';

// Shared "choose a method" screen for both Sign up and Login.
export function MethodScreenBase({
  navigation,
  mode
}: {
  navigation: any;
  mode: 'register' | 'login';
}) {
  const { devBypass, googleSignIn, setPendingReferral } = useAuth();
  const styles = useThemedStyles(makeStyles);
  const authText = useAuthText();
  const isRegister = mode === 'register';
  const [showInvite, setShowInvite] = useState(false);
  const [inviteCode, setInviteCode] = useState('');

  async function handleGoogle() {
    if (DEV_BYPASS_AUTH) {
      try {
        await devBypass();
      } catch (error) {
        Alert.alert('Dev login failed', (error as Error).message);
      }
      return;
    }
    try {
      await googleSignIn(); // null = user cancelled; navigation happens on session set
    } catch (error) {
      Alert.alert('Google sign-in failed', (error as Error).message);
    }
  }

  async function handleSocial() {
    if (DEV_BYPASS_AUTH) {
      try {
        await devBypass();
      } catch (error) {
        Alert.alert('Dev login failed', (error as Error).message);
      }
      return;
    }
    Alert.alert('Coming soon', `Social ${isRegister ? 'sign up' : 'login'} isn’t available yet. Please use your phone number.`);
  }

  return (
    <AuthShell>
      <ThemedStatusBar />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <BackButton onPress={() => navigation.goBack()} />

        <View style={styles.header}>
          <Eyebrow>{isRegister ? 'Join Wovnn' : 'Welcome back'}</Eyebrow>
          <Text style={authText.title}>{isRegister ? 'Create your account' : 'Sign in to Wovnn'}</Text>
          <Text style={authText.desc}>Choose how you’d like to continue.</Text>
        </View>

        <View style={styles.list}>
          <MethodRow
            icon={<Feather name="smartphone" size={19} color={styles.iconInk.color} />}
            title="Use mobile number"
            hint={isRegister ? 'We’ll send you a verification code' : 'Sign in with a one-time code'}
            onPress={() => navigation.navigate('PhoneEntry')}
          />
          <MethodRow
            icon={<Text style={styles.googleG}>G</Text>}
            title="Continue with Google"
            hint="Fast and secure"
            onPress={handleGoogle}
          />
          <MethodRow
            icon={<Feather name="facebook" size={18} color={styles.iconInk.color} />}
            title="Continue with Facebook"
            hint="Use your Facebook profile"
            onPress={handleSocial}
            last
          />
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <GradientButton
          variant="outline"
          icon="mail"
          title={isRegister ? 'Sign up with email' : 'Log in with email'}
          onPress={() => navigation.navigate('Auth', { initialMode: mode })}
        />

        <View style={styles.switchRow}>
          <Text style={styles.switchText}>{isRegister ? 'Already have an account?' : 'New to Wovnn?'}</Text>
          <Text style={styles.switchAction} onPress={() => navigation.replace(isRegister ? 'LoginMethod' : 'SignUpMethod')}>
            {isRegister ? 'Sign in' : 'Create one'}
          </Text>
        </View>

        {isRegister ? (
          <View style={styles.inviteWrap}>
            {showInvite ? (
              <AuthField
                style={styles.inviteInput}
                placeholder="Invite code (optional)"
                autoCapitalize="characters"
                autoCorrect={false}
                autoFocus
                maxLength={10}
                value={inviteCode}
                onChangeText={(t) => {
                  const up = t.toUpperCase();
                  setInviteCode(up);
                  // Stashed now; attached to whichever signup method they pick.
                  setPendingReferral(up);
                }}
              />
            ) : (
              <Pressable onPress={() => setShowInvite(true)} hitSlop={10} style={styles.inviteLinkRow}>
                <Feather name="gift" size={14} color={styles.inviteLink.color} />
                <Text style={styles.inviteLink}>Have an invite code?</Text>
              </Pressable>
            )}
          </View>
        ) : null}
      </ScrollView>
    </AuthShell>
  );
}

function MethodRow({
  icon,
  title,
  hint,
  onPress,
  last
}: {
  icon: ReactNode;
  title: string;
  hint: string;
  onPress: () => void;
  last?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      style={({ pressed }) => [styles.row, !last && styles.rowDivider, pressed && styles.rowPressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View style={styles.rowIcon}>{icon}</View>
      <View style={styles.rowInfo}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowHint}>{hint}</Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    scroll: { flexGrow: 1, paddingBottom: spacing.lg },
    header: { marginTop: spacing.xl, marginBottom: spacing.xl },
    // One grouped card with hairline separators, rather than three floating tiles.
    list: { backgroundColor: c.card, borderRadius: 22, borderWidth: 1, borderColor: c.border, overflow: 'hidden' },
    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 16, gap: 14 },
    rowDivider: { borderBottomWidth: 1, borderBottomColor: c.border },
    rowPressed: { backgroundColor: c.surface },
    rowIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    iconInk: { color: c.text },
    googleG: { fontFamily: fonts.sansBold, fontSize: 17, color: c.text },
    rowInfo: { flex: 1 },
    rowTitle: { fontFamily: fonts.sansSemiBold, color: c.text, fontSize: 15.5 },
    rowHint: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 13, marginTop: 2 },
    dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.lg },
    dividerLine: { flex: 1, height: 1, backgroundColor: c.border },
    dividerText: { fontFamily: fonts.displayItalic, color: c.textMuted, fontSize: 14, paddingHorizontal: spacing.md },
    switchRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: spacing.lg },
    switchText: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 14 },
    switchAction: { fontFamily: fonts.sansBold, color: c.text, fontSize: 14, textDecorationLine: 'underline' },
    inviteWrap: { alignItems: 'center', marginTop: spacing.md },
    inviteLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
    inviteLink: { fontFamily: fonts.sansSemiBold, color: c.textMuted, fontSize: 13 },
    inviteInput: { alignSelf: 'stretch', textAlign: 'center', letterSpacing: 2, fontFamily: fonts.sansBold }
  });
