import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { C, F } from './theme';

type TProps = { children: ReactNode; size?: number; color?: string; w?: keyof typeof F; style?: StyleProp<TextStyle>; lines?: number };
export const T = ({ children, size = 15, color = C.yazi, w = 'normal', style, lines }: TProps) => (
  <Text numberOfLines={lines} style={[{ fontFamily: F[w], fontSize: size, color, lineHeight: Math.round(size * 1.35), fontVariant: ['tabular-nums'] }, style]}>{children}</Text>
);

type BProps = { label: string; onPress(): void; kind?: 'dolu' | 'cizgi'; style?: StyleProp<ViewStyle>; disabled?: boolean };
export const Button = ({ label, onPress, kind = 'dolu', style, disabled }: BProps) => (
  <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button"
    style={({ pressed }) => [s.btn, kind === 'dolu' ? { backgroundColor: C.sefer } : { borderWidth: 1, borderColor: C.cizgi }, (pressed || disabled) && { opacity: 0.6 }, style]}>
    <T w="orta" size={16} color={kind === 'dolu' ? '#1B1406' : C.yazi}>{label}</T>
  </Pressable>
);

type CProps = { label: string; /** ekran okuyucuya söylenen ad */ name?: string; on: boolean; onPress(): void };
export const Choice = ({ label, name, on, onPress }: CProps) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={name ?? label} accessibilityState={{ selected: on }} style={[s.choice, on && { backgroundColor: C.secili, borderColor: C.yht }]}>
    <T w="orta" size={14} color={on ? C.yazi : C.soluk}>{label}</T>
  </Pressable>
);

const s = StyleSheet.create({
  btn: { minHeight: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  choice: { minHeight: 40, borderRadius: 8, borderWidth: 1, borderColor: C.cizgi, paddingHorizontal: 13, justifyContent: 'center' },
});
