import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { DarkBackground } from '../../components/DarkBackground';
import { ScreenHeader } from '../../components/ScreenHeader';
import type { FeatherName } from '../../components/GradientButton';
import { useTopInset } from '../../hooks/useTopInset';
import { API_BASE_URL } from '../../constants/api';
import { useAuth } from '../../hooks/useAuth';
import { ThemedStatusBar, useTheme, useThemedStyles, type ThemeMode, type ThemeScheme } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import type { RootStackParamList } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const APPEARANCE_OPTIONS: { value: ThemeScheme; label: string; icon: FeatherName }[] = [
  { value: 'light', label: 'Light', icon: 'sun' },
  { value: 'dark', label: 'Dark', icon: 'moon' },
  { value: 'system', label: 'System', icon: 'smartphone' }
];

function Row({ label, sublabel, icon, onPress, danger, last, styles, colors }: any) {
  const tint = danger ? colors.danger : colors.text;
  return (
    <Pressable
      style={({ pressed }) => [styles.row, last ? styles.rowLast : null, pressed ? styles.rowPressed : null]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <Feather name={icon} size={16} color={tint} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, danger ? styles.danger : null]}>{label}</Text>
        {sublabel ? <Text style={styles.rowSub}>{sublabel}</Text> : null}
      </View>
      <Feather name="chevron-right" size={17} color={danger ? colors.danger : colors.textFaint} />
    </Pressable>
  );
}

export function SettingsScreen({ navigation }: Props) {
  const { user, signOut, deactivateAccount, deleteAccount } = useAuth();
  const { colors, scheme, setScheme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const topPad = useTopInset();
  const [busy, setBusy] = useState('');

  function confirmLogout() {
    Alert.alert('Log out?', 'You can log back in anytime.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => signOut() }
    ]);
  }

  function confirmDeactivate() {
    Alert.alert(
      'Deactivate account?',
      "Your profile will be hidden and you won't appear in Discover or Matches. Log back in anytime to restore it.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy('deactivate');
              await deactivateAccount();
            } catch (e) {
              Alert.alert('Could not deactivate', (e as Error).message);
            } finally {
              setBusy('');
            }
          }
        }
      ]
    );
  }

  function confirmDelete() {
    Alert.alert(
      'Delete account permanently?',
      'This erases your profile, matches, and messages. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete forever',
          style: 'destructive',
          onPress: () =>
            // Second confirmation — destructive + irreversible.
            Alert.alert('Are you absolutely sure?', 'There is no way to recover your account after this.', [
              { text: 'Keep my account', style: 'cancel' },
              {
                text: 'Delete forever',
                style: 'destructive',
                onPress: async () => {
                  try {
                    setBusy('delete');
                    await deleteAccount();
                  } catch (e) {
                    Alert.alert('Could not delete', (e as Error).message);
                  } finally {
                    setBusy('');
                  }
                }
              }
            ])
        }
      ]
    );
  }

  return (
    <DarkBackground>
      <ThemedStatusBar />
      <View
        style={[
          styles.container,
          {
            paddingTop: topPad + spacing.sm,
            paddingBottom: insets.bottom
          }
        ]}
      >
      <ScreenHeader title="Settings" onBack={() => navigation.goBack()} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Text style={styles.kicker}>YOUR ACCOUNT</Text>
        <Text style={styles.account}>{user?.name || 'Your account'}</Text>
        {user?.phone || user?.email ? <Text style={styles.accountSub}>{user?.phone || user?.email}</Text> : null}

        <Text style={styles.sectionTitle}>Appearance</Text>
        <View style={styles.card}>
          <View style={styles.segmentTrack}>
            {APPEARANCE_OPTIONS.map((option) => {
              const active = scheme === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setScheme(option.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.segment,
                    active ? styles.segmentActive : null,
                    pressed && !active ? styles.segmentPressed : null
                  ]}
                >
                  <Feather name={option.icon} size={14} color={active ? colors.onInk : colors.textMuted} />
                  <Text style={[styles.segmentLabel, active ? styles.segmentLabelActive : null]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.segmentHint}>System follows your device setting</Text>
        </View>

        <Text style={styles.sectionTitle}>Safety & invites</Text>
        <View style={styles.card}>
          <Row
            label="Safety Center" icon="shield"
            sublabel="Verification, who can message you, safety tips"
            onPress={() => navigation.navigate('SafetyCenter')}
            styles={styles} colors={colors}
          />
          <Row
            label="Invite friends" icon="gift"
            sublabel="Share your code — you both get credits"
            onPress={() => navigation.navigate('Referral')}
            last
            styles={styles} colors={colors}
          />
        </View>

        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.card}>
          <Row label="Log out" icon="log-out" onPress={confirmLogout} styles={styles} colors={colors} />
          <Row
            label="Deactivate account" icon="eye-off"
            sublabel="Hide your profile — restore anytime by logging in"
            onPress={confirmDeactivate}
            last
            styles={styles} colors={colors}
          />
        </View>

        <Text style={styles.sectionTitle}>Support & Legal</Text>
        <View style={styles.card}>
          <Row
            label="Contact support" icon="mail"
            sublabel="wovnnsupport@gmail.com"
            onPress={() => Linking.openURL('mailto:wovnnsupport@gmail.com?subject=Wovnn%20Support')}
            styles={styles} colors={colors}
          />
          <Row
            label="Terms of Service" icon="file-text"
            onPress={() => Linking.openURL(`${API_BASE_URL}/terms`)}
            styles={styles} colors={colors}
          />
          <Row
            label="Privacy Policy" icon="lock"
            onPress={() => Linking.openURL(`${API_BASE_URL}/privacy`)}
            last
            styles={styles} colors={colors}
          />
        </View>

        <Text style={styles.sectionTitle}>Danger zone</Text>
        <View style={styles.card}>
          <Row
            label="Delete account" icon="trash-2"
            sublabel="Permanently erase your data — cannot be undone"
            onPress={confirmDelete}
            danger
            last
            styles={styles} colors={colors}
          />
        </View>

        {busy ? (
          <View style={styles.busy}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.busyText}>
              {busy === 'delete' ? 'Deleting your account…' : 'Deactivating…'}
            </Text>
          </View>
        ) : null}
      </ScrollView>
      </View>
    </DarkBackground>
  );
}

