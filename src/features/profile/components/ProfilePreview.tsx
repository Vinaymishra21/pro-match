// @ts-nocheck
import { memo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { VerifiedTick } from '../../../components/VerifiedTick';
import { professionTheme } from '../../../theme/professionTheme';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { ThemeColors } from '../../../theme/themes';
import { spacing } from '../../../theme/spacing';
import { fonts } from '../../../theme/typography';

function Row({ label, value, icon, styles, colors }) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Feather name={icon} size={15} color={colors.textMuted} />
        <Text style={styles.rowLabel}>{label}</Text>
      </View>
      <Text style={styles.rowValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function PromptCard({ prompt, answer, styles }) {
  if (!answer) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{prompt}</Text>
      <Text style={styles.promptAnswer}>{answer}</Text>
    </View>
  );
}

// What other people see: the same content as the Discover detail, read-only.
export const ProfilePreview = memo(function ProfilePreview({ form, profession, verified }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const mainPhoto = form.photos?.[0];
  const interests = Array.isArray(form.interests) ? form.interests : [];
  const gallery = Array.isArray(form.photos) ? form.photos.filter(Boolean).slice(1) : [];
  const [previewUrl, setPreviewUrl] = useState('');
  const rowProps = { styles, colors };

  return (
    <View style={styles.root}>
      <View style={styles.heroCard}>
        {mainPhoto ? (
          <Image source={{ uri: mainPhoto }} style={styles.heroImage} contentFit="cover" cachePolicy="memory-disk" transition={180} />
        ) : (
          <View style={styles.heroPlaceholder}>
            <View style={styles.placeholderIcon}>
              <Feather name="camera" size={22} color={colors.textMuted} />
            </View>
            <Text style={styles.heroPlaceholderText}>Add a photo to bring your profile to life</Text>
          </View>
        )}
        <View style={styles.overlay}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>
              {form.name || 'Your Name'}
              {form.age ? `, ${form.age}` : ''}
            </Text>
            {verified ? <VerifiedTick size={18} /> : null}
          </View>
          {profession ? (
            <View style={styles.professionBadge}>
              <View style={[styles.professionDot, { backgroundColor: professionTheme(profession).accent }]} />
              <Text style={styles.professionText}>{profession}</Text>
            </View>
          ) : null}
          {form.headline ? <Text style={styles.headline}>{form.headline}</Text> : null}
        </View>
      </View>

      {form.bio ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>About me</Text>
          <Text style={styles.body}>{form.bio}</Text>
        </View>
      ) : null}

      {form.jobTitle || form.company || form.education ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Work &amp; Education</Text>
          <Row label="Work" value={form.jobTitle} icon="briefcase" {...rowProps} />
          <Row label="Company" value={form.company} icon="home" {...rowProps} />
          <Row label="Education" value={form.education} icon="book" {...rowProps} />
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Details</Text>
        <Row label="Gender" value={form.gender} icon="user" {...rowProps} />
        <Row label="Height" value={form.height} icon="maximize-2" {...rowProps} />
        <Row label="Religion" value={form.religion} icon="sun" {...rowProps} />
        <Row label="Looking for" value={form.lookingFor} icon="heart" {...rowProps} />
        <Row label="Languages" value={(form.languages || []).join(', ')} icon="globe" {...rowProps} />
        <Row label="Location" value={form.location} icon="map-pin" {...rowProps} />
      </View>

      {form.drinking || form.smoking || form.workout || form.pets ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Lifestyle</Text>
          <Row label="Drinking" value={form.drinking} icon="droplet" {...rowProps} />
          <Row label="Smoking" value={form.smoking} icon="wind" {...rowProps} />
          <Row label="Workout" value={form.workout} icon="activity" {...rowProps} />
          <Row label="Pets" value={form.pets} icon="smile" {...rowProps} />
        </View>
      ) : null}

      {interests.length ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Interests</Text>
          <View style={styles.chips}>
            {interests.map((i) => (
              <View key={i} style={styles.chip}>
                <Text style={styles.chipText}>{i}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <PromptCard prompt="Why I chose my profession" answer={form.professionWhy} styles={styles} />
      {form.professionLoveLevel ? (
        <View style={styles.loveCard}>
          <Feather name="heart" size={18} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>How much I love my profession</Text>
            <Text style={styles.loveValue}>{form.professionLoveLevel}</Text>
          </View>
        </View>
      ) : null}
      {(form.customPrompts || []).map((p, i) => (
        <PromptCard key={`${p.prompt}-${i}`} prompt={p.prompt} answer={p.answer} styles={styles} />
      ))}

      {gallery.length ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>More photos</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryRow}>
            {gallery.map((photo) => (
              <Pressable key={photo} onPress={() => setPreviewUrl(photo)} accessibilityRole="imagebutton" accessibilityLabel="Open photo">
                <Image source={{ uri: photo }} style={styles.thumb} contentFit="cover" cachePolicy="memory-disk" transition={180} recyclingKey={photo} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <Modal visible={Boolean(previewUrl)} transparent animationType="fade" onRequestClose={() => setPreviewUrl('')}>
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalClose} onPress={() => setPreviewUrl('')} accessibilityRole="button" accessibilityLabel="Close preview">
            <Feather name="x" size={18} color="#FFFFFF" />
          </Pressable>
          {previewUrl ? <Image source={{ uri: previewUrl }} style={styles.modalImage} contentFit="contain" cachePolicy="memory-disk" /> : null}
        </View>
      </Modal>
    </View>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { gap: spacing.sm },
    heroCard: { backgroundColor: c.card, borderRadius: 24, borderWidth: 1, borderColor: c.border, overflow: 'hidden' },
    heroImage: { width: '100%', height: 380 },
    heroPlaceholder: { height: 220, justifyContent: 'center', alignItems: 'center', backgroundColor: c.surface, paddingHorizontal: spacing.lg },
    placeholderIcon: {
      width: 52,
      height: 52,
      borderRadius: 26,
      borderWidth: 1,
      borderColor: c.borderStrong,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: spacing.sm
    },
    heroPlaceholderText: { fontFamily: fonts.sans, fontSize: 14, color: c.textMuted, textAlign: 'center' },
    overlay: { padding: spacing.lg },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    name: { fontFamily: fonts.displayBold, fontSize: 28, letterSpacing: -0.5, color: c.text, flexShrink: 1 },
    professionBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      alignSelf: 'flex-start',
      marginTop: spacing.xs,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      borderRadius: 999,
      paddingHorizontal: 11,
      paddingVertical: 5
    },
    professionDot: { width: 7, height: 7, borderRadius: 4 },
    professionText: { fontFamily: fonts.sansSemiBold, fontSize: 12, color: c.textDim },
    headline: { fontFamily: fonts.displayItalic, fontSize: 16, lineHeight: 23, color: c.textDim, marginTop: spacing.sm },
    card: { backgroundColor: c.card, borderRadius: 22, borderWidth: 1, borderColor: c.border, padding: spacing.lg },
    cardTitle: { fontFamily: fonts.sansBold, color: c.gold, fontSize: 10.5, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: spacing.sm },
    body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 23, color: c.textDim },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.borderStrong
    },
    rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    rowLabel: { fontFamily: fonts.sans, fontSize: 14, color: c.textMuted },
    rowValue: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: c.text, flexShrink: 1, textAlign: 'right' },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: { borderWidth: 1, borderColor: c.borderStrong, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7 },
    chipText: { fontFamily: fonts.sansMedium, fontSize: 13, color: c.textDim },
    promptAnswer: { fontFamily: fonts.display, color: c.text, fontSize: 20, lineHeight: 28 },
    loveCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
      backgroundColor: c.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.brandBorder,
      padding: spacing.lg
    },
    loveValue: { fontFamily: fonts.display, fontSize: 20, color: c.text },
    galleryRow: { gap: spacing.sm },
    thumb: { width: 130, height: 170, borderRadius: 16 },
    modalBackdrop: { flex: 1, backgroundColor: 'rgba(13,10,16,0.94)', justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
    modalImage: { width: '100%', height: '80%' },
    modalClose: {
      alignSelf: 'flex-end',
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: 'rgba(255,255,255,0.14)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.md
    }
  });
