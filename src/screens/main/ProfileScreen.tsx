// @ts-nocheck
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Easing, LayoutAnimation, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, UIManager, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { DarkBackground } from '../../components/DarkBackground';
import { GradientButton } from '../../components/GradientButton';
import { useTopInset } from '../../hooks/useTopInset';
import { Dropdown } from '../../components/Dropdown';
import { AnimatedProfileSection } from '../../features/profile/components/AnimatedProfileSection';
import { ChipSelector } from '../../features/profile/components/ChipSelector';
import { ProfileSection } from '../../features/profile/components/ProfileSection';
import { ProfileOverview } from '../../features/profile/components/ProfileOverview';
import { ProfileHeaderCard } from '../../features/profile/components/ProfileHeaderCard';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { updateProfession, updateProfile } from '../../services/apiService';
import { ProfessionPicker } from '../../components/ProfessionPicker';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { professionTheme } from '../../theme/professionTheme';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';

// Memoised: with a stable onChangeText only the field being typed in re-renders.
const ThemedInput = memo(function ThemedInput({ value, onChangeText, placeholder, style, ...rest }) {
  const { colors } = useTheme();
  const inputStyles = useThemedStyles(makeInputStyles);
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textFaint}
      style={[inputStyles.input, focused && inputStyles.focused, style]}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      {...rest}
    />
  );
});

const makeInputStyles = (c: ThemeColors) =>
  StyleSheet.create({
    input: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: spacing.md,
      paddingVertical: 14,
      marginBottom: spacing.sm,
      color: c.text,
      fontSize: 15,
      fontFamily: fonts.sansMedium
    },
    focused: { borderColor: c.ink }
  });

// Compact stepper-based age range picker. value = [] (no preference) or [min,max].
const AgeRangePicker = memo(function AgeRangePicker({ value, onChange }) {
  const { colors } = useTheme();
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
      <Pressable style={({ pressed }) => [ageStyles.enable, pressed && { opacity: 0.6 }]} onPress={() => onChange([22, 35])} accessibilityRole="button">
        <Feather name="plus" size={15} color={colors.text} />
        <Text style={ageStyles.enableText}>Set an age preference</Text>
      </Pressable>
    );
  }

  const stepper = (which, val) => (
    <View style={ageStyles.col}>
      <Text style={ageStyles.colLabel}>{which === 'min' ? 'MIN' : 'MAX'}</Text>
      <View style={ageStyles.stepper}>
        <Pressable style={ageStyles.btn} onPress={() => adjust(which, -1)} accessibilityRole="button" accessibilityLabel={`Decrease ${which} age`}>
          <Feather name="minus" size={15} color={colors.text} />
        </Pressable>
        <Text style={ageStyles.value}>{val}</Text>
        <Pressable style={ageStyles.btn} onPress={() => adjust(which, 1)} accessibilityRole="button" accessibilityLabel={`Increase ${which} age`}>
          <Feather name="plus" size={15} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={ageStyles.wrap}>
      {stepper('min', min)}
      {stepper('max', max)}
      <Pressable onPress={() => onChange([])} hitSlop={10} style={ageStyles.clear} accessibilityRole="button">
        <Text style={ageStyles.clearText}>Clear</Text>
      </Pressable>
    </View>
  );
});

const makeAgeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    enable: {
      flexDirection: 'row',
      gap: 8,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.borderStrong,
      borderRadius: 999,
      minHeight: 46,
      alignItems: 'center',
      justifyContent: 'center'
    },
    enableText: { fontFamily: fonts.sansSemiBold, color: c.text, fontSize: 13.5 },
    wrap: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.lg },
    col: { alignItems: 'center' },
    colLabel: { fontFamily: fonts.sansBold, color: c.textMuted, fontSize: 10, letterSpacing: 1.2, marginBottom: 6 },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    btn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      borderWidth: 1,
      borderColor: c.borderStrong,
      alignItems: 'center',
      justifyContent: 'center'
    },
    value: { fontFamily: fonts.display, fontSize: 20, color: c.text, minWidth: 28, textAlign: 'center' },
    clear: { paddingBottom: 10, marginLeft: 'auto' },
    clearText: { fontFamily: fonts.sansSemiBold, color: c.textMuted, fontSize: 13, textDecorationLine: 'underline' }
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
  const [mode, setMode] = useState('overview');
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

  // One stable setter per field (created lazily, kept for the screen's life)
  // so memoised inputs/children don't re-render when a sibling field changes.
  const settersRef = useRef({});
  const setter = useCallback((field) => {
    if (!settersRef.current[field]) {
      settersRef.current[field] = (value) => setForm((prev) => ({ ...prev, [field]: value }));
    }
    return settersRef.current[field];
  }, []);

  const changeMode = useCallback((nextMode) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMode(nextMode);
  }, []);
  const goEdit = useCallback(() => changeMode('edit'), [changeMode]);

  const parsedInterests = useMemo(() => parseInterestInput(interestInput), [interestInput]);
  const onInterestChips = useCallback((value) => setInterestInput(value.join(', ')), []);
  const previewForm = useMemo(
    () => (mode === 'preview' ? { ...form, interests: parsedInterests } : null),
    [mode, form, parsedInterests]
  );
  // Header only needs primitives + a content-stable "missing" list.
  const missingKey = completion.missing.slice(0, 4).join('\u0001');
  const missing = useMemo(() => (missingKey ? missingKey.split('\u0001') : []), [missingKey]);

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
  const changeProfession = useCallback(
    async (world: string, title: string) => {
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
    },
    [token, user, updateLocalUser]
  );

  const professionLine = `${professionTheme(user?.profession).emoji}  ${user?.jobTitle || user?.profession || 'Not set'}${
    user?.jobTitle && user?.profession ? `  ·  ${user?.profession}` : ''
  }`;

  return (
    <DarkBackground orbColor={professionTheme(user?.profession).accent + '22'}>
      <View style={[styles.screen, { paddingTop: topPad + spacing.xs }]}>
        <View style={styles.headerRow}>
          <Text style={styles.heading}>Profile</Text>
          <View style={styles.headerActions}>
            <Pressable
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}
              onPress={handleThemeToggle}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <Animated.View style={themeIconAnimStyle}>
                <Feather name={themeMode === 'dark' ? 'sun' : 'moon'} size={18} color={colors.text} />
              </Animated.View>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}
              onPress={() => navigation.navigate('Settings')}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Settings"
            >
              <Feather name="settings" size={18} color={colors.text} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, mode === 'edit' && { paddingBottom: 130 + insets.bottom }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.banner}>
            <EmailVerifyBanner />
          </View>

          <AnimatedProfileSection index={0}>
            <ProfileHeaderCard
              percent={completion.percent}
              missing={missing}
              mode={mode}
              onModeChange={changeMode}
              name={form.name}
              age={form.age}
              photo={form.photos?.[0]}
              profession={user?.profession}
              verified={Boolean(user?.professionVerified)}
            />
          </AnimatedProfileSection>

          {mode === 'overview' ? (
            <AnimatedProfileSection index={1}>
              <ProfileOverview user={user} form={form} token={token} navigation={navigation} onEdit={goEdit} />
            </AnimatedProfileSection>
          ) : mode === 'preview' ? (
            <AnimatedProfileSection index={1}>
              <ProfilePreview form={previewForm} profession={user?.profession} verified={Boolean(user?.professionVerified)} />
            </AnimatedProfileSection>
          ) : (
            <>
              <AnimatedProfileSection index={1}>
                <VerificationCard profession={user?.profession} />
              </AnimatedProfileSection>

              <AnimatedProfileSection index={1}>
                <ProfileSection title="Photos" subtitle="Profiles with clear photos perform best" icon="camera" collapsible>
                  <ProfilePhotoGallery photos={form.photos} token={token} onChange={setter('photos')} />
                </ProfileSection>
              </AnimatedProfileSection>

              <AnimatedProfileSection index={2}>
                <ProfileSection title="Profession" subtitle="Your world — this is who you match with" icon="globe" collapsible>
                  <Text style={styles.currentLine}>
                    <Text style={styles.currentKicker}>CURRENT  </Text>
                    {professionLine}
                  </Text>
                  <ProfessionPicker onSelect={changeProfession} selectedWorld={user?.profession} selectedTitle={user?.jobTitle} />
                </ProfileSection>
              </AnimatedProfileSection>

              <AnimatedProfileSection index={2}>
                <ProfileSection title="Basics" subtitle="The essentials people see first" icon="user" collapsible>
                  <Text style={styles.fieldLabel}>Name</Text>
                  <ThemedInput value={form.name} onChangeText={setter('name')} placeholder="Full name" />
                  <Text style={styles.fieldLabel}>Age</Text>
                  <ThemedInput value={form.age} onChangeText={setter('age')} placeholder="Age" keyboardType="number-pad" />
                  <Text style={styles.fieldLabel}>Gender</Text>
                  <Dropdown value={form.gender} options={genderOptions} placeholder="Select your gender" onChange={setter('gender')} />
                  <Text style={styles.fieldLabel}>Location</Text>
                  <ThemedInput value={form.location} onChangeText={setter('location')} placeholder="City, Country" />
                  <Text style={styles.fieldLabel}>Height</Text>
                  <Dropdown value={form.height} options={heightOptions} placeholder="Select your height" onChange={setter('height')} />
                  <Text style={styles.fieldLabel}>Religion</Text>
                  <Dropdown value={form.religion} options={religionOptions} placeholder="Select (optional)" onChange={setter('religion')} />
                  <Text style={styles.fieldLabel}>Languages you speak</Text>
                  <ChipSelector options={languageOptions} value={form.languages} onChange={setter('languages')} multi />
                  <Text style={[styles.fieldLabel, styles.fieldLabelAfterChips]}>Headline</Text>
                  <ThemedInput value={form.headline} onChangeText={setter('headline')} placeholder="One-line headline" />
                  <Text style={styles.fieldLabel}>Bio</Text>
                  <ThemedInput
                    value={form.bio}
                    onChangeText={setter('bio')}
                    placeholder="Tell people a little about yourself"
                    multiline
                    numberOfLines={4}
                    style={styles.bioInput}
                  />
                </ProfileSection>
              </AnimatedProfileSection>

              <AnimatedProfileSection index={3}>
                <ProfileSection title="Dating goals" subtitle="Be clear about what you want" icon="heart" collapsible>
                  <Text style={styles.fieldLabel}>Looking for</Text>
                  <ChipSelector options={lookingForOptions} value={form.lookingFor} onChange={setter('lookingFor')} />
                </ProfileSection>
              </AnimatedProfileSection>

              <AnimatedProfileSection index={3}>
                <ProfileSection
                  title="Who I want to meet"
                  subtitle="Your match preferences (matching stays within your profession)"
                  icon="search"
                  collapsible
                >
                  <Text style={styles.fieldLabel}>Interested in</Text>
                  <Text style={styles.fieldHint}>Pick the genders you want to be matched with</Text>
                  <ChipSelector options={genderOptions} value={form.genderPreference} onChange={setter('genderPreference')} multi />
                  <Text style={[styles.fieldLabel, styles.fieldLabelAfterChips]}>Preferred age range</Text>
                  <AgeRangePicker value={form.agePreference} onChange={setter('agePreference')} />
                </ProfileSection>
              </AnimatedProfileSection>

              <AnimatedProfileSection index={4}>
                <ProfileSection title="Work & education" subtitle="Show your professional side" icon="briefcase" collapsible>
                  <ThemedInput value={form.jobTitle} onChangeText={setter('jobTitle')} placeholder="Job title" />
                  <ThemedInput value={form.company} onChangeText={setter('company')} placeholder="Company" />
                  <ThemedInput value={form.education} onChangeText={setter('education')} placeholder="Education" />
                </ProfileSection>
              </AnimatedProfileSection>

              <AnimatedProfileSection index={5}>
                <ProfileSection title="Interests" subtitle="Tap quick picks or type your own" icon="star" collapsible>
                  <ThemedInput value={interestInput} onChangeText={setInterestInput} placeholder="Travel, Coffee, Reading, Music..." />
                  <ChipSelector options={interestSuggestions} value={parsedInterests} onChange={onInterestChips} multi />
                </ProfileSection>
              </AnimatedProfileSection>

              <AnimatedProfileSection index={6}>
                <ProfileSection title="Lifestyle" subtitle="Compatibility details that matter" icon="coffee" collapsible>
                  <Text style={styles.fieldLabel}>Drinking</Text>
                  <ChipSelector options={drinkingOptions} value={form.drinking} onChange={setter('drinking')} />
                  <Text style={[styles.fieldLabel, styles.fieldLabelAfterChips]}>Smoking</Text>
                  <ChipSelector options={smokingOptions} value={form.smoking} onChange={setter('smoking')} />
                  <Text style={[styles.fieldLabel, styles.fieldLabelAfterChips]}>Workout habit</Text>
                  <ChipSelector options={workoutOptions} value={form.workout} onChange={setter('workout')} />
                  <Text style={[styles.fieldLabel, styles.fieldLabelAfterChips]}>Pets</Text>
                  <ChipSelector options={petOptions} value={form.pets} onChange={setter('pets')} />
                </ProfileSection>
              </AnimatedProfileSection>

              <AnimatedProfileSection index={7}>
                <View style={styles.promptsHeader}>
                  <Text style={styles.promptsKicker}>IN YOUR WORDS</Text>
                  <Text style={styles.promptsTitle}>Prompts</Text>
                  <Text style={styles.promptsSub}>A few honest answers say more than any bio</Text>
                </View>
              </AnimatedProfileSection>

              <AnimatedProfileSection index={8}>
                <PromptField
                  title="Why did you choose your profession?"
                  hint="Your USP question — make it count"
                  icon="briefcase"
                  value={form.professionWhy}
                  onChangeText={setter('professionWhy')}
                  placeholder="What drew you to this field?"
                />
              </AnimatedProfileSection>

              <AnimatedProfileSection index={9}>
                <ProfessionLoveMeter value={form.professionLoveLevel} onChange={setter('professionLoveLevel')} />
              </AnimatedProfileSection>

              <AnimatedProfileSection index={10}>
                <Text style={[styles.fieldLabel, { marginTop: spacing.md }]}>Your prompts</Text>
                <Text style={styles.fieldHint}>Pick up to 3 questions and answer them in your own words</Text>
                <CustomPrompts value={form.customPrompts} onChange={setter('customPrompts')} />
              </AnimatedProfileSection>
            </>
          )}
        </ScrollView>

        {mode === 'edit' ? (
          <View style={[styles.stickySaveBar, { bottom: spacing.md + insets.bottom }]}>
            <GradientButton title={isSaving ? 'Saving…' : 'Save profile'} icon="check" onPress={handleSave} disabled={isSaving} />
          </View>
        ) : null}
      </View>
    </DarkBackground>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, paddingHorizontal: spacing.lg },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
    heading: { fontFamily: fonts.displayBold, fontSize: 34, lineHeight: 40, letterSpacing: -0.6, color: c.text },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    iconBtn: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border
    },
    banner: { marginBottom: spacing.sm },
    scrollContent: { paddingBottom: 110 },
    currentLine: { fontFamily: fonts.sansMedium, color: c.textDim, fontSize: 13.5, marginBottom: spacing.sm },
    currentKicker: { fontFamily: fonts.sansBold, color: c.gold, fontSize: 10.5, letterSpacing: 1.4 },
    bioInput: { minHeight: 110, textAlignVertical: 'top', lineHeight: 21 },
    fieldLabel: { fontFamily: fonts.sansSemiBold, color: c.textDim, fontSize: 12.5, letterSpacing: 0.2, marginBottom: 6, marginTop: 4 },
    // Extra breathing room when a label directly follows a chip group.
    fieldLabelAfterChips: { marginTop: spacing.lg },
    fieldHint: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 12.5, marginBottom: spacing.xs, marginTop: -2 },
    promptsHeader: { marginTop: spacing.lg, marginBottom: spacing.sm, paddingHorizontal: 2 },
    promptsKicker: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.5, color: c.gold },
    promptsTitle: { fontFamily: fonts.displayBold, fontSize: 26, letterSpacing: -0.5, color: c.text, marginTop: 2 },
    promptsSub: { fontFamily: fonts.sans, fontSize: 14, color: c.textMuted, marginTop: 2 },
    stickySaveBar: {
      position: 'absolute',
      left: spacing.lg,
      right: spacing.lg,
      bottom: spacing.md
    }
  });
