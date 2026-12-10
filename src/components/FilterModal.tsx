// @ts-nocheck
import { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { GradientButton } from './GradientButton';
import { useTheme, useThemedStyles, type ThemeMode } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';

import {
  genderOptions,
  languageOptions,
  lookingForOptions,
  religionOptions
} from '../features/profile/constants/profileOptions';

const AGE_MIN = 18;
const AGE_MAX = 60;
const HEIGHT_MIN = 150; // cm
const HEIGHT_MAX = 200; // cm
const DISTANCE_MIN = 5; // km
const DISTANCE_STEP = 5; // km
// Slider max doubles as the "Any distance" state — no radius filter is sent.
const DISTANCE_ANY_KM = 500;
const LOOKING_FOR_OPTIONS = lookingForOptions;
const GENDER_OPTIONS = genderOptions;

const DEFAULT_FILTERS = {
  ageRange: [22, 35],
  heightRange: [HEIGHT_MIN, HEIGHT_MAX],
  distance: DISTANCE_ANY_KM, // km; DISTANCE_ANY_KM = any distance
  lookingFor: [],
  gender: [], // multi-select; empty = everyone
  religions: [],
  languages: [],
  activity: 'Everyone',
  verifiedOnly: false
};

export { DEFAULT_FILTERS, DISTANCE_ANY_KM };

function SectionHeader({ title, subtitle }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSub}>{subtitle}</Text> : null}
    </View>
  );
}

function ChipRow({ options, selected, onToggle, multi = false }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.chipRow}>
      {options.map((option) => {
        const isSelected = multi
          ? Array.isArray(selected) && selected.includes(option)
          : selected === option;

        return (
          <AnimatedChip
            key={option}
            label={option}
            selected={isSelected}
            onPress={() => onToggle(option)}
          />
        );
      })}
    </View>
  );
}

function AnimatedChip({ label, selected, onPress }) {
  const styles = useThemedStyles(makeStyles);
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    Animated.spring(scale, { toValue: 0.93, useNativeDriver: true, tension: 300, friction: 10 }).start();
  }, [scale]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 200, friction: 8 }).start();
  }, [scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[styles.chip, selected ? styles.chipSelected : null]}
      >
        <Text style={[styles.chipLabel, selected ? styles.chipLabelSelected : null]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

function RangeStepper({ range, onChange, bound, step = 1, unit = '', minLabel, maxLabel }) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const Step = ({ index, delta }) => (
    <Pressable
      style={styles.stepperBtn}
      onPress={() => adjust(index, delta)}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={`${delta < 0 ? 'Decrease' : 'Increase'} ${index === 0 ? minLabel : maxLabel}`}
    >
      <Feather name={delta < 0 ? 'minus' : 'plus'} size={16} color={colors.text} />
    </Pressable>
  );
  const [min, max] = range;

  function adjust(index, delta) {
    const next = [...range];
    next[index] = Math.max(bound[0], Math.min(bound[1], next[index] + delta));
    if (next[0] > next[1]) return;
    onChange(next);
  }

  return (
    <View>
      <View style={styles.ageDisplay}>
        <Text style={styles.ageValue}>{min}{unit}</Text>
        <Text style={styles.ageDash}>–</Text>
        <Text style={styles.ageValue}>{max}{unit}</Text>
      </View>
      <View style={styles.ageControls}>
        <View style={styles.ageControl}>
          <Text style={styles.ageControlLabel}>{minLabel}</Text>
          <View style={styles.stepperRow}>
            <Step index={0} delta={-step} />
            <Text style={styles.stepperValue}>{min}</Text>
            <Step index={0} delta={step} />
          </View>
        </View>
        <View style={styles.ageControl}>
          <Text style={styles.ageControlLabel}>{maxLabel}</Text>
          <View style={styles.stepperRow}>
            <Step index={1} delta={-step} />
            <Text style={styles.stepperValue}>{max}</Text>
            <Step index={1} delta={step} />
          </View>
        </View>
      </View>
    </View>
  );
}

