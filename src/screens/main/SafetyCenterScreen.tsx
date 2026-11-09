import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarkBackground } from '../../components/DarkBackground';
import { VerifiedTick } from '../../components/VerifiedTick';
import { useTopInset } from '../../hooks/useTopInset';
import { useAuth } from '../../hooks/useAuth';
import { updateSafety } from '../../services/apiService';
import { ThemedStatusBar, useTheme, useThemedStyles, type ThemeMode } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import type { RootStackParamList, SafetySettings } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'SafetyCenter'>;

function ToggleRow({ label, sub, value, onValueChange, disabled, last, styles, trackOn, trackOff }: any) {
  return (
    <View style={[styles.row, last ? styles.rowLast : null]}>
      <View style={{ flex: 1, paddingRight: spacing.md }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: trackOff, true: trackOn }}
        thumbColor="#fff"
      />
    </View>
  );
}

const TIPS = [
  'Keep chats inside Wovnn until you trust someone — sharing contact details early is a common scam signal.',
  'Meet in public for a first date and tell a friend where you’ll be.',
  'Block and report anyone who makes you uncomfortable — reports are reviewed and repeat offenders are removed.'
];

export function SafetyCenterScreen({ navigation }: Props) {
  const { user, token, refreshUser } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const topPad = useTopInset();

  const [safety, setSafety] = useState<SafetySettings>({
    verifiedOnlyMessages: user?.safety?.verifiedOnlyMessages ?? false,
    messageFirst: user?.safety?.messageFirst ?? false
  });
  const [busy, setBusy] = useState(false);
  const verified = Boolean(user?.professionVerified);

  async function toggle(key: keyof SafetySettings, next: boolean) {
    const prev = safety;
    setSafety({ ...safety, [key]: next }); // optimistic
    setBusy(true);
    try {
      await updateSafety({ [key]: next }, token);
      await refreshUser();
    } catch (e) {
      setSafety(prev); // revert on failure
      Alert.alert('Could not update', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <DarkBackground>
      <ThemedStatusBar />
      <View style={[styles.container, { paddingTop: topPad + spacing.md, paddingBottom: insets.bottom }]}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.back}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.title}>Safety Center</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <Text style={styles.sectionTitle}>Your verification</Text>
          <View style={styles.card}>
            <View style={styles.verifyRow}>
              <View style={styles.verifyNameRow}>
                <Text style={styles.verifyName}>{user?.name || 'You'}</Text>
                {verified ? <VerifiedTick size={18} /> : null}
              </View>
              <Text style={[styles.verifyStatus, verified ? styles.verifyOk : styles.verifyNo]}>
                {verified ? 'Verified professional' : 'Not verified yet'}
              </Text>
            </View>
            <Text style={styles.verifyHint}>
              {verified
                ? 'Your profession has been verified — matches see the blue tick next to your name.'
                : 'Get verified from your profile to earn the blue tick and reach people who only accept verified members.'}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Who can reach you</Text>
          <View style={styles.card}>
            <ToggleRow
              label="Verified-only messages"
              sub="Only profession-verified members can message you."
              value={safety.verifiedOnlyMessages}
              onValueChange={(v: boolean) => toggle('verifiedOnlyMessages', v)}
              disabled={busy}
              styles={styles}
              trackOn={colors.primary}
              trackOff={colors.border}
            />
            <ToggleRow
              label="I’ll message first"
              sub="In your matches, the other person can’t open the chat until you send the first message."
              value={safety.messageFirst}
              onValueChange={(v: boolean) => toggle('messageFirst', v)}
              disabled={busy}
              last
              styles={styles}
              trackOn={colors.primary}
              trackOff={colors.border}
            />
          </View>

          <Text style={styles.sectionTitle}>Staying safe</Text>
          <View style={styles.card}>
            {TIPS.map((tip, i) => (
              <View key={i} style={[styles.tipRow, i === TIPS.length - 1 ? styles.rowLast : null]}>
                <Text style={styles.tipDot}>•</Text>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </DarkBackground>
  );
}

const makeStyles = (c: ThemeColors, _mode: ThemeMode) =>
  StyleSheet.create({
    container: { flex: 1, paddingHorizontal: spacing.lg },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.md
    },
    back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
    backText: {
      fontSize: 30,
      lineHeight: 32,
      color: c.text,
      textAlign: 'center',
      textAlignVertical: 'center',
      includeFontPadding: false
    },
    title: { ...typography.subtitle, color: c.text, fontWeight: '900' },
    scroll: { paddingBottom: spacing.xxl },
    sectionTitle: {
      ...typography.caption,
      color: c.textMuted,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      fontSize: 12,
      marginBottom: spacing.xs,
      marginTop: spacing.lg
    },
    card: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 16,
      overflow: 'hidden'
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: c.border
    },
    rowLast: { borderBottomWidth: 0 },
    rowLabel: { ...typography.body, color: c.text, fontWeight: '700' },
    rowSub: { ...typography.caption, color: c.textMuted, marginTop: 2, lineHeight: 18 },
    verifyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
      paddingTop: spacing.md
    },
    verifyNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    verifyName: { ...typography.bodyStrong, color: c.text },
    verifyStatus: { ...typography.caption, fontWeight: '800' },
    verifyOk: { color: c.success },
    verifyNo: { color: c.textMuted },
    verifyHint: {
      ...typography.caption,
      color: c.textMuted,
      lineHeight: 18,
      paddingHorizontal: spacing.md,
      paddingTop: spacing.xs,
      paddingBottom: spacing.md
    },
    tipRow: {
      flexDirection: 'row',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      gap: spacing.sm
    },
    tipDot: { ...typography.body, color: c.brandText, fontWeight: '900' },
    tipText: { ...typography.caption, color: c.textMuted, lineHeight: 20, flex: 1 }
  });