const makeStyles = (c: ThemeColors, _mode: ThemeMode) =>
  StyleSheet.create({
    container: { flex: 1, paddingHorizontal: spacing.lg },
    scroll: { paddingTop: spacing.xl, paddingBottom: spacing.xxl },
    kicker: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.5, color: c.gold },
    account: { fontFamily: fonts.displayBold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: c.text, marginTop: 4 },
    accountSub: { fontFamily: fonts.sans, fontSize: 14, color: c.textMuted, marginTop: 2 },
    sectionTitle: {
      fontFamily: fonts.sansBold,
      fontSize: 10.5,
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      color: c.textMuted,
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
      paddingVertical: 14,
      minHeight: 60,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.borderStrong
    },
    rowLast: { borderBottomWidth: 0 },
    rowPressed: { backgroundColor: c.surface },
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
    rowIconDanger: { borderColor: c.brandBorder, backgroundColor: 'transparent' },
    rowLabel: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: c.text },
    rowSub: { fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18, color: c.textMuted, marginTop: 1 },
    danger: { color: c.danger },
    busy: { alignItems: 'center', marginTop: spacing.xl, gap: spacing.sm },
    busyText: { fontFamily: fonts.sans, fontSize: 14, color: c.textMuted },
    // Appearance segmented control — ink active segment, like the Profile tabs.
    segmentTrack: {
      flexDirection: 'row',
      margin: spacing.sm,
      padding: 4,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface
    },
    segment: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', minHeight: 40, borderRadius: 999 },
    segmentActive: { backgroundColor: c.ink },
    segmentPressed: { backgroundColor: c.surfaceStrong },
    segmentLabel: { fontFamily: fonts.sansSemiBold, fontSize: 13.5, color: c.textMuted },
    segmentLabelActive: { color: c.onInk },
    segmentHint: { fontFamily: fonts.sans, fontSize: 12, color: c.textMuted, paddingHorizontal: spacing.md, paddingBottom: spacing.sm }
  });
