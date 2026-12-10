import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { GradientButton, type FeatherName } from '../../components/GradientButton';
import { DarkBackground } from '../../components/DarkBackground';
import { useTopInset } from '../../hooks/useTopInset';
import { WovnnLoader } from '../../components/WovnnLoader';
import { useAuth } from '../../hooks/useAuth';
import { devGrant, getBillingCatalog, validatePromo, type PromoValidation } from '../../services/apiService';
import { ThemedStatusBar, useTheme, useThemedStyles, type ThemeMode } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import type { BillingCatalog, CreditPack, ProPlan, RootStackParamList } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Paywall'>;

type Perk = { icon: FeatherName; title: string; sub: string };

// Every perk maps to a real Pro entitlement (backend/src/config/monetization.js).
// Super Like / Boost counts come from the live catalog so the copy can never
// drift from what the server actually grants.
function buildProPerks(catalog: BillingCatalog): Perk[] {
  const perks: Perk[] = [
    { icon: 'eye', title: 'See everyone who likes you', sub: 'instantly unblurred' },
    {
      icon: 'star',
      title:
        catalog.superLike && catalog.superLike.proWeekly > 0
          ? `${catalog.superLike.proWeekly} Super Likes every week`
          : 'More Super Likes every week',
      sub: 'get noticed first'
    }
  ];
  if (catalog.boost && catalog.boost.proWeekly > 0) {
    perks.push({
      icon: 'zap',
      title: 'A free weekly Boost',
      sub: `${catalog.boost.durationMinutes} min at the front of the deck`
    });
  }
  // Cross-profession matching is free for everyone during cold start
  // (CROSS_PROFESSION_FREE), so it is not sold as a Pro perk. Add it back here
  // if that switch is turned off.
  perks.push(
    { icon: 'rotate-ccw', title: 'Unlimited rewinds', sub: 'never miss a match again' }
  );
  return perks;
}

// Price of a plan expressed per week, for like-for-like comparison.
const perWeekOf = (p: ProPlan) => (p.priceInr * 7) / p.periodDays;

