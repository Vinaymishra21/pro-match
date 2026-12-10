import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { FieldLabel, useAuthText } from '../../components/auth/AuthKit';
import { OnboardingScaffold, OnbInput } from './OnboardingScaffold';
import { TOTAL_STEPS, useOnboarding, type OnboardingDraft } from './OnboardingContext';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';

// Turns a reverse-geocode result into a friendly "City, Region" label.
function placeLabel(place?: Location.LocationGeocodedAddress | null): string {
  if (!place) return '';
  const city = place.city || place.district || place.subregion || '';
  const region = place.region && place.region !== city ? place.region : place.country;
  if (city) return region ? `${city}, ${region}` : city;
  return place.region || place.country || '';
}

// Required step: we need EITHER a GPS fix (best — powers "X km away" and a
// nearby-first deck) OR at least a typed city before the user can continue.
export function LocationStepScreen({ navigation }: any) {
  const { draft, persist } = useOnboarding();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const authText = useAuthText();
  const [city, setCity] = useState(draft.location);
  const [coords, setCoords] = useState<[number, number] | undefined>(draft.coordinates);
  const [detecting, setDetecting] = useState(false);
  const [manual, setManual] = useState(false);
  const [hint, setHint] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const detected = !!coords && !!city.trim() && !manual;
  const valid = !!coords || city.trim().length >= 2;

  // Primary path: permission → GPS fix → reverse-geocode to a city label.
  // Every failure degrades gracefully into the manual city input.
  async function detect() {
    if (detecting) return;
    try {
      setDetecting(true);
      setHint('');
      setErr('');
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setManual(true);
        setHint(
          "No location access — that's okay. Type your city to continue. Precise distances need location access, which you can grant later in Settings."
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = pos.coords;
      setCoords([longitude, latitude]); // backend expects [lng, lat]
      let label = '';
      try {
        const places = await Location.reverseGeocodeAsync({ latitude, longitude });
        label = placeLabel(places[0]);
      } catch {
        // GPS fix is safe — only the city name lookup failed.
      }
      if (label) {
        setCity(label);
        setManual(false);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setManual(true);
        setHint("Got your location — we just couldn't name your city. Type it below.");
      }
    } catch {
      setManual(true);
      setHint("We couldn't get a GPS fix right now. Type your city to continue.");
    } finally {
      setDetecting(false);
    }
  }

  // "Not quite right?" — drop the GPS fix and let them type the city instead.
  function editManually() {
    setCoords(undefined);
    setManual(true);
    setHint('');
  }

  async function next() {
    if (!valid) return;
    try {
      setBusy(true);
      setErr('');
      const patch: Partial<OnboardingDraft> = {};
      if (city.trim()) patch.location = city.trim();
      if (coords) patch.coordinates = coords;
      await persist(patch);
      navigation.navigate('Gender');
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <OnboardingScaffold
      step={5}
      total={TOTAL_STEPS}
      title="Where are you based?"
      subtitle="Your matches start in your city — see how far away everyone is and meet people actually near you."
      onNext={next}
      nextDisabled={!valid}
      loading={busy}
      onBack={() => navigation.goBack()}
    >
      {detected ? (
        // Confirmation: we have a GPS fix and a friendly city label.
        <View style={styles.detectedCard}>
          <View style={styles.detectedIconWrap}>
            <Feather name="map-pin" size={18} color={colors.success} />
          </View>
          <View style={styles.detectedTextWrap}>
            <Text style={styles.detectedCity} numberOfLines={1}>{city}</Text>
            <Text style={styles.detectedSub}>Location set — you'll see people nearby first</Text>
          </View>
          <Feather name="check" size={20} color={colors.success} />
        </View>
      ) : (
        <Pressable
          onPress={detect}
          disabled={detecting}
          style={({ pressed }) => [styles.detectCard, pressed && !detecting ? styles.detectCardPressed : null]}
          accessibilityRole="button"
        >
          <View style={styles.detectIconWrap}>
            <Feather name="navigation" size={17} color={colors.text} />
          </View>
          <View style={styles.detectTextWrap}>
            <Text style={styles.detectTitle}>Use my location</Text>
            <Text style={styles.detectSub}>Fast, precise, and private — we never show your exact spot</Text>
          </View>
          {detecting ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Feather name="chevron-right" size={18} color={colors.textMuted} />
          )}
        </Pressable>
      )}

      {detected ? (
        <Pressable onPress={editManually} hitSlop={8} style={styles.altLink}>
          <Text style={styles.altLinkText}>Not quite right? Type your city</Text>
        </Pressable>
      ) : !manual ? (
        <Pressable onPress={() => setManual(true)} hitSlop={8} style={styles.altLink}>
          <Text style={styles.altLinkText}>Prefer to type your city?</Text>
        </Pressable>
      ) : null}

      {hint ? <Text style={styles.hint}>{hint}</Text> : null}

      {manual ? (
        <View style={styles.manualWrap}>
          <FieldLabel>Your city</FieldLabel>
          <OnbInput
            value={city}
            onChangeText={setCity}
            placeholder="e.g. New Delhi"
            autoCapitalize="words"
            autoFocus
            returnKeyType="done"
            onSubmitEditing={next}
          />
        </View>
      ) : null}

      {err ? <Text style={authText.error}>{err}</Text> : null}
    </OnboardingScaffold>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    detectCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: 22,
      padding: spacing.md
    },
    detectCardPressed: { backgroundColor: c.surface },
    detectIconWrap: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    detectTextWrap: { flex: 1 },
    detectTitle: { fontFamily: fonts.sansSemiBold, color: c.text, fontSize: 16 },
    detectSub: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 13, lineHeight: 19, marginTop: 2 },
    detectedCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.success,
      borderRadius: 22,
      padding: spacing.md
    },
    detectedIconWrap: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    detectedTextWrap: { flex: 1 },
    detectedCity: { fontFamily: fonts.display, color: c.text, fontSize: 18 },
    detectedSub: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 13, lineHeight: 19, marginTop: 2 },
    altLink: { alignSelf: 'center', marginTop: spacing.md, minHeight: 44, justifyContent: 'center' },
    altLinkText: { fontFamily: fonts.sansSemiBold, color: c.text, fontSize: 13.5, textDecorationLine: 'underline' },
    hint: { fontFamily: fonts.sans, color: c.textDim, fontSize: 13.5, lineHeight: 20, marginTop: spacing.sm },
    manualWrap: { marginTop: spacing.lg }
  });
