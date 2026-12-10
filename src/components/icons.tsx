// Crisp SVG icons for the Discover card + Profile detail action bars, matching
// the Claude Design mockups (react-native-svg, already a dependency).
import Svg, { Path, Circle, Line, G } from 'react-native-svg';

export function StarIcon({ size = 22, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size * (21 / 22)} viewBox="0 0 22 21">
      <Path d="M11 1l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L11 15.9l-5.9 3.3 1.3-6.6L1.5 8l6.6-.8L11 1z" fill={color} />
    </Svg>
  );
}

export function HeartIcon({ size = 27, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size * (24 / 27)} viewBox="0 0 27 24">
      <Path
        d="M13.5 23S1 15.5 1 7.8C1 3.9 4 1 7.6 1c2.4 0 4.6 1.3 5.9 3.4C14.8 2.3 17 1 19.4 1 23 1 26 3.9 26 7.8 26 15.5 13.5 23 13.5 23z"
        fill={color}
      />
    </Svg>
  );
}

export function CloseIcon({ size = 18, color = 'rgba(255,255,255,0.85)', width = 2 }: { size?: number; color?: string; width?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18">
      <Path d="M2 2l14 14M16 2L2 16" stroke={color} strokeWidth={width} strokeLinecap="round" />
    </Svg>
  );
}

export function UndoIcon({ size = 15, color = 'rgba(255,255,255,0.45)' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size * (14 / 15)} viewBox="0 0 15 14">
      <Path d="M5 1L1.5 4.5 5 8M1.5 4.5H9a4.5 4.5 0 010 9H6" stroke={color} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ChevronUpIcon({ size = 11, color = 'rgba(255,255,255,0.75)' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size * (6 / 11)} viewBox="0 0 11 6">
      <Path d="M1 5l4.5-4L10 5" stroke={color} strokeWidth={1.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function FilterIcon({ size = 14, color = 'rgba(255,255,255,0.55)', knob = '#0E0B14' }: { size?: number; color?: string; knob?: string }) {
  return (
    <Svg width={size} height={size * (12 / 14)} viewBox="0 0 14 12">
      <G stroke={color} strokeWidth={1.4} strokeLinecap="round">
        <Line x1="1" y1="2.5" x2="13" y2="2.5" />
        <Line x1="1" y1="9.5" x2="13" y2="9.5" />
        <Circle cx="9.5" cy="2.5" r="1.8" fill={knob} />
        <Circle cx="4.5" cy="9.5" r="1.8" fill={knob} />
      </G>
    </Svg>
  );
}
