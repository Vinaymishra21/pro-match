import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { useAuth } from '../hooks/useAuth';
import { getReportReasons, reportUser } from '../services/apiService';
import { useTheme, useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/themes';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';
import { Feather } from '@expo/vector-icons';
import { GradientButton } from './GradientButton';

const FALLBACK_REASONS = [
  'Harassment or bullying',
  'Fake profile',
  'Inappropriate photos',
  'Spam or scam',
  'Underage',
  'Other'
];

type Props = {
  visible: boolean;
  userId?: string;
  name: string;
  onClose: () => void;
  // Called after a successful report; tells the parent whether the user blocked too.
  onReported?: (blocked: boolean) => void;
};

// Bottom-sheet to report a user: pick a reason, optional note, and choose
// whether to also block them.
export function ReportSheet({ visible, userId, name, onClose, onReported }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { token } = useAuth();
  const [reasons, setReasons] = useState<string[]>(FALLBACK_REASONS);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true); // safer default; user can turn off
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible || !token) return;
    getReportReasons(token)
      .then((r) => {
        if (r.reasons?.length) setReasons(r.reasons);
      })
      .catch(() => {
        /* keep fallback */
      });
  }, [visible, token]);

  // Reset form each time it opens.
  useEffect(() => {
    if (visible) {
      setReason('');
      setNote('');
      setAlsoBlock(true);
    }
  }, [visible]);

  async function submit() {
    if (!reason) {
      Alert.alert('Pick a reason', 'Please choose why you’re reporting this person.');
      return;
    }
    if (!userId) {
      Alert.alert('Unavailable', 'Reopen this chat from Matches to report.');
      return;
    }
    try {
      setSubmitting(true);
      const res = await reportUser({ userId, reason, note: note.trim(), alsoBlock }, token);
      onClose();
      onReported?.(res.blocked);
      Alert.alert(
        'Report submitted',
        res.blocked
          ? `Thanks for keeping Wovnn safe. ${name} has been blocked.`
          : 'Thanks for keeping Wovnn safe. Our team will review this.'
      );
    } catch (err) {
      Alert.alert('Could not submit', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close">
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={styles.handle} />
            <View style={styles.headRow}>
              <View style={styles.shield}>
                <Feather name="shield" size={18} color={colors.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Report {name}</Text>
                <Text style={styles.sub}>Anonymous — they won’t know it was you.</Text>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll} keyboardShouldPersistTaps="handled">
              <Text style={styles.label}>WHAT HAPPENED?</Text>
              {reasons.map((r) => {
                const active = r === reason;
                return (
                  <Pressable
                    key={r}
                    style={({ pressed }) => [styles.reason, active ? styles.reasonActive : null, pressed ? { opacity: 0.7 } : null]}
                    onPress={() => setReason(r)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.reasonText, active ? styles.reasonTextActive : null]}>{r}</Text>
                    <View style={[styles.radio, active ? styles.radioOn : null]}>
                      {active ? <Feather name="check" size={12} color={colors.onInk} /> : null}
                    </View>
                  </Pressable>
                );
              })}

              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Add details (optional)"
                placeholderTextColor={colors.textMuted}
                multiline
                style={styles.note}
                maxLength={1000}
              />

              <Pressable
                style={styles.blockRow}
                onPress={() => setAlsoBlock((v) => !v)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: alsoBlock }}
              >
                <View style={[styles.checkbox, alsoBlock ? styles.checkboxOn : null]}>
                  {alsoBlock ? <Feather name="check" size={14} color={colors.onInk} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.blockLabel}>Also block {name}</Text>
                  <Text style={styles.blockHint}>You won’t see each other again.</Text>
                </View>
              </Pressable>
            </ScrollView>

            <GradientButton
              title="Submit report"
              icon="flag"
              onPress={submit}
              disabled={!reason}
              loading={submitting}
              style={styles.submit}
            />
            <Pressable onPress={onClose} style={styles.cancel} accessibilityRole="button">
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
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
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.borderStrong,
    marginBottom: spacing.lg
  },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
  shield: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: c.text },
  sub: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, color: c.textMuted, marginTop: 1 },
  scroll: { maxHeight: 400 },
  label: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.4, color: c.textMuted, marginBottom: spacing.xs },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    marginBottom: spacing.xs
  },
  reasonActive: { borderColor: c.ink, backgroundColor: c.surface },
  reasonText: { fontFamily: fonts.sansMedium, fontSize: 14.5, color: c.text, flex: 1 },
  reasonTextActive: { fontFamily: fonts.sansSemiBold },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.borderStrong,
    alignItems: 'center',
    justifyContent: 'center'
  },
  radioOn: { backgroundColor: c.ink, borderColor: c.ink },
  note: {
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.inputBg,
    borderRadius: 16,
    padding: spacing.md,
    minHeight: 80,
    textAlignVertical: 'top',
    color: c.text,
    fontFamily: fonts.sans,
    fontSize: 14,
    marginTop: spacing.xs,
    marginBottom: spacing.md
  },
  blockRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44, marginBottom: spacing.sm },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: c.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm
  },
  checkboxOn: { backgroundColor: c.ink, borderColor: c.ink },
  blockLabel: { fontFamily: fonts.sansSemiBold, fontSize: 14.5, color: c.text },
  blockHint: { fontFamily: fonts.sans, fontSize: 12.5, color: c.textMuted, marginTop: 1 },
  submit: { marginTop: spacing.sm },
  cancel: { alignItems: 'center', justifyContent: 'center', minHeight: 44, marginTop: spacing.xs },
  cancelText: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: c.textMuted }
});
