import { memo, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { GradientButton, type FeatherName } from './GradientButton';
import { useTheme, useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';
import { useAuth } from '../hooks/useAuth';
import { getBillingCatalog } from '../services/apiService';

// Wovnn Pro card for the Profile tab — the calm, always-there entry point to
// Pro, styled as a members' club invitation. "Go Pro" opens the full Paywall.
// The "from ₹X/week" hook is computed from the LIVE billing catalog so it can
// never drift. With `proUntil` set it renders the member view: perks + expiry.
// Keep in step with backend/src/config/monetization.js.
const BENEFITS: { icon: FeatherName; text: string }[] = [
  { icon: 'eye', text: 'See everyone who likes you' },
  { icon: 'star', text: '5 Super Likes every week' },
  { icon: 'zap', text: '1 free Boost every week' },
  { icon: 'rotate-ccw', text: 'Unlimited rewinds' }
];

export const WovnnProCard = memo(function WovnnProCard({
  onGoPro,
  proUntil
}: {
  onGoPro: () => void;
  proUntil?: string | null;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { token } = useAuth();
  const [fromPerWeek, setFromPerWeek] = useState<number | null>(null);

  // Cheapest per-week rate across the plans = the honest "from" price.
  useEffect(() => {
    if (proUntil) return undefined; // members don't see pricing
    let cancelled = false;
    getBillingCatalog(token)
      .then((catalog) => {
        const plans = catalog?.proPlans || [];
        if (!plans.length) return;
        const min = Math.min(...plans.map((p) => (p.priceInr * 7) / p.periodDays));
        if (!cancelled) setFromPerWeek(Math.round(min));
      })
      .catch(() => {
        /* price just won't show until the catalog loads */
      });
    return () => {
      cancelled = true;
    };
  }, [token, proUntil]);

  const benefits = (
    <View style={styles.benefits}>
      {BENEFITS.map((b) => (
        <View key={b.text} style={styles.benefitRow}>
          <View style={styles.benefitIcon}>
            <Feather name={b.icon} size={14} color={colors.gold} />
          </View>
          <Text style={styles.benefitText}>{b.text}</Text>
          {proUntil ? <Feather name="check" size={16} color={colors.gold} /> : null}
        </View>
      ))}
    </View>
  );

  if (proUntil) {
    const until = new Date(proUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    return (
      <View style={styles.card}>
        <View style={styles.kickerRow}>
          <Feather name="award" size={13} color={colors.gold} />
          <Text style={styles.kicker}>WOVNN PRO · MEMBER</Text>
        </View>
        <Text style={styles.headline}>
          You're <Text style={styles.headlineAccent}>Pro.</Text>
        </Text>
        <Text style={styles.sub}>Active until {until}. Here's what you've unlocked:</Text>
        <View style={styles.rule} />
        {benefits}
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.kickerRow}>
        <Feather name="award" size={13} color={colors.gold} />
        <Text style={styles.kicker}>WOVNN PRO</Text>
      </View>
      <Text style={styles.headline}>
        Get seen. <Text style={styles.headlineAccent}>Get chosen.</Text>
      </Text>
      <Text style={styles.sub}>Everything you need to stand out in a sea of profiles.</Text>

      <View style={styles.rule} />
      {benefits}
      <View style={styles.rule} />

      <View style={styles.priceRow}>
        {fromPerWeek ? (
          <Text style={styles.price}>
            from ₹{fromPerWeek}
            <Text style={styles.priceUnit}> / week</Text>
          </Text>
        ) : (
          <Text style={styles.price}>Unlock everything</Text>
        )}
        <View style={styles.bestValue}>
          <Text style={styles.bestValueText}>Best value</Text>
        </View>
      </View>

      <GradientButton title="Go Pro" variant="champagne" size="md" onPress={onGoPro} />
      <Text style={styles.footer}>No auto-renewal · no hidden fees</Text>
    </View>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: c.champagneLine,
      padding: 22,
      marginBottom: spacing.md,
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.05,
      shadowRadius: 20,
      elevation: 2
    },
    kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: spacing.sm },
    kicker: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.6, color: c.gold },
    headline: { fontFamily: fonts.displayBold, color: c.text, fontSize: 27, lineHeight: 33, letterSpacing: -0.6 },
    headlineAccent: { fontFamily: fonts.displayItalic, color: c.gold },
    sub: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 14, lineHeight: 21, marginTop: 6 },
    rule: { height: 1, backgroundColor: c.champagneLine, marginVertical: 18 },
    benefits: { gap: 12 },
    benefitRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    benefitIcon: {
      width: 30,
      height: 30,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: c.champagneLine,
      alignItems: 'center',
      justifyContent: 'center'
    },
    benefitText: { fontFamily: fonts.sansMedium, color: c.textDim, fontSize: 14, flex: 1 },
    priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
    price: { fontFamily: fonts.display, color: c.text, fontSize: 22, letterSpacing: -0.3 },
    priceUnit: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 13 },
    bestValue: { borderWidth: 1, borderColor: c.champagneLine, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
    bestValueText: { fontFamily: fonts.sansSemiBold, color: c.gold, fontSize: 11, letterSpacing: 0.3 },
    footer: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 11.5, textAlign: 'center', marginTop: 10 }
  });
