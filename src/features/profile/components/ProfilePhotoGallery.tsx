// @ts-nocheck
import { memo, useMemo, useRef, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, Alert, Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { uploadPhoto } from '../../../services/apiService';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { ThemeColors } from '../../../theme/themes';
import { spacing } from '../../../theme/spacing';
import { fonts } from '../../../theme/typography';

const MAX_PHOTOS = 6;
const MIN_PHOTOS = 2;

function PhotoTile({ photo, index, selected, isHero, uploading, onPress, onLongPress, onRemove }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const scale = useRef(new Animated.Value(1)).current;

  function handlePressIn() {
    Animated.spring(scale, {
      toValue: 0.95,
      useNativeDriver: true,
      tension: 300,
      friction: 10
    }).start();
  }

  function handlePressOut() {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      tension: 200,
      friction: 8
    }).start();
  }

  return (
    <Animated.View
      style={[
        isHero ? styles.heroTileWrap : styles.tileWrap,
        !isHero && (index - 1) % 3 !== 2 ? styles.tileGap : null,
        { transform: [{ scale }] }
      ]}
    >
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={uploading}
        style={[
          isHero ? styles.heroTile : styles.tile,
          selected ? styles.tileSelected : null
        ]}
      >
        {uploading ? (
          <View style={styles.uploadingOverlay}>
            <ActivityIndicator color={colors.text} />
            <Text style={styles.uploadingText}>Uploading…</Text>
          </View>
        ) : photo ? (
          <>
            <Image source={{ uri: photo }} style={styles.image} contentFit="cover" cachePolicy="memory-disk" transition={180} recyclingKey={photo} />
            {isHero && (
              <View style={styles.heroBadge}>
                <Text style={styles.heroBadgeText}>Main photo</Text>
              </View>
            )}
            {selected && (
              <View style={styles.selectedOverlay}>
                <View style={styles.selectedDot}>
                  <Feather name="check" size={11} color={colors.onInk} />
                </View>
              </View>
            )}
          </>
        ) : (
          <View style={styles.emptySlot}>
            <View style={styles.plusCircle}>
              <Feather name="plus" size={isHero ? 20 : 16} color={colors.text} />
            </View>
            <Text style={styles.slotLabel}>{isHero ? 'Main photo' : `Photo ${index + 1}`}</Text>
          </View>
        )}
      </Pressable>

      {/* Remove (×) badge — only on filled tiles, not while uploading. */}
      {photo && !uploading ? (
        <Pressable style={styles.removeBadge} onPress={onRemove} hitSlop={10} accessibilityRole="button" accessibilityLabel="Remove photo">
          <Feather name="x" size={14} color="#FFFFFF" />
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

export const ProfilePhotoGallery = memo(function ProfilePhotoGallery({
  photos = [],
  onChange,
  token
}: {
  photos?: string[];
  onChange: (next: string[]) => void;
  token?: string | null;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const normalized = useMemo(() => {
    const copy = [...photos];
    while (copy.length < MAX_PHOTOS) {
      copy.push('');
    }
    return copy.slice(0, MAX_PHOTOS);
  }, [photos]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadingIndex, setUploadingIndex] = useState(-1);

  async function pickPhoto(index) {
    try {
      setSelectedIndex(index);
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Please allow photo access to upload profile pictures.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        quality: 0.8,
        // No forced crop: Android's built-in crop step was trapping users (no
        // clear "done", couldn't proceed). We use the full image and display it
        // with resizeMode="cover", so cropping isn't needed.
        allowsEditing: false
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const selected = result.assets[0];
      if (!selected?.uri) {
        Alert.alert('Upload failed', 'Could not read selected image. Please try another photo.');
        return;
      }

      // Upload to the backend and store the hosted URL (not the local file:// URI,
      // which is device-only and won't be visible to other users).
      let storedUri = selected.uri;
      if (token) {
        try {
          setUploadingIndex(index);
          const { url } = await uploadPhoto(selected.uri, token);
          storedUri = url;
        } catch (uploadError) {
          Alert.alert('Upload failed', uploadError?.message || 'Could not upload image. Please try again.');
          return;
        } finally {
          setUploadingIndex(-1);
        }
      }

      // Keep the photo in the slot the user chose — don't auto-reorder, which
      // used to yank every new upload into the Main slot and clobber manual order.
      const next = [...normalized];
      next[index] = storedUri;
      onChange(next.filter(Boolean));
      setSelectedIndex(index);
    } catch (error) {
      setUploadingIndex(-1);
      Alert.alert('Upload failed', error?.message || 'Unable to open gallery right now.');
    }
  }

  function removePhoto(index) {
    const filledCount = normalized.filter(Boolean).length;
    if (filledCount <= MIN_PHOTOS) {
      Alert.alert(
        'Keep at least 2 photos',
        `A profile needs a minimum of ${MIN_PHOTOS} photos. Add another before removing this one.`
      );
      return;
    }

    Alert.alert('Remove photo?', 'This photo will be removed from your profile.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          const next = [...normalized];
          next[index] = '';
          onChange(next.filter(Boolean));
          setSelectedIndex(0);
        }
      }
    ]);
  }

  function moveSelected(direction) {
    const target = selectedIndex + direction;
    if (target < 0 || target >= MAX_PHOTOS) {
      return;
    }

    const next = [...normalized];
    [next[selectedIndex], next[target]] = [next[target], next[selectedIndex]];
    onChange(next.filter(Boolean));
    setSelectedIndex(target);
  }

  function handleTilePress(index) {
    if (index === selectedIndex || !normalized[index]) {
      pickPhoto(index);
      return;
    }

    setSelectedIndex(index);
  }

  const heroPhoto = normalized[0];
  const restPhotos = normalized.slice(1);
  const filledCount = normalized.filter(Boolean).length;

  return (
    <View>
      <PhotoTile
        photo={heroPhoto}
        index={0}
        selected={selectedIndex === 0}
        isHero
        uploading={uploadingIndex === 0}
        onPress={() => handleTilePress(0)}
        onLongPress={() => { if (heroPhoto) setPreviewUrl(heroPhoto); }}
        onRemove={() => removePhoto(0)}
      />

      <View style={styles.grid}>
        {restPhotos.map((photo, i) => {
          const realIndex = i + 1;
          return (
            <PhotoTile
              key={`photo-slot-${realIndex + 1}`}
              photo={photo}
              index={realIndex}
              selected={realIndex === selectedIndex}
              isHero={false}
              uploading={uploadingIndex === realIndex}
              onPress={() => handleTilePress(realIndex)}
              onLongPress={() => { if (photo) setPreviewUrl(photo); }}
              onRemove={() => removePhoto(realIndex)}
            />
          );
        })}
      </View>

      <View style={styles.countRow}>
        <Text style={styles.helperText}>Tap to select · long-press to preview · tap × to remove</Text>
        <View style={[styles.countPill, filledCount < MIN_PHOTOS && styles.countPillWarn]}>
          {filledCount >= MIN_PHOTOS ? <Feather name="check" size={12} color={colors.success} /> : null}
          <Text style={[styles.countText, filledCount < MIN_PHOTOS && styles.countTextWarn]}>
            {filledCount}/{MAX_PHOTOS} · min {MIN_PHOTOS}
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        {[
          { icon: 'image', label: normalized[selectedIndex] ? 'Replace' : 'Add photo', onPress: () => pickPhoto(selectedIndex) },
          { icon: 'arrow-left', label: 'Move left', onPress: () => moveSelected(-1) },
          { icon: 'arrow-right', label: 'Move right', onPress: () => moveSelected(1) }
        ].map((a) => (
          <Pressable
            key={a.icon}
            style={({ pressed }) => [styles.actionPill, pressed ? styles.actionPillPressed : null]}
            onPress={a.onPress}
            accessibilityRole="button"
            accessibilityLabel={a.label}
          >
            <Feather name={a.icon} size={14} color={colors.text} />
            <Text style={styles.actionText}>{a.label}</Text>
          </Pressable>
        ))}
      </View>

      <Modal visible={Boolean(previewUrl)} animationType="fade" transparent onRequestClose={() => setPreviewUrl('')}>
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
    heroTileWrap: { marginBottom: spacing.xs },
    heroTile: {
      width: '100%',
      aspectRatio: 0.85,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      overflow: 'hidden'
    },
    tileWrap: { width: '31.5%', marginBottom: spacing.xs },
    tileGap: { marginRight: '2.75%' },
    tile: {
      width: '100%',
      aspectRatio: 0.78,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      overflow: 'hidden'
    },
    tileSelected: { borderColor: c.ink, borderWidth: 1.5 },
    image: { width: '100%', height: '100%' },
    heroBadge: {
      position: 'absolute',
      bottom: spacing.sm,
      left: spacing.sm,
      backgroundColor: 'rgba(13,10,16,0.55)',
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4
    },
    heroBadgeText: { color: '#FFFFFF', fontFamily: fonts.sansSemiBold, fontSize: 11.5, letterSpacing: 0.3 },
    selectedOverlay: { position: 'absolute', top: spacing.xs, left: spacing.xs },
    selectedDot: {
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: c.ink,
      borderWidth: 1.5,
      borderColor: c.onInk,
      alignItems: 'center',
      justifyContent: 'center'
    },
    emptySlot: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    uploadingOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 6 },
    uploadingText: { fontFamily: fonts.sansMedium, color: c.textMuted, fontSize: 11 },
    plusCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.borderStrong,
      backgroundColor: c.card,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 6
    },
    slotLabel: { fontFamily: fonts.sansMedium, color: c.textMuted, fontSize: 11, textAlign: 'center' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.xs },
    helperText: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 11.5, lineHeight: 16, flex: 1 },
    countRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.sm,
      marginTop: spacing.xs,
      marginBottom: spacing.sm
    },
    countPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderWidth: 1,
      borderColor: c.border
    },
    countPillWarn: { borderColor: c.brandBorder },
    countText: { fontFamily: fonts.sansSemiBold, fontSize: 11, color: c.textDim },
    countTextWarn: { color: c.brandText },
    removeBadge: {
      position: 'absolute',
      top: 6,
      right: 6,
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: 'rgba(13,10,16,0.62)',
      alignItems: 'center',
      justifyContent: 'center'
    },
    actionsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, marginBottom: spacing.xs },
    actionPill: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: 40,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.borderStrong
    },
    actionPillPressed: { backgroundColor: c.surface },
    actionText: { fontFamily: fonts.sansSemiBold, color: c.text, fontSize: 12.5 },
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(13,10,16,0.94)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.lg
    },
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