export function PaywallScreen({ navigation, route }: Props) {
  const focus = route.params?.focus ?? 'pro';
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const topPad = useTopInset();
  const { token, refreshUser } = useAuth();
  const [catalog, setCatalog] = useState<BillingCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<PromoValidation | null>(null);
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoMsg, setPromoMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await getBillingCatalog(token);
      setCatalog(res);
      // Default-select the "popular" plan (monthly), else the first.
      const def = res.proPlans.find((p) => p.popular) || res.proPlans[0];
      if (def) setSelectedPlan(def.id);
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function purchase(type: 'pro' | 'credits', opts?: { packId?: string; planId?: string; promoCode?: string }) {
    if (!catalog) return;
    const key = opts?.packId || opts?.planId || type;
    try {
      setBusy(key);
      if (catalog.devMode) {
        // Stub billing: grant immediately so the whole flow is testable.
        await devGrant({ type, packId: opts?.packId, planId: opts?.planId, promoCode: opts?.promoCode }, token);
      } else {
        // Real payments will run through Apple IAP / Google Play Billing.
        Alert.alert('Payments coming soon', 'Real payments will be enabled shortly.');
        return;
      }
      await refreshUser();
      Alert.alert(
        type === 'pro' ? 'Welcome to Pro' : 'Credits added',
        type === 'pro' ? 'You now have full access.' : 'Your credits are ready to spend.',
        [{ text: 'Done', onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      Alert.alert('Purchase failed', (err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const activePlan = catalog?.proPlans.find((p) => p.id === selectedPlan) || null;

  // Validate the code once (confirms it's real + gives kind/value); the discount
  // is then computed locally per selected plan, so switching plans stays live.
  async function applyPromo() {
    const code = promoInput.trim();
    if (!code || !activePlan) return;
    setPromoBusy(true);
    setPromoMsg('');
    try {
      const res = await validatePromo({ code, type: 'pro', planId: activePlan.id }, token);
      if (res.valid) {
        setPromo(res);
        setPromoMsg('');
      } else {
        setPromo(null);
        setPromoMsg(res.message || 'Invalid code');
      }
    } catch (e) {
      setPromo(null);
      setPromoMsg((e as Error).message);
    } finally {
      setPromoBusy(false);
    }
  }

  // Discount for the currently-selected plan (recomputed from the validated code).
  const discountInr =
    promo && activePlan
      ? promo.kind === 'percent'
        ? Math.round((activePlan.priceInr * (promo.value || 0)) / 100)
        : Math.min(promo.value || 0, activePlan.priceInr)
      : 0;
  const finalPrice = activePlan ? activePlan.priceInr - discountInr : 0;

  // The most expensive per-week rate in the catalog (normally the shortest
  // plan) — the baseline every "Save X%" is measured against.
  const baselinePerWeek =
    catalog && catalog.proPlans.length > 0 ? Math.max(...catalog.proPlans.map(perWeekOf)) : 0;

  const ctaTitle = activePlan
    ? discountInr > 0
      ? `Go Pro · ₹${finalPrice} (was ₹${activePlan.priceInr})`
      : `Go Pro · ₹${activePlan.priceInr} ${activePlan.label.toLowerCase()}`
    : 'Go Pro';

  return (
    <DarkBackground orbColor={colors.champagneLine}>
      <ThemedStatusBar />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPad + spacing.sm }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={8}
          style={({ pressed }) => [styles.close, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Feather name="x" size={19} color={colors.text} />
        </Pressable>

        {/* Hero — champagne crest + serif title */}
        <View style={styles.hero}>
          <View style={styles.crest}>
            <Feather name="award" size={24} color={colors.gold} />
          </View>
          <Text style={styles.kicker}>MEMBERSHIP</Text>
          <Text style={styles.heroTitle}>
            Wovnn <Text style={styles.heroAccent}>Pro</Text>
          </Text>
          <Text style={styles.heroSub}>
            See who likes you, stand out with Super Likes, and rise to the front of the deck.
          </Text>
        </View>

        {loading || !catalog ? (
          <View style={styles.center}>
            <WovnnLoader message="Loading plans" />
          </View>
        ) : (
          <>
            {/* PLAN SELECTOR — savings derived from the catalog (per-week vs the
                priciest per-week plan). */}
            <View style={styles.planRow}>
              {catalog.proPlans.map((plan) => {
                const active = plan.id === selectedPlan;
                const perWeek = perWeekOf(plan);
                const savings = baselinePerWeek > 0 ? Math.round((1 - perWeek / baselinePerWeek) * 100) : 0;
                return (
                  <Pressable
                    key={plan.id}
                    onPress={() => setSelectedPlan(plan.id)}
                    style={[styles.planCard, active ? styles.planCardActive : null]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${plan.label}, ₹${plan.priceInr}`}
                  >
                    <View style={styles.planTop}>
                      <Text style={styles.planLabel}>{plan.label.toUpperCase()}</Text>
                      <View style={[styles.radio, active && styles.radioActive]}>
                        {active ? <Feather name="check" size={12} color="#1A1420" /> : null}
                      </View>
                    </View>
                    <Text style={styles.planPrice}>₹{plan.priceInr}</Text>
                    <Text style={styles.planPer}>≈ ₹{Math.round(perWeek)}/week</Text>
                    <View style={styles.tagRow}>
                      {plan.popular ? <Text style={styles.popularText}>MOST POPULAR</Text> : null}
                      {savings >= 5 ? <Text style={styles.saveText}>SAVE {savings}%</Text> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {/* PERKS */}
            <View style={styles.perkCard}>
              <Text style={styles.perkEyebrow}>EVERYTHING IN PRO</Text>
              <View style={styles.perks}>
                {buildProPerks(catalog).map((p) => (
                  <View key={p.title} style={styles.perkRow}>
                    <View style={styles.perkIconChip}>
                      <Feather name={p.icon} size={15} color={colors.gold} />
                    </View>
                    <View style={styles.perkTextWrap}>
                      <Text style={styles.perkTitle}>{p.title}</Text>
                      <Text style={styles.perkSub}>{p.sub}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* Promo code */}
            <View style={styles.promoRow}>
              <View style={styles.promoField}>
                <Feather name="tag" size={15} color={colors.textMuted} />
                <TextInput
                  value={promoInput}
                  onChangeText={(t) => {
                    setPromoInput(t.toUpperCase());
                    setPromo(null);
                    setPromoMsg('');
                  }}
                  placeholder="Promo code"
                  placeholderTextColor={colors.textFaint}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  style={styles.promoInput}
                />
              </View>
              <Pressable
                onPress={applyPromo}
                disabled={promoBusy || !promoInput.trim()}
                style={({ pressed }) => [styles.promoApply, (promoBusy || !promoInput.trim()) && { opacity: 0.5 }, pressed && { opacity: 0.6 }]}
                accessibilityRole="button"
              >
                {promoBusy ? (
                  <ActivityIndicator color={colors.text} size="small" />
                ) : promo ? (
                  <Feather name="check" size={16} color={colors.success} />
                ) : (
                  <Text style={styles.promoApplyText}>Apply</Text>
                )}
              </Pressable>
            </View>
            {promo ? (
              <Text style={styles.promoOk}>
                {promo.code} applied — ₹{discountInr} off
              </Text>
            ) : promoMsg ? (
              <Text style={styles.promoErr}>{promoMsg}</Text>
            ) : null}

            {/* CTA */}
            <GradientButton
              title={ctaTitle}
              variant="champagne"
              onPress={() => {
                if (activePlan) purchase('pro', { planId: activePlan.id, promoCode: promo?.code });
              }}
              disabled={busy !== null || !activePlan}
              loading={busy === selectedPlan}
              style={{ marginTop: spacing.sm }}
            />
            {/* Pro is a fixed period (grantPro stacks days) — nothing recurring. */}
            <Text style={styles.ctaNote}>One-time payment · no auto-renewal</Text>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* CREDITS */}
            <View style={[styles.creditsHeader, focus === 'credits' ? styles.creditsFocused : null]}>
              <Text style={styles.kickerLeft}>CREDITS</Text>
              <Text style={styles.sectionTitle}>Pay as you go</Text>
              <Text style={styles.sectionSub}>
                No subscription — credits work anytime. Reveal a like for {catalog.revealCost ?? 20}
                {catalog.superLike ? `, a Super Like for ${catalog.superLike.costCredits}` : ''}
                {catalog.boost ? `, a Boost for ${catalog.boost.costCredits}` : ''} credits. 1 credit = ₹
                {catalog.creditValueInr}.
              </Text>
            </View>

            <View style={styles.packs}>
              {catalog.creditPacks.map((pack: CreditPack, i: number) => {
                const bonus = pack.credits - pack.priceInr / Math.max(catalog.creditValueInr, 1);
                return (
                  <Pressable
                    key={pack.id}
                    style={({ pressed }) => [styles.packRow, i > 0 && styles.packRule, pressed && { backgroundColor: colors.surface }]}
                    onPress={() => purchase('credits', { packId: pack.id })}
                    disabled={busy !== null}
                    accessibilityRole="button"
                    accessibilityLabel={`${pack.credits} credits for ₹${pack.priceInr}`}
                  >
                    <View style={styles.coin}>
                      <Feather name="disc" size={15} color={colors.gold} />
                    </View>
                    <View style={styles.packLeft}>
                      <Text style={styles.packCredits}>{pack.credits} credits</Text>
                      {bonus >= 1 ? <Text style={styles.packBonus}>+{Math.round(bonus)} bonus</Text> : null}
                    </View>
                    <View style={styles.packPriceWrap}>
                      {busy === pack.id ? (
                        <ActivityIndicator color={colors.text} />
                      ) : (
                        <Text style={styles.packPrice}>₹{pack.priceInr}</Text>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {catalog.devMode ? (
              <Text style={styles.devNote}>Dev mode — purchases are simulated (no real charge).</Text>
            ) : null}

            <Text style={styles.legal}>
              Same-profession matching is always free and unlimited. Pro & credits unlock cross-profession
              discovery and reveals.
            </Text>
          </>
        )}
      </ScrollView>
    </DarkBackground>
  );
}

const makeStyles = (c: ThemeColors, mode: ThemeMode) =>
  StyleSheet.create({
    scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
    close: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center'
    },

    // Hero
    hero: { alignItems: 'center', marginTop: spacing.sm, marginBottom: spacing.xl },
    crest: {
      width: 60,
      height: 60,
      borderRadius: 30,
      borderWidth: 1,
      borderColor: c.champagneLine,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.md
    },
    kicker: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.6, color: c.gold },
    kickerLeft: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.6, color: c.gold, marginBottom: 2 },
    heroTitle: { fontFamily: fonts.displayBold, fontSize: 38, lineHeight: 44, letterSpacing: -0.8, color: c.text, marginTop: 4 },
    heroAccent: { fontFamily: fonts.displayItalic, color: c.gold },
    heroSub: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: c.textMuted, textAlign: 'center', maxWidth: 310, marginTop: spacing.xs },
    center: { paddingVertical: spacing.xxl, alignItems: 'center' },

    // Plans
    planRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
    planCard: {
      flex: 1,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 22,
      padding: spacing.md
    },
    planCardActive: {
      borderColor: c.gold,
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: mode === 'dark' ? 0.2 : 0.06,
      shadowRadius: 20,
      elevation: 3
    },
    planTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
    planLabel: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.3, color: c.textMuted },
    radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: c.borderStrong, alignItems: 'center', justifyContent: 'center' },
    radioActive: { backgroundColor: c.goldGradient[1], borderColor: c.goldGradient[1] },
    planPrice: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, letterSpacing: -0.6, color: c.text },
    planPer: { fontFamily: fonts.sans, fontSize: 12.5, color: c.textMuted, marginTop: 2 },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 2, marginTop: spacing.sm, minHeight: 14 },
    popularText: { fontFamily: fonts.sansBold, fontSize: 9.5, letterSpacing: 1.1, color: c.gold },
    saveText: { fontFamily: fonts.sansBold, fontSize: 9.5, letterSpacing: 1.1, color: c.success },

    // Perks
    perkCard: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.champagneLine,
      borderRadius: 22,
      padding: spacing.lg,
      marginBottom: spacing.md
    },
    perkEyebrow: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.5, color: c.gold, marginBottom: spacing.md },
    perks: { gap: 14 },
    perkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    perkIconChip: {
      width: 34,
      height: 34,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: c.champagneLine,
      alignItems: 'center',
      justifyContent: 'center'
    },
    perkTextWrap: { flex: 1 },
    perkTitle: { fontFamily: fonts.sansSemiBold, fontSize: 14.5, color: c.text },
    perkSub: { fontFamily: fonts.sans, fontSize: 12.5, color: c.textMuted, marginTop: 1 },

    // Promo + CTA
    promoRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.xs },
    promoField: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 999,
      paddingHorizontal: spacing.md,
      minHeight: 48
    },
    promoInput: { flex: 1, color: c.text, fontSize: 14, fontFamily: fonts.sansSemiBold, letterSpacing: 1.2, paddingVertical: 10 },
    promoApply: {
      paddingHorizontal: spacing.lg,
      minWidth: 84,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.borderStrong
    },
    promoApplyText: { fontFamily: fonts.sansBold, color: c.text, fontSize: 13.5 },
    promoOk: { fontFamily: fonts.sansSemiBold, color: c.success, fontSize: 12.5, marginBottom: spacing.xs, marginLeft: spacing.md },
    promoErr: { fontFamily: fonts.sansMedium, color: c.danger, fontSize: 12.5, marginBottom: spacing.xs, marginLeft: spacing.md },
    ctaNote: { fontFamily: fonts.sans, fontSize: 12, color: c.textMuted, textAlign: 'center', marginTop: 10 },

    divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.xl },
    dividerLine: { flex: 1, height: 1, backgroundColor: c.border },
    dividerText: { fontFamily: fonts.displayItalic, fontSize: 15, color: c.textMuted },

    // Credits
    creditsHeader: { marginBottom: spacing.md },
    creditsFocused: { borderLeftWidth: 2, borderLeftColor: c.gold, paddingLeft: spacing.sm },
    sectionTitle: { fontFamily: fonts.displayBold, fontSize: 24, letterSpacing: -0.4, color: c.text },
    sectionSub: { fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 20, color: c.textMuted, marginTop: 6 },
    packs: { backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: 22, overflow: 'hidden' },
    packRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, minHeight: 62 },
    packRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.borderStrong },
    coin: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: c.champagneLine, alignItems: 'center', justifyContent: 'center' },
    packLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    packCredits: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: c.text },
    packBonus: { fontFamily: fonts.sansSemiBold, fontSize: 11.5, color: c.gold },
    packPriceWrap: { minWidth: 54, alignItems: 'flex-end' },
    packPrice: { fontFamily: fonts.display, fontSize: 18, color: c.text },

    devNote: { fontFamily: fonts.sansMedium, fontSize: 11.5, color: c.gold, textAlign: 'center', marginTop: spacing.md },
    legal: { fontFamily: fonts.sans, fontSize: 11.5, lineHeight: 17, color: c.textMuted, textAlign: 'center', marginTop: spacing.lg }
  });
