import { useEffect, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarkBackground } from '../../components/DarkBackground';
import { GradientButton } from '../../components/GradientButton';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTopInset } from '../../hooks/useTopInset';
import { useAuth } from '../../hooks/useAuth';
import { getReferral } from '../../services/apiService';
import { ThemedStatusBar, useTheme, useThemedStyles, type ThemeMode } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import type { ReferralInfo, RootStackParamList } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Referral'>;

export function ReferralScreen({ navigation }: Props) {
  const { token } = useAuth();
  const { colors } = useTheme();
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
          { paddingTop: topPad + spacing.sm, paddingBottom: insets.bottom + spacing.lg }
        ]}
      >
        <ScreenHeader title="Invite friends" onBack={() => navigation.goBack()} />

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.text} />
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.error}>{error}</Text>
          </View>
        ) : info ? (
          <View style={styles.body}>
            <Text style={styles.kicker}>A GIFT FOR TWO</Text>
            <Text style={styles.lead}>
              Give {info.rewardCredits}, <Text style={styles.leadAccent}>get {info.rewardCredits}</Text>
            </Text>
            <Text style={styles.sub}>
              Share your code. When a friend joins and completes their profile, you both get{' '}
              {info.rewardCredits} credits.
            </Text>

            <View style={styles.codeCard}>
              <Feather name="gift" size={18} color={colors.gold} />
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
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    error: { fontFamily: fonts.sansMedium, fontSize: 15, color: c.danger, textAlign: 'center' },
    body: { gap: spacing.md, marginTop: spacing.xl },
    kicker: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.5, color: c.gold, marginBottom: -spacing.xs },
    lead: { fontFamily: fonts.displayBold, fontSize: 34, lineHeight: 40, letterSpacing: -0.6, color: c.text },
    leadAccent: { fontFamily: fonts.displayItalic, color: c.gold },
    sub: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 23, color: c.textMuted },
    codeCard: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.champagneLine,
      borderRadius: 24,
      paddingVertical: spacing.xl,
      alignItems: 'center',
      gap: spacing.xs,
      marginVertical: spacing.sm
    },
    codeLabel: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.6, color: c.textMuted },
    code: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, letterSpacing: 6, color: c.text },
    statRow: { alignItems: 'center', marginTop: spacing.lg, gap: 2 },
    statNum: { fontFamily: fonts.displayBold, fontSize: 30, lineHeight: 36, color: c.text },
    statLabel: { fontFamily: fonts.sans, fontSize: 13.5, color: c.textMuted }
  });
