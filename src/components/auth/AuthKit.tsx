import { useState, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarkBackground } from '../DarkBackground';
import { ScreenHeader } from '../ScreenHeader';
import { WovnnWordmark } from '../WovnnMark';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';

// Shared building blocks for the auth + onboarding flow, so every screen
// (Welcome, method pickers, phone, OTP, email, onboarding) reads as one calm,
// editorial product. All colours come from the active theme.

// Full-screen auth shell with safe-area padding. Pass a `hero` (e.g.
// <HeroCarousel/>) to render full-bleed imagery behind the content.
export function AuthShell({ children, hero }: { children: ReactNode; hero?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const shell = useThemedStyles(makeShellStyles);
  const pad = {
    paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 28 : 0) + spacing.xs,
    paddingBottom: insets.bottom + spacing.md
  };

  if (hero) {
    return (
      <View style={shell.heroRoot}>
        {hero}
        <View style={[shell.root, pad]}>{children}</View>
      </View>
    );
  }
  return (
    <DarkBackground>
      <View style={[shell.root, pad]}>{children}</View>
    </DarkBackground>
  );
}

// Same round back button as every stack screen.
export function BackButton({ onPress }: { onPress: () => void }) {
  return <ScreenHeader title="" onBack={onPress} />;
}

// The Wovnn wordmark with the woven brand mark.
export function BrandMark({ size = 'md', tone }: { size?: 'md' | 'lg'; tone?: 'light' }) {
  return <WovnnWordmark size={size === 'lg' ? 30 : 22} tone={tone} />;
}

// Small champagne kicker above a heading.
export function Eyebrow({ children }: { children: ReactNode }) {
  const shell = useThemedStyles(makeShellStyles);
  return <Text style={shell.eyebrow}>{children}</Text>;
}

export function FieldLabel({ children }: { children: ReactNode }) {
  const shell = useThemedStyles(makeShellStyles);
  return <Text style={shell.fieldLabel}>{children}</Text>;
}

// Hairline text field; the border turns ink while focused.
export function AuthField({ style, onFocus, onBlur, ...props }: TextInputProps) {
  const { colors } = useTheme();
  const shell = useThemedStyles(makeShellStyles);
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.textFaint}
      selectionColor={colors.primary}
      {...props}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[shell.field, focused && shell.fieldFocused, style]}
    />
  );
}

// Web: hide the browser focus ring (Chrome's `outline: auto` ignores width);
// our ink border is the focus state. RN's types don't list 'none', hence the cast.
export const noWebOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as object;

// Shared heading/description/error text styles for the auth + onboarding screens.
const makeAuthText = (c: ThemeColors) =>
  StyleSheet.create({
    title: {
      fontFamily: fonts.displayBold,
      fontSize: 33,
      lineHeight: 40,
      color: c.text,
      letterSpacing: -0.6
    },
    desc: {
      fontFamily: fonts.sans,
      fontSize: 15,
      lineHeight: 23,
      color: c.textMuted,
      marginTop: spacing.sm
    },
    error: {
      fontFamily: fonts.sansSemiBold,
      color: c.danger,
      fontSize: 13,
      lineHeight: 18,
      marginTop: spacing.sm
    }
  });

export function useAuthText() {
  return useThemedStyles(makeAuthText);
}

const makeShellStyles = (c: ThemeColors) =>
  StyleSheet.create({
    heroRoot: { flex: 1, backgroundColor: c.bg },
    root: { flex: 1, paddingHorizontal: spacing.lg },
    eyebrow: {
      fontFamily: fonts.sansBold,
      fontSize: 11,
      lineHeight: 15,
      color: c.gold,
      textTransform: 'uppercase',
      letterSpacing: 1.6,
      marginBottom: spacing.sm
    },
    fieldLabel: {
      fontFamily: fonts.sansBold,
      fontSize: 11,
      lineHeight: 15,
      color: c.textMuted,
      marginBottom: spacing.xs,
      letterSpacing: 1.4,
      textTransform: 'uppercase'
    },
    field: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: 16,
      paddingHorizontal: spacing.md,
      paddingVertical: 16,
      color: c.text,
      fontSize: 16,
      fontFamily: fonts.sansMedium,
      ...noWebOutline
    },
    fieldFocused: { borderColor: c.ink }
  });
