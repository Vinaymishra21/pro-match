import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { DarkBackground } from '../../components/DarkBackground';
import { ScreenHeader } from '../../components/ScreenHeader';
import { GradientButton } from '../../components/GradientButton';
import { useAuth } from '../../hooks/useAuth';
import { useTopInset } from '../../hooks/useTopInset';
import { getMyVouches, reviewVouch } from '../../services/apiService';
import { ThemedStatusBar, useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import type { RootStackParamList, VouchesResponse, VouchRecord } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Vouches'>;

// Friends write one line about you through a link; you choose what shows.
export function VouchesScreen({ navigation }: Props) {
  const { token, refreshUser } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const topPad = useTopInset();
  const [data, setData] = useState<VouchesResponse | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      setData(await getMyVouches(token));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function share() {
    if (!data) return;
    await Share.share({
      message: `I'm on Wovnn. Would you write one honest line about me for my profile? It takes a minute: ${data.link}`
    }).catch(() => {});
  }

  async function setStatus(v: VouchRecord, status: 'approved' | 'hidden') {
    try {
      setBusyId(v.id);
      await reviewVouch(v.id, status, token);
      await Promise.all([load(), refreshUser()]);
    } catch (e) {
      Alert.alert('Could not update', (e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  const shown = data?.vouches.filter((v) => v.status === 'approved').length ?? 0;

  return (
    <DarkBackground>
      <ThemedStatusBar />
      <ScrollView
        contentContainerStyle={{ paddingTop: topPad + spacing.md, paddingBottom: insets.bottom + spacing.xxl, paddingHorizontal: spacing.lg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.text} />}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Friends vouch" onBack={() => navigation.goBack()} />

        <Text style={styles.title}>
          Let the people who know you <Text style={styles.titleAccent}>say it best</Text>
        </Text>
        <Text style={styles.lead}>
          Share your link. A friend answers one question about you — no account needed. Nothing appears on your
          profile until you approve it.
        </Text>
        <GradientButton title="Share my link" icon="share-2" onPress={share} disabled={!data} style={{ marginTop: spacing.lg }} />

        {!data && !error ? <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.text} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {data ? (
          <>
            <Text style={styles.section}>
              ON YOUR PROFILE · {shown}/{data.maxShown}
            </Text>
            {data.vouches.length === 0 ? (
              <View style={styles.emptyCard}>
                <Feather name="users" size={18} color={colors.textMuted} />
                <Text style={styles.emptyText}>No vouches yet. Two or three from close friends make a profile feel real.</Text>
              </View>
            ) : (
              data.vouches.map((v) => (
                <View key={v.id} style={[styles.card, v.status === 'hidden' && { opacity: 0.55 }]}>
                  <Text style={styles.prompt}>{v.prompt}</Text>
                  <Text style={styles.answer}>“{v.answer}”</Text>
                  <Text style={styles.by}>
                    {v.friendName} · {v.relation}
                  </Text>
                  <View style={styles.actions}>
                    {busyId === v.id ? (
                      <ActivityIndicator color={colors.text} />
                    ) : v.status === 'approved' ? (
                      <>
                        <View style={styles.badge}>
                          <Feather name="check" size={12} color={colors.success} />
                          <Text style={[styles.badgeText, { color: colors.success }]}>Showing</Text>
                        </View>
                        <Pressable onPress={() => setStatus(v, 'hidden')} hitSlop={8}>
                          <Text style={styles.link}>Hide</Text>
                        </Pressable>
                      </>
                    ) : (
                      <>
                        <Pressable onPress={() => setStatus(v, 'hidden')} hitSlop={8} disabled={v.status === 'hidden'}>
                          <Text style={styles.link}>{v.status === 'hidden' ? 'Hidden' : 'Not this one'}</Text>
                        </Pressable>
                        <GradientButton title="Add to profile" size="md" onPress={() => setStatus(v, 'approved')} />
                      </>
                    )}
                  </View>
                </View>
              ))
            )}
          </>
        ) : null}
      </ScrollView>
    </DarkBackground>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    title: { fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4, color: c.text, marginTop: spacing.xl },
    titleAccent: { fontFamily: fonts.displayItalic, color: c.gold },
    lead: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 23, color: c.textMuted, marginTop: spacing.sm },
    error: { fontFamily: fonts.sansMedium, color: c.danger, marginTop: spacing.lg },
    section: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.4, color: c.gold, marginTop: spacing.xxl, marginBottom: spacing.sm },
    emptyCard: {
      flexDirection: 'row',
      gap: spacing.sm,
      alignItems: 'flex-start',
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.borderStrong,
      borderRadius: 18,
      padding: spacing.md
    },
    emptyText: { flex: 1, fontFamily: fonts.sans, fontSize: 14, lineHeight: 21, color: c.textMuted },
    card: { backgroundColor: c.card, borderRadius: 20, borderWidth: 1, borderColor: c.border, padding: spacing.lg, marginBottom: spacing.sm },
    prompt: { fontFamily: fonts.sansBold, fontSize: 12, letterSpacing: 0.3, color: c.textMuted },
    answer: { fontFamily: fonts.display, fontSize: 19, lineHeight: 27, color: c.text, marginTop: 6 },
    by: { fontFamily: fonts.sansMedium, fontSize: 13, color: c.textMuted, marginTop: spacing.sm },
    actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md, minHeight: 44 },
    badge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    badgeText: { fontFamily: fonts.sansBold, fontSize: 13 },
    link: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: c.textMuted, textDecorationLine: 'underline' }
  });