// Single-value drag slider for the distance radius. Drag anywhere on the
// track (or the thumb) — moves relative to where the value was when the
// gesture started, snapping to DISTANCE_STEP. Top end = "Any distance".
function DistanceSlider({ value, onChange }) {
  const styles = useThemedStyles(makeStyles);
  const [trackWidth, setTrackWidth] = useState(0);
  const trackWidthRef = useRef(0);
  const valueRef = useRef(value);
  valueRef.current = value;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const startValueRef = useRef(value);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        startValueRef.current = valueRef.current;
      },
      onPanResponderMove: (_e, gesture) => {
        const width = trackWidthRef.current;
        if (!width) return;
        const raw = startValueRef.current + (gesture.dx / width) * (DISTANCE_ANY_KM - DISTANCE_MIN);
        const snapped = Math.round(raw / DISTANCE_STEP) * DISTANCE_STEP;
        const next = Math.max(DISTANCE_MIN, Math.min(DISTANCE_ANY_KM, snapped));
        if (next !== valueRef.current) onChangeRef.current(next);
      },
      // Don't let the surrounding ScrollView steal the gesture mid-drag.
      onPanResponderTerminationRequest: () => false
    })
  ).current;

  const isAny = value >= DISTANCE_ANY_KM;
  const pct = (value - DISTANCE_MIN) / (DISTANCE_ANY_KM - DISTANCE_MIN);
  const thumbLeft = trackWidth > 0 ? pct * (trackWidth - SLIDER_THUMB) : 0;

  return (
    <View>
      <View style={styles.ageDisplay}>
        <Text style={styles.ageValue}>{isAny ? 'Any distance' : `${value} km`}</Text>
      </View>
      <View
        style={styles.sliderHitArea}
        // The hit area is only as tall as the thumb now — grow the touch
        // target with hitSlop instead of padding (padding broke centering).
        hitSlop={{ top: spacing.sm, bottom: spacing.sm }}
        {...panResponder.panHandlers}
        onLayout={(e) => {
          trackWidthRef.current = e.nativeEvent.layout.width;
          setTrackWidth(e.nativeEvent.layout.width);
        }}
      >
        <View style={styles.sliderTrack}>
          <View style={[styles.sliderFill, { width: `${pct * 100}%` }]} />
        </View>
        <View style={[styles.sliderThumb, { left: thumbLeft }]} />
      </View>
      <View style={styles.sliderScale}>
        <Text style={styles.sliderScaleText}>{DISTANCE_MIN} km</Text>
        <Text style={styles.sliderScaleText}>Any</Text>
      </View>
    </View>
  );
}

function ToggleRow({ label, description, value, onToggle, disabled = false, disabledHint }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      style={styles.toggleRow}
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: Boolean(value), disabled }}
    >
      <View style={styles.toggleTextWrap}>
        <Text style={[styles.toggleLabel, disabled ? styles.toggleMuted : null]}>{label}</Text>
        {description ? (
          <Text style={[styles.toggleDesc, disabled ? styles.toggleMuted : null]}>
            {description}
          </Text>
        ) : null}
        {disabled && disabledHint ? <Text style={styles.toggleHint}>{disabledHint}</Text> : null}
      </View>
      <View
        style={[
          styles.toggleTrack,
          value ? styles.toggleTrackOn : null,
          disabled ? styles.toggleMuted : null
        ]}
      >
        <View style={[styles.toggleThumb, value ? styles.toggleThumbOn : null]} />
      </View>
    </Pressable>
  );
}

