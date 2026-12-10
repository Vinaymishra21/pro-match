import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';

// The classic "blue tick" — shown next to the name of a profession-verified
// member. Granted only after admin evidence review (LinkedIn / document).
export const VerifiedTick = memo(function VerifiedTick({ size = 18 }: { size?: number }) {
  return (
    <View
      style={[styles.wrap, { width: size, height: size, borderRadius: size / 2 }]}
      accessibilityRole="image"
      accessibilityLabel="Verified"
    >
      <Feather name="check" size={Math.round(size * 0.62)} color="#FFFFFF" />
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { backgroundColor: '#2F6FDB', alignItems: 'center', justifyContent: 'center' }
});
