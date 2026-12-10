import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type TextInputProps } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarkBackground } from '../../components/DarkBackground';
import { GradientButton } from '../../components/GradientButton';
import { AuthField } from '../../components/auth/AuthKit';
import { ThemedStatusBar, useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';

// One consistent frame for every onboarding step: back · step count · skip,
// a fine progress thread (hairline with a claret segment), a kicker + serif
// question, the step's content, and an ink Continue pill pinned at the bottom.
export function OnboardingScaffold({
  step,
  total,
  title,
  subtitle,
  children,
  onNext,
  nextLabel = 'Continue',
  nextDisabled,
  loading,
  onBack,
  onSkip,
  scroll = true
}: {
  step: number;
  total: number;
  title: string;
  subtitle?: string;
  children: ReactNode;
  onNext: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  loading?: boolean;
  onBack?: () => void;
  onSkip?: () => void;
  scroll?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const topPad = Math.max(insets.top, Platform.OS === 'android' ? 28 : 0);
  const progress = Math.min(1, Math.max(0, step / total));

  const Body = scroll ? ScrollView : View;

  return (
    <DarkBackground>
      <ThemedStatusBar />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.root, { paddingTop: topPad + spacing.xs }]}
      >
        {/* Header: back · step count · skip */}
        <View style={styles.header}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              hitSlop={12}
              style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Feather name="chevron-left" size={20} color={colors.text} />
            </Pressable>
          ) : (
            <View style={styles.side} />
          )}
          <Text style={styles.count}>
            {step} <Text style={styles.countOf}>/ {total}</Text>
          </Text>
          {onSkip ? (
            <Pressable onPress={onSkip} hitSlop={12} style={styles.skipBtn} accessibilityRole="button">
              <Text style={styles.skipText}>Skip</Text>
            </Pressable>
          ) : (
            <View style={styles.side} />
          )}
        </View>

        {/* The progress thread */}
        <View
          style={styles.thread}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: total, now: step }}
        >
          <View style={[styles.threadFill, { width: `${progress * 100}%` }]} />
          <View style={[styles.threadKnot, { left: `${progress * 100}%` }]} />
        </View>

        <Body
          style={styles.body}
          {...(scroll
            ? { contentContainerStyle: styles.bodyContent, showsVerticalScrollIndicator: false, keyboardShouldPersistTaps: 'handled' as const }
            : {})}
        >
          <Text style={styles.kicker}>
            Step {step} of {total}
          </Text>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          <View style={styles.content}>{children}</View>
        </Body>

        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          <GradientButton title={nextLabel} onPress={onNext} disabled={nextDisabled} loading={loading} />
        </View>
      </KeyboardAvoidingView>
    </DarkBackground>
  );
}

// Hairline text input used across the steps (ink border on focus).
export function OnbInput(props: TextInputProps) {
  return <AuthField {...props} />;
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, paddingHorizontal: spacing.lg },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
    side: { width: 44, height: 40 },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center'
    },
    count: { fontFamily: fonts.display, fontSize: 15, color: c.text },
    countOf: { fontFamily: fonts.sans, fontSize: 13, color: c.textMuted },
    skipBtn: { width: 44, height: 40, alignItems: 'flex-end', justifyContent: 'center' },
    skipText: { fontFamily: fonts.sansSemiBold, color: c.textMuted, fontSize: 14 },
    thread: { height: 1, backgroundColor: c.borderStrong, marginTop: spacing.md, marginBottom: spacing.xl },
    threadFill: { position: 'absolute', left: 0, top: -0.5, height: 2, borderRadius: 1, backgroundColor: c.primary },
    threadKnot: {
      position: 'absolute',
      top: -2.5,
      width: 6,
      height: 6,
      marginLeft: -3,
      borderRadius: 3,
      backgroundColor: c.primary
    },
    body: { flex: 1 },
    bodyContent: { paddingBottom: spacing.xl },
    kicker: {
      fontFamily: fonts.sansBold,
      color: c.gold,
      fontSize: 11,
      lineHeight: 15,
      letterSpacing: 1.6,
      textTransform: 'uppercase'
    },
    title: {
      fontFamily: fonts.displayBold,
      fontSize: 33,
      color: c.text,
      letterSpacing: -0.6,
      marginTop: spacing.xs,
      lineHeight: 40
    },
    subtitle: {
      fontFamily: fonts.sans,
      color: c.textMuted,
      fontSize: 15,
      marginTop: spacing.sm,
      lineHeight: 23
    },
    content: { marginTop: spacing.xl },
    footer: { paddingTop: spacing.sm }
  });
