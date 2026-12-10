import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { darkTheme } from '../../theme/themes';

// Curated remote heroes (swap for your own branded images later). Portrait,
// warm, people-at-their-craft; they sit under a deep aubergine scrim.
export const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=900&q=80', // colleagues laughing
  'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=900&q=80', // couple coffee
  'https://images.unsplash.com/photo-1543269865-cbf427effbad?w=900&q=80', // group friends
  'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=900&q=80', // professional smiling
  'https://images.unsplash.com/photo-1492288991661-058aa541ff43?w=900&q=80' // candid pair
];

// Editorial scrim: a light veil at the top (status bar + wordmark), clear
// through the middle so the photo breathes, then deepening into the midnight
// background where the headline sits. Always dark — the hero is photography,
// so foreground copy is ivory in both themes.
const BG = darkTheme.bg; // #0D0A10
const SCRIM = ['rgba(13,10,16,0.55)', 'rgba(13,10,16,0.05)', 'rgba(13,10,16,0.55)', 'rgba(13,10,16,0.92)', BG] as const;
const SCRIM_AT = [0, 0.26, 0.5, 0.72, 1] as const;

// A full-bleed background carousel: expo-image cross-fades between photos
// while the frame drifts in a very slow zoom (no reset jumps).
export function HeroCarousel({ images = HERO_IMAGES, interval = 5500 }: { images?: string[]; interval?: number }) {
  const [index, setIndex] = useState(0);
  const drift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Image.prefetch(images).catch(() => {});
    const t = setInterval(() => setIndex((i) => (i + 1) % images.length), interval);
    return () => clearInterval(t);
  }, [images, interval]);

  useEffect(() => {
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, { toValue: 1, duration: interval * 2, easing: ease, useNativeDriver: true }),
        Animated.timing(drift, { toValue: 0, duration: interval * 2, easing: ease, useNativeDriver: true })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [drift, interval]);

  const scale = drift.interpolate({ inputRange: [0, 1], outputRange: [1.02, 1.1] });

  return (
    <View style={styles.root} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale }] }]}>
        <Image
          source={{ uri: images[index] }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={{ duration: 900, effect: 'cross-dissolve' }}
        />
      </Animated.View>
      <LinearGradient colors={SCRIM} locations={SCRIM_AT} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: BG, overflow: 'hidden' }
});
