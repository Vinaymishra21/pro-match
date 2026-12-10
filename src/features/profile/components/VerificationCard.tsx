import { memo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { GradientButton } from '../../../components/GradientButton';
import { VerifiedTick } from '../../../components/VerifiedTick';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../../hooks/useAuth';
import { requestProfessionVerification, uploadPhoto } from '../../../services/apiService';
import { worldVerifyMethod } from '../../../constants/professions';
import { ApiError } from '../../../services/apiClient';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { ThemeColors } from '../../../theme/themes';
import { fonts } from '../../../theme/typography';
import { spacing } from '../../../theme/spacing';
import { typography } from '../../../theme/typography';

// Profession verification is the trust anchor of the app's USP. The badge is
// granted only after an admin reviews EVIDENCE (a LinkedIn profile and/or an
// uploaded proof document). This card requests it and reflects the state
// (none / pending / verified).
export const VerificationCard = memo(function VerificationCard({ profession }: { profession?: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { user, token, updateLocalUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [linkedin, setLinkedin] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [selfieUrl, setSelfieUrl] = useState('');
  const [note, setNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  // Work worlds verify with LinkedIn/ID; identity worlds (homemaker, unemployed,
  // retired, other) verify with a selfie an admin reviews against the photos.
  const method = worldVerifyMethod(profession);
  const verified = Boolean(user?.professionVerified);
  const pending = !verified && user?.verificationStatus === 'pending';
  const canSubmit = method === 'identity' ? Boolean(selfieUrl) : Boolean(linkedin.trim() || documentUrl);

  function startVerify() {
    if (!profession) {
      Alert.alert('Set your profession first', 'Choose your profession before verifying it.');
      return;
    }
    setLinkedin('');
    setDocumentUrl('');
    setSelfieUrl('');
    setNote('');
    setOpen(true);
  }

  async function pickSelfie() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Camera needed', 'Allow camera access to take a verification selfie.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ cameraType: ImagePicker.CameraType.front, quality: 0.8 });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      if (!asset?.uri) return;
      if (!token) {
        setSelfieUrl(asset.uri); // offline/dev: keep local uri
        return;
      }
      setUploading(true);
      const { url } = await uploadPhoto(asset.uri, token);
      setSelfieUrl(url);
    } catch (err) {
      Alert.alert('Camera failed', (err as Error)?.message || 'Could not take selfie.');
    } finally {
      setUploading(false);
    }
  }

  async function pickDocument() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Allow photo access to upload your proof document.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.8 });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      if (!asset?.uri) return;
      if (!token) {
        setDocumentUrl(asset.uri); // offline/dev: keep local uri
        return;
      }
      setUploading(true);
      const { url } = await uploadPhoto(asset.uri, token);
      setDocumentUrl(url);
    } catch (err) {
      Alert.alert('Upload failed', (err as Error)?.message || 'Could not upload document.');
    } finally {
      setUploading(false);
    }
  }

  async function submit() {
    if (!canSubmit) return;
    try {
      setBusy(true);
      if (!token) {
        await updateLocalUser({ ...(user || {}), verificationStatus: 'pending' });
      } else {
        const res = await requestProfessionVerification(token, {
          linkedinUrl: linkedin.trim(),
          documentUrl,
          selfieUrl,
          note: note.trim()
        });
        await updateLocalUser(res.user);
      }
      setOpen(false);
      Alert.alert('Request submitted', 'Your profession is under review. You’ll get the verified badge once approved.');
    } catch (err) {
      const e = err as ApiError;
      Alert.alert('Could not submit', e?.message || 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  // ————— Verified: blue tick badge —————
  if (verified) {
    return (
      <View style={[styles.card, styles.row]}>
        <View style={styles.iconCircle}>
          <VerifiedTick size={22} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title}>Verified {profession}</Text>
          <Text style={styles.sub}>Your profession is verified. People trust the blue tick.</Text>
        </View>
      </View>
    );
  }

  // ————— Pending review —————
  if (pending) {
    return (
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.iconCircle}>
            <Feather name="clock" size={18} color={colors.gold} />
          </View>
          <View style={styles.textWrap}>
            <Text style={styles.title}>Verification under review</Text>
            <Text style={styles.sub}>We’re reviewing your {profession} evidence. You’ll get the blue tick once approved.</Text>
          </View>
        </View>
      </View>
    );
  }

  // ————— Not verified: CTA + evidence modal —————
  return (
    <>
      <View style={styles.card}>
        <View style={[styles.row, { marginBottom: spacing.md }]}>
          <View style={styles.iconCircle}>
            <Feather name="shield" size={18} color={colors.gold} />
          </View>
          <View style={styles.textWrap}>
            <Text style={styles.title}>Get the verified badge</Text>
            <Text style={styles.sub}>
              {method === 'identity'
                ? 'Confirm it’s really you with a quick selfie. Verified profiles stand out.'
                : 'Prove your profession with LinkedIn or a document. Verified profiles stand out.'}
            </Text>
          </View>
        </View>
        <GradientButton title="Request verification" icon="shield" size="md" onPress={startVerify} />
      </View>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handle} />
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.sheetTitle}>Verify your profession</Text>
              <Text style={styles.sheetSub}>
                {method === 'identity'
                  ? 'Take a quick selfie so our team can confirm you’re a real person. It’s only used for verification.'
                  : 'Add at least one — your LinkedIn profile or a proof document (work ID, license, degree). Our team reviews every request.'}
              </Text>

              {method === 'identity' ? (
                <>
                  <Text style={styles.label}>Verification selfie</Text>
                  <Text style={styles.hint}>Face clearly visible, good light — we compare it to your profile photos.</Text>
                  {selfieUrl ? (
                    <View style={styles.docPreviewWrap}>
                      <Image source={{ uri: selfieUrl }} style={styles.docPreview} contentFit="cover" cachePolicy="memory-disk" transition={180} />
                      <Pressable style={styles.docReplace} onPress={pickSelfie} disabled={uploading}>
                        <Text style={styles.docReplaceText}>{uploading ? 'Uploading…' : 'Retake'}</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable style={styles.uploadBtn} onPress={pickSelfie} disabled={uploading}>
                      {uploading ? (
                        <ActivityIndicator color={colors.text} />
                      ) : (
                        <>
                          <Feather name="camera" size={18} color={colors.text} />
                          <Text style={styles.uploadText}>Take selfie</Text>
                        </>
                      )}
                    </Pressable>
                  )}
                </>
              ) : (
                <>
                  <Text style={styles.label}>LinkedIn URL</Text>
                  <TextInput
                    value={linkedin}
                    onChangeText={setLinkedin}
                    placeholder="linkedin.com/in/your-name"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    keyboardType="url"
                    style={styles.input}
                  />

                  <Text style={styles.label}>Proof document</Text>
                  <Text style={styles.hint}>A work ID, license, degree, or badge showing you’re a {profession || 'professional'}.</Text>
                  {documentUrl ? (
                    <View style={styles.docPreviewWrap}>
                      <Image source={{ uri: documentUrl }} style={styles.docPreview} contentFit="cover" cachePolicy="memory-disk" transition={180} />
                      <Pressable style={styles.docReplace} onPress={pickDocument} disabled={uploading}>
                        <Text style={styles.docReplaceText}>{uploading ? 'Uploading…' : 'Replace'}</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable style={styles.uploadBtn} onPress={pickDocument} disabled={uploading}>
                      {uploading ? (
                        <ActivityIndicator color={colors.text} />
                      ) : (
                        <>
                          <Feather name="upload" size={18} color={colors.text} />
                          <Text style={styles.uploadText}>Upload document</Text>
                        </>
                      )}
                    </Pressable>
                  )}
                </>
              )}

              <Text style={styles.label}>Note (optional)</Text>
              <TextInput
                value={note}
                onChangeText={(t) => setNote(t.slice(0, 500))}
                placeholder="Anything that helps us verify you"
                placeholderTextColor={colors.textMuted}
                multiline
                style={[styles.input, styles.noteInput]}
              />

              <GradientButton
                title="Submit for review"
                onPress={submit}
                disabled={!canSubmit}
                loading={busy}
                style={{ marginTop: spacing.lg }}
              />
              {!canSubmit ? (
                <Text style={styles.reqHint}>
                  {method === 'identity' ? 'Take a selfie to continue.' : 'Add a LinkedIn URL or a document to continue.'}
                </Text>
              ) : null}
              <Pressable onPress={() => setOpen(false)} style={styles.cancel} accessibilityRole="button">
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.champagneLine,
      borderRadius: 22,
      padding: 18,
      marginBottom: spacing.sm
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    iconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.champagneLine,
      alignItems: 'center',
      justifyContent: 'center'
    },
    textWrap: { flex: 1 },
    title: { fontFamily: fonts.display, fontSize: 17, lineHeight: 22, color: c.text },
    sub: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, color: c.textMuted, marginTop: 2 },

    // Modal sheet
    backdrop: { flex: 1, backgroundColor: 'rgba(13,10,16,0.5)', justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: c.card,
      borderTopWidth: 1,
      borderColor: c.border,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.xl,
      maxHeight: '88%'
    },
    handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: c.borderStrong, marginBottom: spacing.md },
    sheetTitle: { fontFamily: fonts.displayBold, fontSize: 24, letterSpacing: -0.4, color: c.text },
    sheetSub: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 21, color: c.textMuted, marginTop: 6, marginBottom: spacing.sm },
    label: { ...typography.overline, fontFamily: fonts.sansBold, color: c.gold, marginTop: spacing.lg, marginBottom: spacing.xs },
    hint: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, color: c.textMuted, marginBottom: spacing.sm },
    input: {
      backgroundColor: c.bg,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: spacing.md,
      paddingVertical: 14,
      color: c.text,
      fontSize: 15,
      fontFamily: fonts.sansMedium
    },
    noteInput: { minHeight: 80, textAlignVertical: 'top', paddingTop: 12 },
    uploadBtn: {
      flexDirection: 'row',
      gap: 10,
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderStyle: 'dashed',
      borderRadius: 18,
      paddingVertical: 22,
      alignItems: 'center',
      justifyContent: 'center'
    },
    uploadText: { fontFamily: fonts.sansSemiBold, color: c.text, fontSize: 14 },
    docPreviewWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    docPreview: { width: 84, height: 84, borderRadius: 14, borderWidth: 1, borderColor: c.border },
    docReplace: { paddingHorizontal: 16, minHeight: 38, justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: c.borderStrong },
    docReplaceText: { fontFamily: fonts.sansSemiBold, color: c.text, fontSize: 13 },
    reqHint: { fontFamily: fonts.sans, fontSize: 12.5, color: c.textMuted, textAlign: 'center', marginTop: spacing.sm },
    cancel: { alignItems: 'center', justifyContent: 'center', minHeight: 44, marginTop: 4 },
    cancelText: { fontFamily: fonts.sansSemiBold, color: c.textMuted, fontSize: 14 }
  });