export function FilterModal({ visible, onClose, filters: externalFilters, onApply }) {
  const styles = useThemedStyles(makeStyles);
  const { user } = useAuth();
  // Only profession-verified members may filter the deck to verified-only.
  const isVerified = Boolean(user?.professionVerified);
  const [filters, setFilters] = useState(() => {
    const initial = { ...DEFAULT_FILTERS, ...(externalFilters || {}) };
    // Older saved filters stored distance as a display string ('25 km').
    if (typeof initial.distance !== 'number') initial.distance = DEFAULT_FILTERS.distance;
    return initial;
  });

  function update(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function toggleMulti(key, option) {
    setFilters((prev) => {
      const current = Array.isArray(prev[key]) ? prev[key] : [];
      const next = current.includes(option)
        ? current.filter((i) => i !== option)
        : [...current, option];
      return { ...prev, [key]: next };
    });
  }

  // Verified-only is gated on the user's own verification. Unverified users
  // get an explainer instead of a toggle, and the value is never sent as true.
  function handleVerifiedToggle() {
    if (!isVerified) {
      Alert.alert(
        'Verify your profession',
        'Filtering by verified members is available once your own profession is verified. You can get verified from your profile.',
        [{ text: 'OK' }]
      );
      return;
    }
    update('verifiedOnly', !filters.verifiedOnly);
  }

  function handleApply() {
    // Guard at the source: an unverified user can never apply verifiedOnly,
    // even if a stale saved filter had it on.
    onApply(isVerified ? filters : { ...filters, verifiedOnly: false });
    onClose();
  }

  function handleReset() {
    setFilters(DEFAULT_FILTERS);
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.modal}>
        <View style={styles.modalHeader}>
          <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button">
            <Text style={styles.closeText}>Cancel</Text>
          </Pressable>
          <Text style={styles.modalTitle}>Filters</Text>
          <Pressable onPress={handleReset} hitSlop={12} accessibilityRole="button">
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Profession is the app's USP — chosen via the deck selector on
              Discover (with weekly limits / Pro), not a free multi-select here. */}
          <View style={styles.uspNote}>
            <Feather name="compass" size={16} color={styles.uspNoteIcon.color} style={styles.uspNoteIcon} />
            <Text style={styles.uspNoteText}>
              You're matching within your profession. Explore other professions from the deck
              selector on Discover.
            </Text>
          </View>

          <View style={styles.divider} />

          {/* Verified only — gated: only verified members can use this filter. */}
          <ToggleRow
            label="Verified profiles only"
            description="Show only people who verified their profession"
            value={isVerified ? filters.verifiedOnly : false}
            onToggle={handleVerifiedToggle}
            disabled={!isVerified}
            disabledHint="Verify your profession to filter by verified members."
          />

          <View style={styles.divider} />

          {/* Distance */}
          <SectionHeader title="Maximum distance" subtitle="Only see people within this radius" />
          <DistanceSlider
            value={filters.distance}
            onChange={(val) => update('distance', val)}
          />

          <View style={styles.divider} />

          {/* Age Range */}
          <SectionHeader title="Age range" />
          <RangeStepper
            range={filters.ageRange}
            onChange={(val) => update('ageRange', val)}
            bound={[AGE_MIN, AGE_MAX]}
            minLabel="Min age"
            maxLabel="Max age"
          />

          <View style={styles.divider} />

          {/* Height Range */}
          <SectionHeader title="Height range" subtitle="In centimetres" />
          <RangeStepper
            range={filters.heightRange}
            onChange={(val) => update('heightRange', val)}
            bound={[HEIGHT_MIN, HEIGHT_MAX]}
            unit=" cm"
            minLabel="Min height"
            maxLabel="Max height"
          />

          <View style={styles.divider} />

          {/* I'm interested in */}
          <SectionHeader title="I'm interested in" subtitle="Leave empty to see everyone" />
          <ChipRow
            options={GENDER_OPTIONS}
            selected={filters.gender}
            onToggle={(opt) => toggleMulti('gender', opt)}
            multi
          />

          <View style={styles.divider} />

          {/* Looking for */}
          <SectionHeader
            title="Looking for"
            subtitle="Match with people who want the same thing"
          />
          <ChipRow
            options={LOOKING_FOR_OPTIONS}
            selected={filters.lookingFor}
            onToggle={(opt) => toggleMulti('lookingFor', opt)}
            multi
          />

          <View style={styles.divider} />

          {/* Religion */}
          <SectionHeader title="Religion" subtitle="Leave empty for any" />
          <ChipRow
            options={religionOptions}
            selected={filters.religions}
            onToggle={(opt) => toggleMulti('religions', opt)}
            multi
          />

          <View style={styles.divider} />

          {/* Languages */}
          <SectionHeader title="Languages" subtitle="Speaks at least one" />
          <ChipRow
            options={languageOptions}
            selected={filters.languages}
            onToggle={(opt) => toggleMulti('languages', opt)}
            multi
          />

          <View style={styles.bottomPad} />
        </ScrollView>

        <View style={styles.applyBar}>
          <GradientButton title="Apply filters" onPress={handleApply} />
        </View>
      </View>
    </Modal>
  );
}

FilterModal.DEFAULT_FILTERS = DEFAULT_FILTERS;

const SLIDER_THUMB = 26;

