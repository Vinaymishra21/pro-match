import React from 'react';
import { Dimensions, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { DeckActionButton } from './icons';
import { professionTheme } from '../theme/professionTheme';
import { useTheme, useThemedStyles, type ThemeMode } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';
import type { DiscoverProfile } from '../types';
import type { FeatherName } from './GradientButton';

const { height } = Dimensions.get('window');
const SHEET_HEIGHT = height * 0.92;

// Editorial profile sheet, opened by tapping a Discover card: a full-bleed
// portrait that melts into the page, then quiet sections — champagne kickers,
// hairlines, serif answers — and a sticky Pass · Super Like · Like bar.
export function ProfileDetailModal({
  profile,
  visible,
  onClose,
  onLike,
  onPass,
  onSuperLike
}: {
  profile: DiscoverProfile | null;
  visible: boolean;
  onClose: () => void;
  onLike: () => void;
  onPass: () => void;
  onSuperLike?: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  if (!profile) return null;

  const theme = professionTheme(profile.profession);
  const photos = (profile.photos || []).filter(Boolean);
  const interests = profile.interests || [];
  const languages = profile.languages || [];
  const prompts = (profile.customPrompts || []).filter((p) => p?.answer);

  const lifestyle = [
    profile.drinking ? { icon: 'droplet', label: 'Drinks', value: profile.drinking } : null,
    profile.smoking ? { icon: 'wind', label: 'Smokes', value: profile.smoking } : null,
    profile.workout ? { icon: 'activity', label: 'Workout', value: profile.workout } : null,
    profile.pets ? { icon: 'feather', label: 'Pets', value: profile.pets } : null
  ].filter(Boolean) as { icon: FeatherName; label: string; value: string }[];

  const vitals = [
    profile.gender ? { label: 'Gender', value: profile.gender } : null,
    profile.height ? { label: 'Height', value: profile.height } : null,
    profile.religion ? { label: 'Religion', value: profile.religion } : null,
    profile.lookingFor ? { label: 'Looking for', value: profile.lookingFor } : null,
    languages.length ? { label: 'Languages', value: languages.join(' · ') } : null
  ].filter(Boolean) as { label: string; value: string }[];

  const work = [
    profile.jobTitle ? { label: 'Role', value: profile.jobTitle } : null,
    profile.company ? { label: 'Company', value: profile.company } : null,
    profile.education ? { label: 'Education', value: profile.education } : null
  ].filter(Boolean) as { label: string; value: string }[];

  // Close first, then run the swipe action so the card animates behind us.
  const act = (fn: () => void) => {
    onClose();
    fn();
  };

  const Section = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <View style={styles.section}>
      <Text style={styles.kicker}>{label}</Text>
      {children}
    </View>
  );

  const Rows = ({ items }: { items: { label: string; value: string }[] }) => (
    <View>
      {items.map((v, i) => (
        <View key={v.label} style={[styles.row, i > 0 && styles.rowRule]}>
          <Text style={styles.rowLabel}>{v.label}</Text>
          <Text style={styles.rowValue} numberOfLines={1}>{v.value}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close profile" />

      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Pressable
          style={styles.closeBtn}
          onPress={onClose}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Close profile"
        >
          <Feather name="x" size={18} color="#FFFFFF" />
        </Pressable>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 140 }}>
          {/* Hero */}
          <View style={styles.hero}>
            {photos[0] ? (
              <Image
                source={{ uri: photos[0] }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={180}
              />
            ) : (
              <LinearGradient colors={theme.gradient} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <View style={styles.heroEmojiWrap}><Text style={styles.heroEmoji}>{theme.emoji}</Text></View>
              </LinearGradient>
            )}
            <LinearGradient
              colors={['rgba(14,10,18,0)', 'rgba(14,10,18,0.45)', 'rgba(14,10,18,0.82)']}
              locations={[0, 0.55, 1]}
              style={styles.heroFade}
            />
            <View style={styles.heroInfo}>
              <View style={styles.metaRow}>
                <View style={[styles.metaDot, { backgroundColor: theme.accent }]} />
                <Text style={styles.heroKicker} numberOfLines={1}>{profile.profession}</Text>
                {profile.professionVerified ? (
                  <>
                    <Text style={styles.heroSep}>·</Text>
                    <Feather name="check-circle" size={12} color="rgba(255,255,255,0.86)" />
                    <Text style={styles.heroKicker}>Verified</Text>
                  </>
                ) : null}
              </View>
              <Text style={styles.name}>
                {profile.name}
                {profile.age ? <Text style={styles.age}>{`  ${profile.age}`}</Text> : null}
              </Text>
              {profile.headline ? <Text style={styles.headline}>{profile.headline}</Text> : null}
              <View style={styles.locRow}>
                {profile.location ? (
                  <View style={styles.inline}>
                    <Feather name="map-pin" size={12} color="rgba(255,255,255,0.72)" />
                    <Text style={styles.loc}>{profile.location}</Text>
                  </View>
                ) : <View />}
                {photos.length > 1 ? (
                  <View style={styles.inline}>
                    <Feather name="image" size={12} color="rgba(255,255,255,0.72)" />
                    <Text style={styles.loc}>{photos.length}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          {/* Sections */}
          <View style={styles.body}>
            {profile.bio ? (
              <Section label="About">
                <Text style={styles.about}>{profile.bio}</Text>
              </Section>
            ) : null}

            {prompts.length ? (
              <Section label="In their words">
                <View style={{ gap: 12 }}>
                  {prompts.map((p, i) => (
                    <View key={`${p.prompt}-${i}`} style={styles.card}>
                      <Text style={styles.cardQ}>{p.prompt}</Text>
                      <Text style={styles.cardA}>{p.answer}</Text>
                    </View>
                  ))}
                </View>
              </Section>
            ) : null}

            {profile.vouches?.length ? (
              <Section label="Friends say">
                <View style={{ gap: 12 }}>
                  {profile.vouches.map((v, i) => (
                    <View key={`${v.friendName}-${i}`} style={[styles.card, styles.vouchCard]}>
                      <Text style={styles.quoteMark}>“</Text>
                      <Text style={styles.cardQ}>{v.prompt}</Text>
                      <Text style={styles.vouchA}>{v.answer}</Text>
                      <View style={styles.vouchBy}>
                        <View style={styles.vouchRule} />
                        <Text style={styles.vouchName}>
                          {v.friendName}
                          {v.relation ? <Text style={styles.vouchRel}>{`, ${v.relation.toLowerCase()}`}</Text> : null}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </Section>
            ) : null}

            {vitals.length ? (
              <Section label="Vitals">
                <Rows items={vitals} />
              </Section>
            ) : null}

            {work.length ? (
              <Section label="Work & education">
                <Rows items={work} />
              </Section>
            ) : null}

            {lifestyle.length ? (
              <Section label="Lifestyle">
                <View style={styles.tileGrid}>
                  {lifestyle.map((l) => (
                    <View key={l.label} style={styles.tile}>
                      <Feather name={l.icon} size={16} color={colors.textMuted} />
                      <Text style={styles.tileValue} numberOfLines={1}>{l.value}</Text>
                      <Text style={styles.tileLabel}>{l.label}</Text>
                    </View>
                  ))}
                </View>
              </Section>
            ) : null}

            {interests.length ? (
              <Section label="Interests">
                <View style={styles.chipWrap}>
                  {interests.map((it) => (
                    <View key={it} style={styles.interest}>
                      <Text style={styles.interestText}>{it}</Text>
                    </View>
                  ))}
                </View>
              </Section>
            ) : null}

            {photos.length > 1 ? (
              <Section label="More photos">
                <View style={{ gap: 10 }}>
                  {photos.slice(1).map((ph, i) => (
                    <Image
                      key={ph + i}
                      source={{ uri: ph }}
                      style={styles.galleryImg}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      transition={180}
                    />
                  ))}
                </View>
              </Section>
            ) : null}
          </View>
        </ScrollView>

        {/* Sticky action bar — fades content beneath it, then Pass · Super · Like */}
        <LinearGradient colors={[colors.bg + '00', colors.bg]} locations={[0, 0.55]} style={styles.actionFade} pointerEvents="none" />
        <View style={styles.actionsRow}>
          <DeckActionButton kind="pass" onPress={() => act(onPass)} />
          {onSuperLike ? <DeckActionButton kind="super" onPress={() => act(onSuperLike)} /> : null}
          <DeckActionButton kind="like" onPress={() => act(onLike)} />
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: ThemeColors, mode: ThemeMode) =>
  StyleSheet.create({
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: mode === 'dark' ? 'rgba(8,6,12,0.6)' : 'rgba(26,20,32,0.32)' },
    sheet: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: SHEET_HEIGHT,
      backgroundColor: c.bg,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      overflow: 'hidden'
    },
    handle: {
      position: 'absolute',
      top: 10,
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: 999,
      backgroundColor: 'rgba(255,255,255,0.7)',
      zIndex: 6
    },
    // Sits on the photo — a smoked-glass disc, white in both modes.
    closeBtn: {
      position: 'absolute',
      top: 16,
      right: 16,
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: 'rgba(14,10,18,0.48)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.24)',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 6
    },
    hero: { height: Math.min(500, height * 0.58), backgroundColor: c.card },
    heroEmojiWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    heroEmoji: { fontSize: 110, opacity: 0.5 },
    heroFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '60%' },
    heroInfo: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, paddingBottom: 22 },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    metaDot: { width: 6, height: 6, borderRadius: 3, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
    heroKicker: {
      fontFamily: fonts.sansBold,
      fontSize: 10.5,
      letterSpacing: 1.4,
      textTransform: 'uppercase',
      color: 'rgba(255,255,255,0.86)',
      flexShrink: 1
    },
    heroSep: { color: 'rgba(255,255,255,0.5)', fontSize: 12 },
    name: { fontFamily: fonts.displayBold, fontSize: 36, lineHeight: 44, color: '#FFFFFF', letterSpacing: -0.9, marginTop: 6 },
    age: { fontFamily: fonts.displayItalic, fontSize: 30, color: 'rgba(255,255,255,0.82)' },
    headline: { fontFamily: fonts.sans, fontSize: 15, color: 'rgba(255,255,255,0.84)', lineHeight: 22, marginTop: 2 },
    locRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    loc: { fontFamily: fonts.sansMedium, fontSize: 12.5, color: 'rgba(255,255,255,0.72)' },
    body: { paddingHorizontal: 24, paddingTop: 8 },
    section: { paddingTop: 26, paddingBottom: 2, borderTopWidth: 0, gap: 14 },
    kicker: {
      fontFamily: fonts.sansBold,
      fontSize: 10.5,
      letterSpacing: 1.6,
      textTransform: 'uppercase',
      color: c.gold,
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderBottomColor: c.border
    },
    about: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 23, color: c.textDim },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 11 },
    rowRule: { borderTopWidth: 1, borderTopColor: c.border },
    rowLabel: { fontFamily: fonts.sans, fontSize: 14, color: c.textMuted },
    rowValue: { fontFamily: fonts.sansMedium, fontSize: 14, color: c.text, flexShrink: 1, textAlign: 'right' },
    tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tile: {
      width: '48%',
      flexGrow: 1,
      gap: 4,
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderRadius: 18,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border
    },
    tileValue: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: c.text, marginTop: 4 },
    tileLabel: { fontFamily: fonts.sansBold, fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase', color: c.textMuted },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    interest: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.borderStrong
    },
    interestText: { fontFamily: fonts.sansMedium, fontSize: 13, color: c.textDim },
    card: {
      padding: 20,
      borderRadius: 22,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border
    },
    cardQ: { fontFamily: fonts.sansSemiBold, fontSize: 13, color: c.textMuted, marginBottom: 8 },
    cardA: { fontFamily: fonts.display, fontSize: 21, color: c.text, lineHeight: 29, letterSpacing: -0.3 },
    vouchCard: { borderColor: c.champagneLine, paddingTop: 16 },
    quoteMark: { fontFamily: fonts.displayBold, fontSize: 44, lineHeight: 44, color: c.primary, marginBottom: -6 },
    vouchA: { fontFamily: fonts.displayItalic, fontSize: 20, color: c.text, lineHeight: 28 },
    vouchBy: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
    vouchRule: { width: 18, height: 1, backgroundColor: c.gold },
    vouchName: { fontFamily: fonts.sansSemiBold, fontSize: 13, color: c.text },
    vouchRel: { fontFamily: fonts.sans, color: c.textMuted },
    galleryImg: { width: '100%', height: 300, borderRadius: 20, backgroundColor: c.surface },
    actionFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 140 },
    actionsRow: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: spacing.xl,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 22
    }
  });
