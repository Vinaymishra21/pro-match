// @ts-nocheck
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Easing, LayoutAnimation, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, UIManager, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { DarkBackground } from '../../components/DarkBackground';
import { useTopInset } from '../../hooks/useTopInset';
import { Dropdown } from '../../components/Dropdown';
import { AnimatedProfileSection } from '../../features/profile/components/AnimatedProfileSection';
import { ChipSelector } from '../../features/profile/components/ChipSelector';
import { ProfileSection } from '../../features/profile/components/ProfileSection';
import { ProfileHeaderCard } from '../../features/profile/components/ProfileHeaderCard';
import { WovnnProCard } from '../../components/WovnnProCard';
import { EmailVerifyBanner } from '../../components/EmailVerifyBanner';
import { ProfilePhotoGallery } from '../../features/profile/components/ProfilePhotoGallery';
import { ProfilePreview } from '../../features/profile/components/ProfilePreview';
import { ProfessionLoveMeter } from '../../features/profile/components/ProfessionLoveMeter';
import { PromptField } from '../../features/profile/components/PromptField';
import { VerificationCard } from '../../features/profile/components/VerificationCard';
import { CustomPrompts } from '../../features/profile/components/CustomPrompts';
import {
  drinkingOptions,
  genderOptions,
  heightOptions,
  interestSuggestions,
  languageOptions,
  lookingForOptions,
  petOptions,
  religionOptions,
  smokingOptions,
  workoutOptions
} from '../../features/profile/constants/profileOptions';
import { getProfileCompletion } from '../../features/profile/profileCompletion';
import { buildProfileForm, parseInterestInput } from '../../features/profile/profileForm';
import { useAuth } from '../../hooks/useAuth';
import { isProUser } from '../../utils/entitlements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { updateProfession, updateProfile } from '../../services/apiService';
import { ProfessionPicker } from '../../components/ProfessionPicker';
import { useTheme, useThemedStyles, type ThemeMode } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { professionTheme } from '../../theme/professionTheme';
import { spacing } from '../../theme/spacing';
import { fonts, typography } from '../../theme/typography';

function ThemedInput({ value, onChangeText, placeholder, style, ...rest }) {
  const { colors } = useTheme();
  const inputStyles = useThemedStyles(makeInputStyles);
  return (
    <View style={[inputStyles.wrap, style?.minHeight ? { minHeight: style.minHeight } : null]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={[inputStyles.input, style]}
        {...rest}
      />
    </View>
  );
}

const makeInputStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: { marginBottom: spacing.sm },
    input: {
      backgroundColor: c.inputBg,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: spacing.md,
      paddingVertical: 14,
      color: c.text,
      fontSize: 14,
      fontWeight: '600'
    }
  });

// Compact stepper-based age range picker. value = [] (no preference) or [min,max].
function AgeRangePicker({ value, onChange }) {
  const ageStyles = useThemedStyles(makeAgeStyles);
  const hasRange = Array.isArray(value) && value.length === 2;
  const min = hasRange ? value[0] : 22;
  const max = hasRange ? value[1] : 35;

  function adjust(which, delta) {
    let nextMin = min;
    let nextMax = max;
    if (which === 'min') nextMin = Math.max(18, Math.min(nextMax, min + delta));
    else nextMax = Math.min(80, Math.max(nextMin, max + delta));
    onChange([nextMin, nextMax]);
  }

  if (!hasRange) {
    return (
      <Pressable style={ageStyles.enable} onPress={() => onChange([22, 35])}>
        <Text style={ageStyles.enableText}>+ Set an age preference</Text>
      </Pressable>
    );
  }

  return (
    <View style={ageStyles.wrap}>
      <View style={ageStyles.col}>
        <Text style={ageStyles.colLabel}>Min</Text>
        <View style={ageStyles.stepper}>
          <Pressable style={ageStyles.btn} onPress={() => adjust('min', -1)}><Text style={ageStyles.btnText}>−</Text></Pressable>
          <Text style={ageStyles.value}>{min}</Text>
          <Pressable style={ageStyles.btn} onPress={() => adjust('min', 1)}><Text style={ageStyles.btnText}>+</Text></Pressable>
        </View>
      </View>
      <View style={ageStyles.col}>
        <Text style={ageStyles.colLabel}>Max</Text>
        <View style={ageStyles.stepper}>
          <Pressable style={ageStyles.btn} onPress={() => adjust('max', -1)}><Text style={ageStyles.btnText}>−</Text></Pressable>
          <Text style={ageStyles.value}>{max}</Text>
          <Pressable style={ageStyles.btn} onPress={() => adjust('max', 1)}><Text style={ageStyles.btnText}>+</Text></Pressable>
        </View>
      </View>
      <Pressable onPress={() => onChange([])} hitSlop={8} style={ageStyles.clear}>
        <Text style={ageStyles.clearText}>Clear</Text>
      </Pressable>
    </View>
  );
}

const makeAgeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    enable: {
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: c.primary,
      borderRadius: 12,
      paddingVertical: spacing.sm,
      alignItems: 'center',
      backgroundColor: 'rgba(232,65,90,0.12)'
    },
    enableText: { color: c.secondary, fontWeight: '700', fontSize: 13 },
    wrap: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
    col: { alignItems: 'center' },
    colLabel: { ...typography.caption, color: c.textMuted, fontSize: 11, marginBottom: 4 },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    btn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: c.inputBg,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center'
    },
    btnText: { fontSize: 18, fontWeight: '800', color: c.text },
    value: { fontSize: 16, fontWeight: '800', color: c.text, minWidth: 26, textAlign: 'center' },
    clear: { paddingBottom: 6, marginLeft: 'auto' },
    clearText: { color: c.textMuted, fontWeight: '700', fontSize: 12 }
  });

export function ProfileScreen() {
  const navigation = useNavigation<any>();
  // `mode` is aliased: this screen already uses `mode` for its edit/preview state.
  const { colors, mode: themeMode, setScheme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const topPad = useTopInset();
  const { user, token, updateLocalUser } = useAuth();
  const [form, setForm] = useState(buildProfileForm(user));
  const [interestInput, setInterestInput] = useState((form.interests || []).join(', '));
  const [mode, setMode] = useState('edit');
  const [isSaving, setIsSaving] = useState(false);
  const completion = useMemo(
    () => getProfileCompletion({ ...form, interests: parseInterestInput(interestInput) }),
    [form, interestInput]
  );

  useEffect(() => {
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  // Sun/moon toggle micro-animation: a quick half-turn + opacity dip while the
  // theme itself re-renders instantly underneath.
  const themeSpin = useRef(new Animated.Value(0)).current;
  const themeIconAnimStyle = useMemo(
    () => ({
      opacity: themeSpin.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.3, 1] }),
      transform: [
        { rotate: themeSpin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }
      ]
    }),
    [themeSpin]
  );

  function handleThemeToggle() {
    // Explicit flip to the opposite of the currently-resolved mode. This
    // intentionally replaces a 'system' preference with an explicit choice.
    setScheme(themeMode === 'dark' ? 'light' : 'dark');
    themeSpin.setValue(0);
    Animated.timing(themeSpin, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true
    }).start();
  }

  useEffect(() => {
    const next = buildProfileForm(user);
    setForm(next);
    setInterestInput((next.interests || []).join(', '));
  }, [user]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function changeMode(nextMode) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMode(nextMode);
  }

  async function handleSave() {
    try {
      const parsedAge = form.age ? Number(form.age) : null;
      if (form.age && (!Number.isInteger(parsedAge) || parsedAge < 18 || parsedAge > 80)) {
        Alert.alert('Invalid age', 'Please enter a valid age between 18 and 80.');
        return;
      }

      // Require at least 2 photos (mirrors the gallery's minimum).
      const photoCount = (form.photos || []).filter(Boolean).length;
      if (photoCount < 2) {
        Alert.alert(
          'Add at least 2 photos',
          `Profiles need a minimum of 2 photos. You have ${photoCount}. Add ${2 - photoCount} more to save.`
        );
        return;
      }

      setIsSaving(true);
      const payload = {
        name: form.name,
        age: parsedAge,
        bio: form.bio,
        location: form.location,
        gender: form.gender,
        genderPreference: form.genderPreference,
        agePreference: form.agePreference,
        lookingFor: form.lookingFor,
        height: form.height,
        languages: form.languages,
        religion: form.religion,
        education: form.education,
        company: form.company,
        jobTitle: form.jobTitle,
        headline: form.headline,
        photos: form.photos,
        interests: parseInterestInput(interestInput),
        customPrompts: form.customPrompts,
        drinking: form.drinking,
        smoking: form.smoking,
        workout: form.workout,
        pets: form.pets,
        professionWhy: form.professionWhy,
        professionLoveLevel: form.professionLoveLevel,
        firstDateIdea: form.firstDateIdea,
        weekendVibe: form.weekendVibe
      };

      if (!token) {
        await updateLocalUser({
          ...(user || {}),
          ...payload,
          profession: user?.profession || 'Not set'
        });
        Alert.alert('Saved', 'Profile updated locally for testing.');
        return;
      }

      const response = await updateProfile(payload, token);
      await updateLocalUser(response.user);
      setForm(buildProfileForm(response.user));
      setInterestInput((response.user?.interests || []).join(', '));
      Alert.alert('Saved', 'Profile updated successfully.');
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setIsSaving(false);
    }
  }

  // Change profession (world) + specific title. Saves immediately (separate from
  // the main form) since it also drives matching + theming.
  async function changeProfession(world: string, title: string) {
    if (!token) {
      await updateLocalUser({ ...(user || {}), profession: world, jobTitle: title });
      return;
    }
    try {
      const res = await updateProfession(world, token, title);
      await updateLocalUser(res.user);
    } catch (e) {
      Alert.alert('Could not update profession', (e as Error).message);
    }
  }

  return (
    <DarkBackground orbColor={professionTheme(user?.profession).accent + '33'}>
      <View style={[styles.screen, { paddingTop: topPad + spacing.xs }]}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.heading}>My Profile</Text>
          <View style={styles.professionRow}>
            <View style={styles.professionDot} />
            <Text style={styles.professionLabel}>{user?.profession || 'Profession not set'}</Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={styles.settingsBtn}
            onPress={handleThemeToggle}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <Animated.Text style={[styles.themeIcon, themeIconAnimStyle]}>
              {themeMode === 'dark' ? '☀︎' : '☾'}
            </Animated.Text>
          </Pressable>
          <Pressable
            style={styles.settingsBtn}
            onPress={() => navigation.navigate('Settings')}
            hitSlop={10}
          >
            <Text style={styles.settingsIcon}>⚙︎</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ marginBottom: spacing.md }}>
          <EmailVerifyBanner />
        </View>

        <AnimatedProfileSection index={0}>
          <WovnnProCard
            onGoPro={() => navigation.navigate('Paywall', { focus: 'pro' })}
            proUntil={isProUser(user) ? user?.proExpiresAt : null}
          />
        </AnimatedProfileSection>

        <AnimatedProfileSection index={0}>
          <ProfileHeaderCard
            completion={completion}
            mode={mode}
            onModeChange={changeMode}
            name={form.name}
            age={form.age}
            photo={form.photos?.[0]}
            profession={user?.profession}
            verified={Boolean(user?.professionVerified)}
          />
        </AnimatedProfileSection>

        {mode === 'preview' ? (
          <AnimatedProfileSection index={1}>
            <ProfilePreview
              form={{ ...form, interests: parseInterestInput(interestInput) }}
              profession={user?.profession}
              verified={Boolean(user?.professionVerified)}
            />
          </AnimatedProfileSection>
        ) : (
          <>
            <AnimatedProfileSection index={1}>
              <VerificationCard profession={user?.profession} />
            </AnimatedProfileSection>

            <AnimatedProfileSection index={1}>
              <ProfileSection title="Photos" subtitle="Profiles with clear photos perform best" icon={'\uD83D\uDCF8'} collapsible>
                <ProfilePhotoGallery photos={form.photos} token={token} onChange={(value) => updateField('photos', value)} />
              </ProfileSection>
            </AnimatedProfileSection>

            <AnimatedProfileSection index={2}>
              <ProfileSection title="Profession" subtitle="Your world — this is who you match with" icon={'🧵'} collapsible>
                <Text style={{ color: colors.textMuted, fontSize: 13, fontWeight: '600', marginBottom: spacing.sm }}>
                  Current: {professionTheme(user?.profession).emoji}{' '}
                  {user?.jobTitle || user?.profession || 'Not set'}
                  {user?.jobTitle && user?.profession ? `  ·  ${user?.profession}` : ''}
                </Text>
                <ProfessionPicker
                  onSelect={changeProfession}
                  selectedWorld={user?.profession}
                  selectedTitle={user?.jobTitle}
                />
              </ProfileSection>
            </AnimatedProfileSection>

            <AnimatedProfileSection index={2}>
              <ProfileSection title="Basics" subtitle="The essentials people see first" icon={'\uD83D\uDC64'} collapsible>
                <ThemedInput value={form.name} onChangeText={(value) => updateField('name', value)} placeholder="Full name" />
                <ThemedInput
                  value={form.age}
                  onChangeText={(value) => updateField('age', value)}
                  placeholder="Age"
                  keyboardType="number-pad"
                />
                <Text style={styles.fieldLabel}>Gender</Text>
                <Dropdown
                  value={form.gender}
                  options={genderOptions}
                  placeholder="Select your gender"
                  onChange={(value) => updateField('gender', value)}
                />
                <ThemedInput
                  value={form.location}
                  onChangeText={(value) => updateField('location', value)}
                  placeholder="City, Country"
                />
                <Text style={styles.fieldLabel}>Height</Text>
                <Dropdown
                  value={form.height}
                  options={heightOptions}
                  placeholder="Select your height"
                  onChange={(value) => updateField('height', value)}
                />
                <Text style={styles.fieldLabel}>Religion</Text>
                <Dropdown
                  value={form.religion}
                  options={religionOptions}
                  placeholder="Select (optional)"
                  onChange={(value) => updateField('religion', value)}
                />
                <Text style={styles.fieldLabel}>Languages you speak</Text>
                <ChipSelector
                  options={languageOptions}
                  value={form.languages}
                  onChange={(value) => updateField('languages', value)}
                  multi
                />
                <Text style={[styles.fieldLabel, styles.fieldLabelAfterChips]}>Headline</Text>
                <ThemedInput
                  value={form.headline}
                  onChangeText={(value) => updateField('headline', value)}
                  placeholder="One-line headline"
                />
                <Text style={styles.fieldLabel}>Bio</Text>
                <ThemedInput
                  value={form.bio}
                  onChangeText={(value) => updateField('bio', value)}
                  placeholder="Tell people a little about yourself"
                  multiline
                  numberOfLines={4}
                  style={styles.bioInput}
                />
              </ProfileSection>
            </AnimatedProfileSection>

            <AnimatedProfileSection index={3}>
              <ProfileSection title="Dating Goals" subtitle="Be clear about what you want" icon={'\u2764\uFE0F'} collapsible>
                <Text style={styles.fieldLabel}>Looking for</Text>
                <ChipSelector
                  options={lookingForOptions}
                  value={form.lookingFor}
                  onChange={(value) => updateField('lookingFor', value)}
                />
              </ProfileSection>
            </AnimatedProfileSection>

            <AnimatedProfileSection index={3}>
              <ProfileSection
                title="Who I want to meet"
                subtitle="Your match preferences (matching stays within your profession)"
                icon={'\uD83D\uDD0E'}
                collapsible
              >
                <Text style={styles.fieldLabel}>Interested in</Text>
                <Text style={styles.fieldHint}>Pick the genders you want to be matched with</Text>
                <ChipSelector
                  options={genderOptions}
                  value={form.genderPreference}
                  onChange={(value) => updateField('genderPreference', value)}
                  multi
                />
                <Text style={styles.fieldLabel}>Preferred age range</Text>
                <AgeRangePicker
                  value={form.agePreference}
                  onChange={(value) => updateField('agePreference', value)}
                />
              </ProfileSection>
            </AnimatedProfileSection>

            <AnimatedProfileSection index={4}>
              <ProfileSection title="Work & Education" subtitle="Show your professional side" icon={'\uD83D\uDCBC'} collapsible>
                <ThemedInput
                  value={form.jobTitle}
                  onChangeText={(value) => updateField('jobTitle', value)}
                  placeholder="Job title"
                />
                <ThemedInput
                  value={form.company}
                  onChangeText={(value) => updateField('company', value)}
                  placeholder="Company"
                />
                <ThemedInput
                  value={form.education}
                  onChangeText={(value) => updateField('education', value)}
                  placeholder="Education"
                />
              </ProfileSection>
            </AnimatedProfileSection>

            <AnimatedProfileSection index={5}>
              <ProfileSection title="Interests" subtitle="Tap quick picks or type your own" icon={'\u2B50'} collapsible>
                <ThemedInput
                  value={interestInput}
                  onChangeText={setInterestInput}
                  placeholder="Travel, Coffee, Reading, Music..."
                />
                <ChipSelector
                  options={interestSuggestions}
                  value={parseInterestInput(interestInput)}
                  onChange={(value) => setInterestInput(value.join(', '))}
                  multi
                />
              </ProfileSection>
            </AnimatedProfileSection>

            <AnimatedProfileSection index={6}>
              <ProfileSection title="Lifestyle" subtitle="Compatibility details that matter" icon={'\uD83C\uDF3F'} collapsible>
                <Text style={styles.fieldLabel}>Drinking</Text>
                <ChipSelector
                  options={drinkingOptions}
                  value={form.drinking}
                  onChange={(value) => updateField('drinking', value)}
                />
                <Text style={styles.fieldLabel}>Smoking</Text>
                <ChipSelector
                  options={smokingOptions}
                  value={form.smoking}
                  onChange={(value) => updateField('smoking', value)}
                />
                <Text style={styles.fieldLabel}>Workout habit</Text>
                <ChipSelector
                  options={workoutOptions}
                  value={form.workout}
                  onChange={(value) => updateField('workout', value)}
                />
                <Text style={styles.fieldLabel}>Pets</Text>
                <ChipSelector options={petOptions} value={form.pets} onChange={(value) => updateField('pets', value)} />
              </ProfileSection>
            </AnimatedProfileSection>

            <AnimatedProfileSection index={7}>
              <View style={styles.promptsSectionHeader}>
                <Text style={styles.promptsSectionIcon}>{'\uD83D\uDCAC'}</Text>
                <View>
                  <Text style={styles.promptsSectionTitle}>Prompts</Text>
                  <Text style={styles.promptsSectionSub}>Show your personality with Hinge-style answers</Text>
                </View>
              </View>
            </AnimatedProfileSection>

            <AnimatedProfileSection index={8}>
              <PromptField
                title="Why did you choose your profession?"
                hint="Your USP question — make it count!"
                icon={'\uD83D\uDCBC'}
                accentColor={colors.primary}
                value={form.professionWhy}
                onChangeText={(value) => updateField('professionWhy', value)}
                placeholder="What drew you to this field?"
              />
            </AnimatedProfileSection>

            <AnimatedProfileSection index={9}>
              <ProfessionLoveMeter
                value={form.professionLoveLevel}
                onChange={(value) => updateField('professionLoveLevel', value)}
              />
            </AnimatedProfileSection>

            <AnimatedProfileSection index={10}>
              <Text style={styles.fieldLabel}>Your prompts</Text>
              <Text style={styles.fieldHint}>Pick up to 3 questions and answer them in your own words</Text>
              <CustomPrompts
                value={form.customPrompts}
                onChange={(value) => updateField('customPrompts', value)}
              />
            </AnimatedProfileSection>
          </>
        )}

        <Text style={styles.logout} onPress={() => navigation.navigate('Settings')}>
          Settings & Account
        </Text>
      </ScrollView>

      <View style={[styles.stickySaveBar, { bottom: spacing.md + insets.bottom }]}>
        <Pressable onPress={handleSave} disabled={isSaving}>
          <LinearGradient
            colors={colors.brandGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.saveBtn, isSaving ? { opacity: 0.6 } : null]}
          >
            <Text style={styles.saveBtnText}>{isSaving ? 'Saving…' : '✓  Save Profile'}</Text>
          </LinearGradient>
        </Pressable>
      </View>
      </View>
    </DarkBackground>
  );
}

