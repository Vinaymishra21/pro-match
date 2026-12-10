import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { useAuth } from './useAuth';
import { activateBoost } from '../services/apiService';
import type { ApiError } from '../services/apiClient';
import type { BoostState, RootStackParamList } from '../types';

// Boost = float to the front of the deck for a while. Shared by Discover's
// header button and the empty states. Handles the "needs credits / Pro" path.
export function useBoost() {
  const { token } = useAuth();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [boost, setBoost] = useState<BoostState | null>(null);
  const [busy, setBusy] = useState(false);

  const activate = useCallback(async () => {
    if (busy) return;
    if (boost?.active) {
      const mins = Math.max(1, Math.ceil((boost.remainingMs || 0) / 60000));
      Alert.alert('Boost is on', `You're at the front of the deck for about ${mins} more minute${mins !== 1 ? 's' : ''}.`);
      return;
    }
    try {
      setBusy(true);
      const res = await activateBoost(token);
      setBoost(res.boost);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Alert.alert('Boost is on', `You're at the front of the deck for ${res.durationMinutes} minutes.`);
    } catch (e) {
      const err = e as ApiError;
      if (err.code === 'INSUFFICIENT_BOOST') {
        Alert.alert(
          'Boost needs credits',
          'Boost puts you at the front of the deck. Pro includes a free Boost every week, or use credits as you go.',
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Get credits', onPress: () => navigation.navigate('Paywall', { focus: 'credits' }) },
            { text: 'See Pro', onPress: () => navigation.navigate('Paywall', { focus: 'pro' }) }
          ]
        );
      } else {
        Alert.alert('Could not boost', err.message);
      }
    } finally {
      setBusy(false);
    }
  }, [busy, boost, token, navigation]);

  return { boost, setBoost, busy, activate };
}
