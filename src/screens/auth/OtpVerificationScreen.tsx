import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthShell, BackButton, Eyebrow, useAuthText } from '../../components/auth/AuthKit';
import { GradientButton } from '../../components/GradientButton';
import { useAuth } from '../../hooks/useAuth';
import { ThemedStatusBar, useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import type { AuthStackParamList } from '../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'OtpVerification'>;

const LEN = 6;

export function OtpVerificationScreen({ navigation, route }: Props) {
  const { verifyOtp } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const authText = useAuthText();
  const { countryCode, phoneNumber } = route.params;
  const fullPhone = `${countryCode}${phoneNumber}`;
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focused, setFocused] = useState(true);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const canContinue = useMemo(() => otp.trim().length >= 4 && !isSubmitting, [otp, isSubmitting]);

  async function handleNext() {
    if (!canContinue) return;
    try {
      setIsSubmitting(true);
      setError('');
      await verifyOtp(fullPhone, otp.trim());
    } catch (verifyError) {
      setError((verifyError as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const cells = Array.from({ length: LEN }, (_, i) => otp[i] || '');

  return (
    <AuthShell>
      <ThemedStatusBar />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <View>
          <BackButton onPress={() => navigation.goBack()} />

          <View style={styles.head}>
            <Eyebrow>One last step</Eyebrow>
            <Text style={authText.title}>Enter the code</Text>
            <Text style={authText.desc}>
              We sent a 6-digit code to{' '}
              <Text style={styles.phone}>
                {countryCode} {phoneNumber}
              </Text>
            </Text>
          </View>

          {/* Segmented code display (taps focus the hidden input) */}
          <Pressable
            style={styles.cellsRow}
            onPress={() => inputRef.current?.focus()}
            accessibilityRole="button"
            accessibilityLabel="Enter verification code"
          >
            {cells.map((c, i) => {
              const isCursor = focused && (i === otp.length || (otp.length === LEN && i === LEN - 1));
              return (
                <View key={i} style={[styles.cell, Boolean(c) && styles.cellFilled, isCursor && styles.cellActive]}>
                  <Text style={styles.cellText}>{c}</Text>
                </View>
              );
            })}
          </Pressable>

          {/* Hidden input that actually captures the code */}
          <TextInput
            ref={inputRef}
            value={otp}
            onChangeText={(next) => setOtp(next.replace(/\D/g, '').slice(0, LEN))}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            style={styles.hiddenInput}
            autoFocus
            maxLength={LEN}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
          />

          {error ? <Text style={authText.error}>{error}</Text> : null}

          <View style={styles.resendRow}>
            <Text style={styles.resend}>Didn’t get it?</Text>
            <Pressable onPress={() => navigation.goBack()} hitSlop={10} accessibilityRole="button">
              <Text style={styles.resendLink}>Change number</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.noteRow}>
            <Feather name="shield" size={14} color={colors.textMuted} style={styles.noteIcon} />
            <Text style={styles.noteText}>We never share this with anyone and it won’t be on your profile.</Text>
          </View>
          <GradientButton title="Verify" onPress={handleNext} disabled={!canContinue} loading={isSubmitting} />
        </View>
      </KeyboardAvoidingView>
    </AuthShell>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1, justifyContent: 'space-between' },
    head: { marginTop: spacing.xl, marginBottom: spacing.xl },
    phone: { fontFamily: fonts.sansSemiBold, color: c.text },
    cellsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
    cell: {
      flex: 1,
      height: 66,
      borderRadius: 16,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    cellFilled: { borderColor: c.borderStrong },
    cellActive: { borderColor: c.ink, borderWidth: 1.5 },
    cellText: { fontFamily: fonts.display, fontSize: 28, color: c.text },
    hiddenInput: { position: 'absolute', opacity: 0, height: 1, width: 1 },
    resendRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: spacing.lg },
    resend: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 14 },
    resendLink: { fontFamily: fonts.sansBold, color: c.text, fontSize: 14, textDecorationLine: 'underline' },
    footer: { gap: spacing.md, paddingBottom: spacing.sm },
    noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs, paddingHorizontal: 4 },
    noteIcon: { marginTop: 3 },
    noteText: { flex: 1, fontFamily: fonts.sans, fontSize: 13, lineHeight: 20, color: c.textMuted }
  });
