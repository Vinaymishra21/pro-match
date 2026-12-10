import { memo, useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { WovnnProCard } from '../../../components/WovnnProCard';
import type { FeatherName } from '../../../components/GradientButton';
import { registerForPushNotifications } from '../../../services/push';
import { isProUser } from '../../../utils/entitlements';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider';
import type { ThemeColors } from '../../../theme/themes';
import { spacing } from '../../../theme/spacing';
import { fonts } from '../../../theme/typography';
import type { ProfileForm, User } from '../../../types';

type Nav = { navigate: (screen: string, params?: object) => void };

// The Profile tab's home: a "get discovered" checklist (each item jumps to the
// fix), Pro status, and the doors to vouches, safety, the guide and invites.
export const ProfileOverview = memo(function ProfileOverview({
  user,
  form,
  token,
  navigation,
  onEdit
}: {
  user: User | null;
  form: ProfileForm;
  token: string;
  navigation: Nav;
  onEdit: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [notifOn, setNotifOn] = useState<boolean | null>(null);

  useEffect(() => {
    Notifications.getPermissionsAsync()
      .then((p) => setNotifOn(p.status === 'granted'))
      .catch(() => setNotifOn(null));
  }, []);

  async function enableNotifications() {
    const p = await Notifications.getPermissionsAsync().catch(() => null);
    if (p && !p.canAskAgain && p.status !== 'granted') {
      Linking.openSettings();
      return;
    }
    await registerForPushNotifications(token);
    const after = await Notifications.getPermissionsAsync().catch(() => null);
    setNotifOn(after?.status === 'granted');
  }

  const prompts = (form.customPrompts || []).filter((p) => p?.answer?.trim()).length;
  const tasks: { label: string; done: boolean; onPress: () => void }[] = [
    { label: 'Add at least 2 clear photos', done: (form.photos || []).filter(Boolean).length >= 2, onPress: onEdit },
    { label: 'Tell the story of your profession', done: Boolean(form.professionWhy?.trim()), onPress: onEdit },
    { label: 'Answer two prompts', done: prompts >= 2, onPress: onEdit },
    { label: 'Verify your profession', done: Boolean(user?.professionVerified), onPress: onEdit },
    { label: 'Get a friend to vouch for you', done: (user?.vouches?.length ?? 0) > 0, onPress: () => navigation.navigate('Vouches') },
    ...(notifOn === null ? [] : [{ label: 'Turn on notifications', done: notifOn, onPress: enableNotifications }])
  ];
  const goPro = useCallback(() => navigation.navigate('Paywall', { focus: 'pro' }), [navigation]);
  const done = tasks.filter((t) => t.done).length;
  const allDone = done === tasks.length;

  const doors: { icon: FeatherName; title: string; sub: string; onPress: () => void }[] = [
    { icon: 'users', title: 'Friends vouch', sub: 'Let friends write a line about you', onPress: () => navigation.navigate('Vouches') },
    { icon: 'shield', title: 'Safety Center', sub: 'Who can message you, blocked people', onPress: () => navigation.navigate('SafetyCenter') },
    { icon: 'book-open', title: 'The Wovnn Guide', sub: 'Photos, prompts, first messages', onPress: () => navigation.navigate('Guide', { topic: 'profile' }) },
    { icon: 'life-buoy', title: 'Safety guides', sub: 'Scams, meeting up, consent', onPress: () => navigation.navigate('Guide', { topic: 'safety' }) },
    { icon: 'gift', title: 'Invite friends', sub: 'You both get credits', onPress: () => navigation.navigate('Referral') },
    { icon: 'settings', title: 'Settings & account', sub: 'Notifications, privacy, sign out', onPress: () => navigation.navigate('Settings') }
  ];

  return (
    <View>
      {!allDone ? (
        <View style={styles.card}>
          <Text style={styles.kicker}>GET DISCOVERED</Text>
          <Text style={styles.cardTitle}>Rise in the deck</Text>
          <Text style={styles.cardSub}>Complete profiles are shown first. You're {done} of {tasks.length} there.</Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(done / tasks.length) * 100}%` }]} />
          </View>
          {tasks.map((t) => (
            <Pressable
              key={t.label}
              onPress={t.done ? undefined : t.onPress}
              disabled={t.done}
              style={({ pressed }) => [styles.task, pressed && { opacity: 0.6 }]}
              accessibilityRole="button"
              accessibilityState={{ checked: t.done }}
            >
              <View style={[styles.tick, t.done && styles.tickDone]}>
                {t.done ? <Feather name="check" size={13} color={colors.onInk} /> : null}
              </View>
              <Text style={[styles.taskText, t.done && styles.taskDone]}>{t.label}</Text>
              {!t.done ? <Feather name="chevron-right" size={16} color={colors.textFaint} /> : null}
            </Pressable>
          ))}
        </View>
      ) : null}

      <WovnnProCard
        onGoPro={goPro}
        proUntil={isProUser(user) ? user?.proExpiresAt : null}
      />

      <View style={styles.list}>
        {doors.map((d, i) => (
          <Pressable
            key={d.title}
            onPress={d.onPress}
            style={({ pressed }) => [styles.door, i > 0 && styles.doorRule, pressed && { opacity: 0.6 }]}
            accessibilityRole="button"
            accessibilityLabel={d.title}
          >
            <View style={styles.doorIcon}>
              <Feather name={d.icon} size={17} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.doorTitle}>{d.title}</Text>
              <Text style={styles.doorSub}>{d.sub}</Text>
            </View>
            <Feather name="chevron-right" size={17} color={colors.textFaint} />
          </Pressable>
        ))}
      </View>
    </View>
  );
});

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: { backgroundColor: c.card, borderRadius: 24, borderWidth: 1, borderColor: c.border, padding: spacing.lg, marginBottom: spacing.md },
    kicker: { fontFamily: fonts.sansBold, fontSize: 10.5, letterSpacing: 1.5, color: c.gold },
    cardTitle: { fontFamily: fonts.displayBold, fontSize: 24, letterSpacing: -0.4, color: c.text, marginTop: 4 },
    cardSub: { fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 20, color: c.textMuted, marginTop: 4 },
    track: { height: 3, borderRadius: 2, backgroundColor: c.surfaceStrong, marginTop: spacing.md, marginBottom: spacing.sm, overflow: 'hidden' },
    fill: { height: 3, borderRadius: 2, backgroundColor: c.primary },
    task: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 11, minHeight: 44 },
    tick: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.2, borderColor: c.borderStrong, alignItems: 'center', justifyContent: 'center' },
    tickDone: { backgroundColor: c.ink, borderColor: c.ink },
    taskText: { flex: 1, fontFamily: fonts.sansMedium, fontSize: 14.5, color: c.text },
    taskDone: { color: c.textFaint, textDecorationLine: 'line-through' },
    list: { backgroundColor: c.card, borderRadius: 24, borderWidth: 1, borderColor: c.border, paddingHorizontal: spacing.md, marginBottom: spacing.md },
    door: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 14 },
    doorRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    doorIcon: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
    doorTitle: { fontFamily: fonts.sansSemiBold, fontSize: 15, color: c.text },
    doorSub: { fontFamily: fonts.sans, fontSize: 12.5, color: c.textMuted, marginTop: 1 }
  });
