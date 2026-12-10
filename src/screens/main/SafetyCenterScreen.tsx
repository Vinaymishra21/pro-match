import { Feather } from '@expo/vector-icons';
import { GUIDES } from '../../constants/guides';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarkBackground } from '../../components/DarkBackground';
import { VerifiedTick } from '../../components/VerifiedTick';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTopInset } from '../../hooks/useTopInset';
import { useAuth } from '../../hooks/useAuth';
import { updateSafety } from '../../services/apiService';
import { ThemedStatusBar, useTheme, useThemedStyles, type ThemeMode } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts, typography } from '../../theme/typography';
import type { RootStackParamList, SafetySettings } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'SafetyCenter'>;

function ToggleRow({ label, sub, icon, value, onValueChange, disabled, last, styles, colors }: any) {
  return (
    <View style={[styles.row, last ? styles.rowLast : null]}>
      <View style={styles.rowIcon}>
        <Feather name={icon} size={16} color={colors.text} />
      </View>
      <View style={{ flex: 1, paddingRight: spacing.sm }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.surfaceStrong, true: colors.ink }}
        thumbColor={Platform.OS === 'android' ? (value ? colors.onInk : colors.card) : undefined}
        ios_backgroundColor={colors.surfaceStrong}
        accessibilityLabel={label}
      />
    </View>
  );
}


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
      <View style={[styles.container, { paddingTop: topPad + spacing.sm, paddingBottom: insets.bottom }]}>
        <ScreenHeader title="Safety Center" onBack={() => navigation.goBack()} />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <Text style={styles.sectionTitle}>Your verification</Text>
          <View style={styles.card}>
            <View style={styles.verifyRow}>
              <View style={[styles.rowIcon, styles.verifyIcon]}>
                <Feather name={verified ? 'check-circle' : 'shield'} size={17} color={colors.gold} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.verifyNameRow}>
                  <Text style={styles.verifyName}>{user?.name || 'You'}</Text>
                  {verified ? <VerifiedTick size={16} /> : null}
                </View>
                <Text style={[styles.verifyStatus, verified ? styles.verifyOk : styles.verifyNo]}>
                  {verified ? 'Verified professional' : 'Not verified yet'}
                </Text>
              </View>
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
              colors={colors}
              icon="check-circle"
            />
            <ToggleRow
              label="I’ll message first"
              sub="In your matches, the other person can’t open the chat until you send the first message."
              value={safety.messageFirst}
              onValueChange={(v: boolean) => toggle('messageFirst', v)}
              disabled={busy}
              last
              styles={styles}
              colors={colors}
              icon="message-circle"
            />
          </View>

          <Text style={styles.sectionTitle}>Guides</Text>
          <View style={guideStyles.grid}>
            {GUIDES.filter((g) => g.topic === 'safety').map((g) => (
              <Pressable
                key={g.id}
                onPress={() => navigation.navigate('Guide', { topic: 'safety', articleId: g.id })}
                style={({ pressed }) => [styles.card, guideStyles.tile, pressed && { opacity: 0.7 }]}
                accessibilityRole="button"
                accessibilityLabel={g.title}
              >
                <View style={styles.rowIcon}>
                  <Feather name={g.icon} size={16} color={colors.text} />
                </View>
                <Text style={[guideStyles.title, { color: colors.text }]}>{g.title}</Text>
                <Text style={[guideStyles.sub, { color: colors.textMuted }]} numberOfLines={3}>
                  {g.summary}
                </Text>
              </Pressable>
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
    scroll: { paddingTop: spacing.sm, paddingBottom: spacing.xxl },
    sectionTitle: {
      fontFamily: fonts.sansBold,
      fontSize: 10.5,
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      color: c.gold,
      marginBottom: spacing.xs,
      marginTop: spacing.xl,
      marginLeft: 4
    },
    card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: 22, overflow: 'hidden' },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.borderStrong
    },
    rowLast: { borderBottomWidth: 0 },
    rowIcon: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center'
    },
    rowLabel: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: c.text },
    rowSub: { fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18, color: c.textMuted, marginTop: 2 },
    verifyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingTop: spacing.md },
    verifyIcon: { borderColor: c.champagneLine, backgroundColor: 'transparent' },
    verifyNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    verifyName: { fontFamily: fonts.display, fontSize: 18, color: c.text },
    verifyStatus: { fontFamily: fonts.sansSemiBold, fontSize: 12.5, marginTop: 1 },
    verifyOk: { color: c.success },
    verifyNo: { color: c.textMuted },
    verifyHint: {
      fontFamily: fonts.sans,
      fontSize: 13.5,
      lineHeight: 20,
      color: c.textMuted,
      paddingHorizontal: spacing.md,
      paddingTop: spacing.sm,
      paddingBottom: spacing.md
    }
  });

const guideStyles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: { width: '48.5%', minHeight: 160, gap: 10, marginBottom: 10, padding: spacing.md },
  title: { fontFamily: fonts.display, fontSize: 16, lineHeight: 21 },
  sub: { fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18 }
});