const makeStyles = (c: ThemeColors, mode: ThemeMode) =>
  StyleSheet.create({
    screen: { flex: 1, paddingHorizontal: spacing.lg },
    saveBtn: {
      height: 54,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#E8415A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.45,
      shadowRadius: 18,
      elevation: 8
    },
    // White on the brand gradient — correct in both modes.
    saveBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md
    },
    settingsBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.inputBg,
      borderWidth: 1,
      borderColor: c.border
    },
    settingsIcon: { fontSize: 18, color: c.text },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    // lineHeight = button height + includeFontPadding:false keeps the single
    // glyph optically centered on Android (see AuthKit's fab arrow).
    themeIcon: {
      fontSize: 18,
      color: c.text,
      textAlign: 'center',
      textAlignVertical: 'center',
      includeFontPadding: false,
      lineHeight: 40
    },
    heading: {
      ...typography.title,
      fontFamily: fonts.displayBold,
      fontWeight: '700',
      color: c.text
    },
    professionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4
    },
    professionDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: c.secondary,
      marginRight: 6
    },
    professionLabel: {
      ...typography.caption,
      color: c.textMuted,
      fontWeight: '600'
    },
    scrollContent: {
      paddingBottom: 110
    },
    bioInput: {
      minHeight: 100,
      textAlignVertical: 'top'
    },
    fieldLabel: {
      ...typography.caption,
      color: c.text,
      fontWeight: '700',
      marginBottom: spacing.xs,
      marginTop: spacing.sm
    },
    // Extra breathing room when a label directly follows a chip group (chips
    // have no bottom margin of their own, unlike inputs/dropdowns).
    fieldLabelAfterChips: {
      marginTop: spacing.lg
    },
    fieldHint: {
      ...typography.caption,
      color: c.textMuted,
      fontSize: 12,
      marginBottom: spacing.xs
    },
    promptsSectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing.sm,
      marginTop: spacing.xs
    },
    promptsSectionIcon: {
      fontSize: 26,
      marginRight: spacing.sm
    },
    promptsSectionTitle: {
      ...typography.subtitle,
      color: c.text,
      fontWeight: '800'
    },
    promptsSectionSub: {
      ...typography.caption,
      color: c.textMuted,
      marginTop: 2
    },
    // '#FCA5A5' predates the theme system; keep it byte-identical in dark,
    // use the palette's AA-checked danger tone in light.
    logout: {
      marginTop: spacing.xl,
      marginBottom: spacing.md,
      color: mode === 'dark' ? '#FCA5A5' : c.danger,
      textAlign: 'center',
      fontWeight: '700',
      fontSize: 15
    },
    stickySaveBar: {
      position: 'absolute',
      left: spacing.lg,
      right: spacing.lg,
      bottom: spacing.md
    }
  });
