import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { resendEmailVerification, verifyEmail } from '../services/apiService';
import { useTheme, useThemedStyles, type ThemeMode } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';

// Non-blocking nudge to confirm ownership of a signup email. Renders nothing
// for phone/social accounts or once verified.
export function EmailVerifyBanner() {
  const { user, token, updateLocalUser } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user?.email || user.emailVerified) return null;

  async function sendCode() {
    try {
      setBusy(true);
      setStatus('');
      const res = await resendEmailVerification(token);
      if (res.alreadyVerified) {
        await updateLocalUser({ ...user, emailVerified: true });
        return;
      }
      if (res.devCode) {
        setDevCode(res.devCode);
        setCode(res.devCode);
      }
      setOpen(true);
      setStatus('Code sent — check your email.');
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (!code.trim()) return;
    try {
      setBusy(true);
      setStatus('');
      const res = await verifyEmail(code.trim(), token);
      await updateLocalUser(res.user); // emailVerified now true → banner unmounts
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <Feather name="mail" size={17} color={colors.gold} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Verify your email</Text>
          <Text style={styles.sub} numberOfLines={1}>{user.email}</Text>
        </View>
        {!open ? (
          <Pressable onPress={sendCode} disabled={busy} style={styles.btn} accessibilityRole="button">
            <Text style={styles.btnText}>{busy ? '…' : 'Send code'}</Text>
          </Pressable>
        ) : null}
      </View>

      {open ? (
        <View style={styles.entry}>
          {devCode ? <Text style={styles.dev}>Dev code: {devCode}</Text> : null}
          <View style={styles.entryRow}>
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder="6-digit code"
              placeholderTextColor={colors.textFaint}
              style={styles.input}
              keyboardType="number-pad"
            />
            <Pressable onPress={submit} disabled={busy || !code.trim()} style={styles.btn} accessibilityRole="button">
              <Text style={styles.btnText}>{busy ? '…' : 'Verify'}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {status ? <Text style={styles.status}>{status}</Text> : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors, _mode: ThemeMode) =>
  StyleSheet.create({
    wrap: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.champagneLine,
      borderRadius: 20,
      padding: spacing.md,
      gap: spacing.sm
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    icon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      borderWidth: 1,
      borderColor: c.champagneLine,
      alignItems: 'center',
      justifyContent: 'center'
    },
    title: { color: c.text, fontFamily: fonts.sansSemiBold, fontSize: 14.5 },
    sub: { color: c.textMuted, fontFamily: fonts.sans, fontSize: 12.5, marginTop: 1 },
    btn: {
      backgroundColor: c.ink,
      borderRadius: 999,
      paddingHorizontal: 16,
      minHeight: 38,
      alignItems: 'center',
      justifyContent: 'center'
    },
    btnText: { color: c.onInk, fontFamily: fonts.sansBold, fontSize: 13 },
    entry: { gap: 6 },
    dev: { color: c.gold, fontFamily: fonts.sansSemiBold, fontSize: 12.5 },
    entryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    input: {
      flex: 1,
      backgroundColor: c.bg,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: spacing.md,
      paddingVertical: 10,
      color: c.text,
      fontSize: 15,
      fontFamily: fonts.sansMedium,
      letterSpacing: 2
    },
    status: { color: c.textMuted, fontFamily: fonts.sans, fontSize: 12.5 }
  });
