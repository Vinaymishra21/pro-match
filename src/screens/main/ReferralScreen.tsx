import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarkBackground } from '../../components/DarkBackground';
import { GradientButton } from '../../components/GradientButton';
import { useTopInset } from '../../hooks/useTopInset';
import { useAuth } from '../../hooks/useAuth';
import { getReferral } from '../../services/apiService';
import { ThemedStatusBar, useThemedStyles, type ThemeMode } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import type { ReferralInfo, RootStackParamList } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Referral'>;

export function ReferralScreen({ navigation }: Props) {
  const { token } = useAuth();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const topPad = useTopInset();
  const [info, setInfo] = useState<ReferralInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await getReferral(token);
        if (alive) setInfo(data);
      } catch (e) {
        if (alive) setError((e as Error).message);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  async function onShare() {
    if (!info) return;
    try {
      await Share.share({ message: info.shareText });
    } catch {
      // user dismissed the share sheet — nothing to do
    }
  }

  return (
    <DarkBackground>
      <ThemedStatusBar />
      <View
        style={[
          styles.container,
          { paddingTop: topPad + spacing.md, paddingBottom: insets.bottom + spacing.lg }
        ]}
      >
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.back}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <Text style={styles.title}>Invite friends</Text>
          <View style={{ width: 32 }} />
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator />
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.error}>{error}</Text>
          </View>
        ) : info ? (
          <View style={styles.body}>
            <Text style={styles.lead}>
              Give {info.rewardCredits}, get {info.rewardCredits}
            </Text>
            <Text style={styles.sub}>
              Share your code. When a friend joins and completes their profile, you both get{' '}
              {info.rewardCredits} credits.
            </Text>

            <View style={styles.codeCard}>
              <Text style={styles.codeLabel}>YOUR INVITE CODE</Text>
              <Text style={styles.code} selectable>
                {info.code}
              </Text>
            </View>

            <GradientButton title="Share invite" icon="share-2" onPress={onShare} />

            <View style={styles.statRow}>
              <Text style={styles.statNum}>{info.referredCount}</Text>
              <Text style={styles.statLabel}>
                friend{info.referredCount === 1 ? '' : 's'} joined with your code
              </Text>
            </View>
          </View>
        ) : null}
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
      marginBottom: spacing.lg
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
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    error: { ...typography.body, color: c.danger, textAlign: 'center' },
    body: { gap: spacing.md },
    lead: { ...typography.title, color: c.text, fontSize: 26, lineHeight: 32 },
    sub: { ...typography.body, color: c.textMuted, lineHeight: 22 },
    codeCard: {
      backgroundColor: c.brandSoft,
      borderWidth: 1,
      borderColor: c.brandBorder,
      borderRadius: 18,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      marginTop: spacing.sm
    },
    codeLabel: {
      ...typography.caption,
      color: c.brandText,
      fontWeight: '800',
      letterSpacing: 1,
      fontSize: 11,
      marginBottom: spacing.xs
    },
    code: {
      ...typography.title,
      color: c.text,
      fontSize: 34,
      lineHeight: 40,
      fontWeight: '900',
      letterSpacing: 6
    },
    statRow: { alignItems: 'center', marginTop: spacing.md, gap: 2 },
    statNum: { ...typography.title, color: c.brandText, fontSize: 28, lineHeight: 32, fontWeight: '900' },
    statLabel: { ...typography.caption, color: c.textMuted }
  });
