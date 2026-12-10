// @ts-nocheck
import { useCallback, useRef, useState } from 'react';
import { Animated, LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { ThemeColors } from '../../../theme/themes';
import { spacing } from '../../../theme/spacing';
import { fonts } from '../../../theme/typography';

// A refined, optionally collapsible form card. `icon` is a Feather name.
export function ProfileSection({ title, subtitle, icon, children, collapsible = false, defaultExpanded = true }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const rotation = useRef(new Animated.Value(defaultExpanded ? 1 : 0)).current;
  const isOpen = collapsible ? expanded : true;

  const toggle = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const next = !expanded;
    setExpanded(next);
    Animated.spring(rotation, { toValue: next ? 1 : 0, useNativeDriver: true, tension: 200, friction: 15 }).start();
  }, [expanded, rotation]);

  const rotateZ = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  return (
    <View style={styles.section}>
      <Pressable
        disabled={!collapsible}
        onPress={toggle}
        style={({ pressed }) => [styles.headerRow, pressed && collapsible ? styles.headerPressed : null]}
        accessibilityRole={collapsible ? 'button' : undefined}
        accessibilityState={collapsible ? { expanded: isOpen } : undefined}
      >
        {icon ? (
          <View style={styles.iconCircle}>
            <Feather name={icon} size={16} color={colors.text} />
          </View>
        ) : null}
        <View style={styles.headerTextWrap}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {collapsible ? (
          <Animated.View style={{ transform: [{ rotateZ }] }}>
            <Feather name="chevron-down" size={18} color={colors.textMuted} />
          </Animated.View>
        ) : null}
      </Pressable>
      {isOpen ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    section: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 22,
      padding: 18,
      marginBottom: spacing.sm
    },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
    headerPressed: { opacity: 0.6 },
    iconCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center'
    },
    headerTextWrap: { flex: 1 },
    title: { fontFamily: fonts.display, fontSize: 18, letterSpacing: -0.2, color: c.text },
    subtitle: { fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18, color: c.textMuted, marginTop: 1 },
    content: { marginTop: spacing.md }
  });