const makeStyles = (c: ThemeColors, mode: ThemeMode) =>
  StyleSheet.create({
    modal: { flex: 1, backgroundColor: c.bg },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: c.border
    },
    closeText: { fontFamily: fonts.sansMedium, fontSize: 15, color: c.textMuted },
    modalTitle: { fontFamily: fonts.displayBold, fontSize: 24, lineHeight: 30, letterSpacing: -0.4, color: c.text },
    resetText: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: c.brandText },
    scrollContent: { padding: spacing.lg },
    sectionHeader: { marginBottom: spacing.md },
    sectionTitle: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', color: c.gold },
    sectionSub: { fontFamily: fonts.sans, fontSize: 13.5, color: c.textMuted, marginTop: 4 },
    uspNote: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.champagneLine,
      borderRadius: 20,
      padding: spacing.md
    },
    uspNoteIcon: { color: c.gold, marginTop: 1 },
    uspNoteText: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 21, color: c.textDim, flex: 1 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 999,
      paddingHorizontal: 15,
      minHeight: 40
    },
    chipSelected: { borderColor: c.ink, backgroundColor: c.ink },
    chipLabel: { fontFamily: fonts.sansMedium, fontSize: 13.5, color: c.textDim },
    chipLabelSelected: { fontFamily: fonts.sansSemiBold, color: c.onInk },
    divider: { height: 1, backgroundColor: c.border, marginVertical: spacing.xl },
    ageDisplay: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', marginBottom: spacing.md },
    ageValue: { fontFamily: fonts.display, fontSize: 30, lineHeight: 38, letterSpacing: -0.5, color: c.text },
    ageDash: { fontFamily: fonts.display, fontSize: 24, color: c.textFaint, marginHorizontal: spacing.sm },
    ageControls: { flexDirection: 'row', gap: spacing.sm },
    ageControl: {
      flex: 1,
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      paddingVertical: spacing.sm,
      alignItems: 'center'
    },
    ageControlLabel: { fontFamily: fonts.sansMedium, fontSize: 12, color: c.textMuted, marginBottom: spacing.xs },
    stepperRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    stepperBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.borderStrong,
      justifyContent: 'center',
      alignItems: 'center'
    },
    stepperValue: { fontFamily: fonts.sansSemiBold, fontSize: 17, color: c.text, minWidth: 30, textAlign: 'center' },
    // Fixed height equal to the thumb: the track centers vertically via
    // justifyContent, and the absolutely-positioned thumb at top:0 lands dead
    // centre on it (percentage-top + negative-margin misplaces the thumb on RN).
    sliderHitArea: { height: SLIDER_THUMB, justifyContent: 'center', marginTop: spacing.xs },
    sliderTrack: { height: 2, borderRadius: 1, backgroundColor: c.borderStrong, overflow: 'hidden' },
    sliderFill: { height: '100%', backgroundColor: c.ink },
    sliderThumb: {
      position: 'absolute',
      top: 0,
      width: SLIDER_THUMB,
      height: SLIDER_THUMB,
      borderRadius: SLIDER_THUMB / 2,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.borderStrong,
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: mode === 'dark' ? 0.3 : 0.08,
      shadowRadius: 8,
      elevation: 2
    },
    sliderScale: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
    sliderScaleText: { fontFamily: fonts.sansMedium, fontSize: 12, color: c.textMuted },
    toggleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      padding: spacing.md
    },
    toggleTextWrap: { flex: 1, marginRight: spacing.sm },
    toggleLabel: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: c.text },
    toggleDesc: { fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 19, color: c.textMuted, marginTop: 2 },
    toggleTrack: {
      width: 50,
      height: 30,
      borderRadius: 15,
      backgroundColor: c.surfaceStrong,
      padding: 3,
      justifyContent: 'center'
    },
    toggleTrackOn: { backgroundColor: c.ink },
    toggleThumb: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: c.white,
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.12,
      shadowRadius: 2,
      elevation: 2
    },
    toggleThumbOn: { alignSelf: 'flex-end', backgroundColor: c.onInk },
    // Muted state for a gated toggle row.
    toggleMuted: { opacity: 0.45 },
    toggleHint: { fontFamily: fonts.sansMedium, fontSize: 12.5, color: c.textMuted, marginTop: spacing.xs },
    bottomPad: { height: 120 },
    applyBar: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      padding: spacing.lg,
      paddingBottom: spacing.xl,
      backgroundColor: c.bg,
      borderTopWidth: 1,
      borderTopColor: c.border
    }
  });
