import React from 'react';
import { Dimensions, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { VerifiedTick } from './VerifiedTick';
import { CloseIcon, HeartIcon, StarIcon } from './icons';
import { lighten, professionTheme } from '../theme/professionTheme';
import { useTheme, useThemedStyles, type ThemeMode } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';
import type { DiscoverProfile } from '../types';

const { height } = Dimensions.get('window');
const SHEET_HEIGHT = height * 0.9;

// Premium profile detail bottom-sheet, opened by tapping a Discover card.
// Photo fades into the sheet base; content is PRISM-tinted to the profession;
// a clean top-right ✕ + grab handle dismiss it (never mixed into the actions),
// and the sticky bar offers Pass · Super Like · Like.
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
  const { colors, mode } = useTheme();
  const styles = useThemedStyles(makeStyles);
  if (!profile) return null;

  const theme = professionTheme(profile.profession);
  const wc = theme.gradient[0]; // "world colour" for chips/accents (readable stop)
  const sheetBg = mode === 'dark' ? '#1C1528' : '#FAF6F0';
  const photos = (profile.photos || []).filter(Boolean);
  const interests = profile.interests || [];
  const languages = profile.languages || [];
  const prompts = (profile.customPrompts || []).filter((p) => p?.answer);

  const lifestyle = [
    profile.drinking ? { icon: '🍷', label: 'Drinks', value: profile.drinking } : null,
    profile.smoking ? { icon: '🚬', label: 'Smokes', value: profile.smoking } : null,
    profile.workout ? { icon: '💪', label: 'Workout', value: profile.workout } : null,
    profile.pets ? { icon: '🐾', label: 'Pets', value: profile.pets } : null
  ].filter(Boolean) as { icon: string; label: string; value: string }[];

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

  const Underline = () => (
    <LinearGradient colors={theme.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.underline} />
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />

      <View style={[styles.sheet, { backgroundColor: sheetBg }]}>
        <View style={styles.handle} />
        <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={10}>
          <CloseIcon size={12} color={mode === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(35,26,47,0.8)'} width={1.6} />
        </Pressable>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 130 }}>
          {/* Hero */}
          <View style={styles.hero}>
            {photos[0] ? (
              <Image source={{ uri: photos[0] }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            ) : (
              <LinearGradient colors={theme.gradient} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <View style={styles.heroEmojiWrap}><Text style={styles.heroEmoji}>{theme.emoji}</Text></View>
              </LinearGradient>
            )}
            <LinearGradient
              colors={['transparent', mode === 'dark' ? 'rgba(28,21,40,0.1)' : 'rgba(30,20,35,0.1)', mode === 'dark' ? 'rgba(28,21,40,0.86)' : 'rgba(30,20,35,0.6)', sheetBg]}
              locations={[0, 0.4, 0.78, 1]}
              style={styles.heroFade}
            />
            <View style={styles.heroInfo}>
              <View style={[styles.chip, { backgroundColor: wc + '2e', borderColor: lighten(wc, 0.3, 0.7), shadowColor: wc }]}>
                <Text style={styles.chipEmoji}>{theme.emoji}</Text>
                <Text style={[styles.chipText, { color: lighten(wc, 0.55) }]} numberOfLines={1}>{profile.profession}</Text>
              </View>
              <View style={styles.nameRow}>
                <Text style={styles.name}>{profile.name}{profile.age ? `, ${profile.age}` : ''}</Text>
                {profile.professionVerified ? <VerifiedTick size={20} /> : null}
              </View>
              {profile.headline ? <Text style={styles.headline}>{profile.headline}</Text> : null}
              <View style={styles.locRow}>
                {profile.location ? <Text style={styles.loc}>📍 {profile.location}</Text> : <View />}
                {photos.length > 1 ? (
                  <View style={styles.countPill}><Text style={styles.countText}>📷 {photos.length}</Text></View>
                ) : null}
              </View>
            </View>
          </View>

          {/* Sections */}
          <View style={styles.body}>
            {profile.bio ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>About</Text>
                <Underline />
                <Text style={styles.about}>{profile.bio}</Text>
              </View>
            ) : null}

            {vitals.length ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Vitals</Text>
                <Underline />
                <View style={styles.rows}>
                  {vitals.map((v) => (
                    <View key={v.label} style={styles.row}>
                      <Text style={styles.rowLabel}>{v.label}</Text>
                      <Text style={styles.rowValue} numberOfLines={1}>{v.value}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {work.length ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Work & Education</Text>
                <Underline />
                <View style={styles.rows}>
                  {work.map((v) => (
                    <View key={v.label} style={styles.row}>
                      <Text style={styles.rowLabel}>{v.label}</Text>
                      <Text style={styles.rowValue} numberOfLines={1}>{v.value}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {lifestyle.length ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Lifestyle</Text>
                <Underline />
                <View style={styles.tileGrid}>
                  {lifestyle.map((l) => (
                    <View key={l.label} style={styles.tile}>
                      <Text style={styles.tileEmoji}>{l.icon}</Text>
                      <Text style={styles.tileValue} numberOfLines={1}>{l.value}</Text>
                      <Text style={styles.tileLabel}>{l.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {interests.length ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Interests</Text>
                <Underline />
                <View style={styles.chipWrap}>
                  {interests.map((it, i) => {
                    const tinted = i % 3 === 0;
                    return (
                      <View
                        key={it}
                        style={[styles.interest, tinted ? { backgroundColor: wc + '24', borderColor: wc + '80' } : null]}
                      >
                        <Text style={[styles.interestText, tinted ? { color: wc } : null]}>{it}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {prompts.length ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Prompts</Text>
                <Underline />
                <View style={{ gap: 12 }}>
                  {prompts.map((p, i) => (
                    <View key={`${p.prompt}-${i}`} style={styles.promptCard}>
                      <LinearGradient colors={theme.gradient} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.promptBar} />
                      <Text style={styles.promptQ}>{p.prompt}</Text>
                      <Text style={styles.promptA}>{p.answer}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {profile.vouches?.length ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>Friends say</Text>
                <Underline />
                <View style={{ gap: 12 }}>
                  {profile.vouches.map((v, i) => (
                    <View key={`${v.friendName}-${i}`} style={styles.promptCard}>
                      <Text style={styles.promptQ}>{v.prompt}</Text>
                      <Text style={styles.promptA}>“{v.answer}”</Text>
                      <Text style={[styles.promptQ, { marginTop: 8 }]}>
                        — {v.friendName}
                        {v.relation ? `, ${v.relation.toLowerCase()}` : ''}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {photos.length > 1 ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>More photos</Text>
                <Underline />
                <View style={{ gap: 10 }}>
                  {photos.slice(1).map((ph, i) => (
                    <Image key={i} source={{ uri: ph }} style={styles.galleryImg} resizeMode="cover" />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        </ScrollView>

        {/* Sticky action bar — fades content beneath it, then Pass · Super · Like */}
        <LinearGradient colors={['transparent', sheetBg]} style={styles.actionFade} pointerEvents="none" />
        <View style={styles.actionsRow}>
          <Pressable style={styles.passBtn} onPress={() => act(onPass)}>
            <CloseIcon size={17} color={mode === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(35,26,47,0.8)'} />
          </Pressable>
          {onSuperLike ? (
            <Pressable onPress={() => act(onSuperLike)}>
              <LinearGradient colors={colors.goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.superBtn}>
                <StarIcon size={20} color="#fff" />
              </LinearGradient>
            </Pressable>
          ) : null}
          <Pressable onPress={() => act(onLike)}>
            <LinearGradient colors={theme.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.likeBtn, { shadowColor: wc }]}>
              <HeartIcon size={26} color="#fff" />
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: ThemeColors, mode: ThemeMode) =>
  StyleSheet.create({
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: mode === 'dark' ? 'rgba(8,6,17,0.6)' : 'rgba(35,26,47,0.3)' },
    sheet: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: SHEET_HEIGHT,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      overflow: 'hidden'
    },
    handle: {
      position: 'absolute',
      top: 10,
      alignSelf: 'center',
      width: 44,
      height: 5,
      borderRadius: 999,
      backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.4)' : 'rgba(35,26,47,0.35)',
      zIndex: 6
    },
    closeBtn: {
      position: 'absolute',
      top: 16,
      right: 16,
      width: 34,
      height: 34,
      borderRadius: 999,
      backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.09)' : 'rgba(35,26,47,0.06)',
      borderWidth: 1,
      borderColor: mode === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(35,26,47,0.14)',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 6
    },
    hero: { height: 440 },
    heroEmojiWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    heroEmoji: { fontSize: 110, opacity: 0.55 },
    heroFade: { position: 'absolute', left: 0, right: 0, bottom: -1, height: '64%' },
    heroInfo: { position: 'absolute', left: 0, right: 0, bottom: 6, paddingHorizontal: 22, gap: 8 },
    chip: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 13,
      paddingVertical: 5,
      borderRadius: 999,
      borderWidth: 1,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.5,
      shadowRadius: 14
    },
    chipEmoji: { fontSize: 12 },
    chipText: { fontFamily: fonts.sansBold, fontSize: 12.5, fontWeight: '700', letterSpacing: 0.3 },
    nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: 9 },
    name: { fontFamily: fonts.displayBold, fontSize: 36, color: '#FFFFFF', letterSpacing: -1, textShadowColor: 'rgba(20,12,28,0.4)', textShadowRadius: 12 },
    headline: { fontFamily: fonts.sans, fontSize: 15, color: 'rgba(255,255,255,0.82)', lineHeight: 21, textShadowColor: 'rgba(20,12,28,0.4)', textShadowRadius: 8 },
    locRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    loc: { fontFamily: fonts.sans, fontSize: 12, color: 'rgba(255,255,255,0.75)', textShadowColor: 'rgba(20,12,28,0.4)', textShadowRadius: 8 },
    countPill: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: 'rgba(255,255,255,0.14)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.28)'
    },
    countText: { fontFamily: fonts.sansMedium, fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.9)' },
    body: { paddingHorizontal: 22, paddingTop: 26, gap: 30 },
    section: { gap: 12 },
    sectionLabel: { fontFamily: fonts.sansBold, fontSize: 11, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase', color: c.textMuted },
    underline: { width: 28, height: 2, borderRadius: 2, marginTop: -6 },
    about: { fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 22, color: c.textMuted },
    rows: { gap: 11 },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    rowLabel: { fontFamily: fonts.sans, fontSize: 13.5, color: c.textMuted },
    rowValue: { fontFamily: fonts.sansMedium, fontSize: 13.5, color: c.text, flexShrink: 1, textAlign: 'right' },
    tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tile: {
      width: '47.8%',
      gap: 3,
      paddingHorizontal: 15,
      paddingVertical: 13,
      borderRadius: 16,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border
    },
    tileEmoji: { fontSize: 16 },
    tileValue: { fontFamily: fonts.sansMedium, fontSize: 13, fontWeight: '600', color: c.text },
    tileLabel: { fontFamily: fonts.sans, fontSize: 10.5, letterSpacing: 0.8, textTransform: 'uppercase', color: c.textMuted },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    interest: {
      paddingHorizontal: 13,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border
    },
    interestText: { fontFamily: fonts.sansMedium, fontSize: 12.5, color: c.textMuted },
    promptCard: {
      position: 'relative',
      paddingVertical: 20,
      paddingLeft: 22,
      paddingRight: 22,
      borderRadius: 20,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden'
    },
    promptBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3 },
    promptQ: { fontFamily: fonts.sansBold, fontSize: 11.5, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: c.textMuted, marginBottom: 10 },
    promptA: { fontFamily: fonts.display, fontSize: 22, color: c.text, lineHeight: 30, letterSpacing: -0.3 },
    galleryImg: { width: '100%', height: 260, borderRadius: 18, backgroundColor: c.surface },
    actionFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 128 },
    actionsRow: { position: 'absolute', left: 0, right: 0, bottom: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
    passBtn: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surfaceStrong,
      borderWidth: 1,
      borderColor: c.border
    },
    superBtn: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#F59E0B',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.32,
      shadowRadius: 22
    },
    likeBtn: {
      width: 68,
      height: 68,
      borderRadius: 34,
      alignItems: 'center',
      justifyContent: 'center',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.4,
      shadowRadius: 24
    }
  });
