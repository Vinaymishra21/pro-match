import { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthField, AuthShell, BackButton, Eyebrow, FieldLabel, noWebOutline, useAuthText } from '../../components/auth/AuthKit';
import { GradientButton } from '../../components/GradientButton';
import { COUNTRY_CODES, type CountryCodeOption } from '../../constants/countryCodes';
import { useAuth } from '../../hooks/useAuth';
import { ThemedStatusBar, useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import type { AuthStackParamList } from '../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'PhoneEntry'>;

export function PhoneEntryScreen({ navigation }: Props) {
  const { requestOtp } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const authText = useAuthText();
  const [countryCode, setCountryCode] = useState<CountryCodeOption>({ code: '+91', country: 'India' });
  const [phoneNumber, setPhoneNumber] = useState('');
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState('');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  const sanitized = useMemo(() => phoneNumber.replace(/\D/g, ''), [phoneNumber]);
  const canContinue = sanitized.length >= 8 && !isSending;

  async function handleContinue() {
    if (!canContinue) return;
    const fullPhone = `${countryCode.code}${sanitized}`;
    try {
      setIsSending(true);
      setError('');
      const res = await requestOtp(fullPhone);
      navigation.navigate('OtpVerification', { countryCode: countryCode.code, phoneNumber: sanitized });
      if (res.devCode) console.log(`[DEV] OTP for ${fullPhone}: ${res.devCode}`);
    } catch (sendError) {
      setError((sendError as Error).message);
    } finally {
      setIsSending(false);
    }
  }

  const filteredCountries = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return COUNTRY_CODES;
    return COUNTRY_CODES.filter(
      (item) => item.country.toLowerCase().includes(term) || item.code.toLowerCase().includes(term)
    );
  }, [query]);

  return (
    <AuthShell>
      <ThemedStatusBar />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 16 : 24}
        style={styles.kb}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View>
            <BackButton onPress={() => navigation.goBack()} />

            <View style={styles.head}>
              <Eyebrow>Verify it’s you</Eyebrow>
              <Text style={authText.title}>What’s your number?</Text>
              <Text style={authText.desc}>We use your number to keep Wovnn real. It stays private and never appears on your profile.</Text>
            </View>

            <FieldLabel>Mobile number</FieldLabel>
            {/* One hairline field: country code on the left, number on the right. */}
            <View style={[styles.field, focused && styles.fieldFocused]}>
              <Pressable
                style={styles.countryBtn}
                onPress={() => setIsPickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={`Country code ${countryCode.code}, ${countryCode.country}. Change`}
              >
                <Text style={styles.countryCode}>{countryCode.code}</Text>
                <Feather name="chevron-down" size={16} color={colors.textMuted} />
              </Pressable>
              <View style={styles.fieldDivider} />
              <TextInput
                value={phoneNumber}
                onChangeText={(next) => setPhoneNumber(next.replace(/\D/g, ''))}
                keyboardType="phone-pad"
                placeholder="00000 00000"
                placeholderTextColor={colors.textFaint}
                selectionColor={colors.primary}
                style={styles.phoneInput}
                returnKeyType="done"
                onSubmitEditing={handleContinue}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                accessibilityLabel="Mobile number"
              />
            </View>
            <Text style={styles.countryName}>{countryCode.country}</Text>

            {error ? <Text style={authText.error}>{error}</Text> : null}
          </View>

          <View style={styles.footer}>
            <View style={styles.noteRow}>
              <Feather name="lock" size={14} color={colors.textMuted} style={styles.noteIcon} />
              <Text style={styles.noteText}>We never share this with anyone, and it won’t be on your profile.</Text>
            </View>
            <GradientButton title="Send code" onPress={handleContinue} disabled={!canContinue} loading={isSending} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Country picker */}
      <Modal visible={isPickerOpen} animationType="slide" transparent onRequestClose={() => setIsPickerOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select country</Text>
              <Pressable
                onPress={() => setIsPickerOpen(false)}
                hitSlop={12}
                style={styles.modalClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Feather name="x" size={18} color={colors.text} />
              </Pressable>
            </View>
            <View style={styles.searchWrap}>
              <Feather name="search" size={16} color={colors.textMuted} style={styles.searchIcon} />
              <AuthField
                value={query}
                onChangeText={setQuery}
                placeholder="Search country or code"
                style={styles.searchInput}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <FlatList
              data={filteredCountries}
              keyExtractor={(item) => `${item.country}-${item.code}`}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const active = item.code === countryCode.code && item.country === countryCode.country;
                return (
                  <Pressable
                    style={({ pressed }) => [styles.optRow, pressed && styles.optRowPressed]}
                    onPress={() => {
                      setCountryCode(item);
                      setIsPickerOpen(false);
                      setQuery('');
                    }}
                  >
                    <Text style={[styles.optCountry, active && styles.optCountryActive]}>{item.country}</Text>
                    <Text style={styles.optCode}>{item.code}</Text>
                    <View style={styles.optCheck}>
                      {active ? <Feather name="check" size={17} color={colors.text} /> : null}
                    </View>
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </AuthShell>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    kb: { flex: 1 },
    scroll: { flexGrow: 1, justifyContent: 'space-between', paddingBottom: spacing.sm },
    head: { marginTop: spacing.xl, marginBottom: spacing.xl },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 64,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.borderStrong,
      backgroundColor: c.card
    },
    fieldFocused: { borderColor: c.ink },
    countryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: '100%',
      paddingLeft: spacing.md,
      paddingRight: spacing.sm
    },
    countryCode: { fontFamily: fonts.sansSemiBold, fontSize: 18, color: c.text },
    fieldDivider: { width: 1, height: 28, backgroundColor: c.border },
    phoneInput: {
      flex: 1,
      height: '100%',
      paddingHorizontal: spacing.md,
      fontFamily: fonts.sansMedium,
      fontSize: 20,
      letterSpacing: 1,
      color: c.text,
      ...noWebOutline
    },
    countryName: { fontFamily: fonts.sans, fontSize: 12.5, color: c.textMuted, marginTop: spacing.xs, marginLeft: 4 },
    footer: { paddingTop: spacing.xl, gap: spacing.md },
    noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs, paddingHorizontal: 4 },
    noteIcon: { marginTop: 3 },
    noteText: { flex: 1, fontFamily: fonts.sans, fontSize: 13, lineHeight: 20, color: c.textMuted },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(13,10,16,0.5)', justifyContent: 'flex-end' },
    modalSheet: {
      height: '78%',
      backgroundColor: c.bg,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm
    },
    modalHandle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: c.borderStrong, marginBottom: spacing.md },
    modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
    modalTitle: { fontFamily: fonts.displayBold, fontSize: 24, letterSpacing: -0.4, color: c.text },
    modalClose: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center'
    },
    searchWrap: { justifyContent: 'center', marginBottom: spacing.sm },
    searchIcon: { position: 'absolute', left: spacing.md, zIndex: 1 },
    searchInput: { paddingLeft: 42, paddingVertical: 13, fontSize: 15 },
    optRow: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 52,
      paddingHorizontal: 4,
      borderBottomWidth: 1,
      borderBottomColor: c.border
    },
    optRowPressed: { backgroundColor: c.surface },
    optCountry: { flex: 1, fontFamily: fonts.sansMedium, fontSize: 15.5, color: c.text },
    optCountryActive: { fontFamily: fonts.sansBold },
    optCode: { fontFamily: fonts.sans, fontSize: 14, color: c.textMuted, marginRight: spacing.sm },
    optCheck: { width: 20, alignItems: 'center' }
  });
