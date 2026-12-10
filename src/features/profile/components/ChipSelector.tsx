// @ts-nocheck
import { memo, useCallback, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../../theme/ThemeProvider';
import type { ThemeColors } from '../../../theme/themes';
import { spacing } from '../../../theme/spacing';
import { fonts } from '../../../theme/typography';

const AnimatedChip = memo(function AnimatedChip({ option, selected, onPress, disabled }) {
  const styles = useThemedStyles(makeStyles);
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    Animated.spring(scale, { toValue: 0.95, useNativeDriver: true, tension: 300, friction: 10 }).start();
  }, [scale]);
  const handlePressOut = useCallback(() => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 200, friction: 8 }).start();
  }, [scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={() => onPress(option)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        hitSlop={4}
        style={[styles.chip, selected ? styles.chipSelected : null]}
        accessibilityRole="button"
        accessibilityState={{ selected, disabled }}
      >
        <Text style={[styles.label, selected ? styles.labelSelected : null]}>{option}</Text>
      </Pressable>
    </Animated.View>
  );
});

// Chips: inactive = transparent + hairline; active = ink fill + onInk text.
export const ChipSelector = memo(function ChipSelector({ options, value, onChange, multi = false, disabled = false }) {
  const styles = useThemedStyles(makeStyles);

  const onPress = useCallback(
    (option) => {
      if (!onChange) return;
      if (multi) {
        const current = Array.isArray(value) ? value : [];
        onChange(current.includes(option) ? current.filter((item) => item !== option) : [...current, option]);
        return;
      }
      onChange(value === option ? '' : option);
    },
    [multi, value, onChange]
  );

  return (
    <View style={styles.wrap}>
      {options.map((option) => (
        <AnimatedChip
          key={option}
          option={option}
          selected={multi ? Array.isArray(value) && value.includes(option) : value === option}
          onPress={onPress}
          disabled={disabled}
        />
      ))}
    </View>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    chip: {
      minHeight: 38,
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: 999,
      paddingHorizontal: 15,
      backgroundColor: 'transparent'
    },
    chipSelected: { backgroundColor: c.ink, borderColor: c.ink },
    label: { fontFamily: fonts.sansMedium, fontSize: 13.5, color: c.textDim },
    labelSelected: { color: c.onInk, fontFamily: fonts.sansSemiBold }
  });
