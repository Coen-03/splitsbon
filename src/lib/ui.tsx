import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { c } from './theme.ts';

export function Button(props: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary';
  disabled?: boolean;
  busy?: boolean;
  style?: ViewStyle;
}) {
  const primary = (props.kind ?? 'primary') === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      disabled={props.disabled || props.busy}
      style={({ pressed }) => [
        s.btn,
        primary ? s.primary : s.secondary,
        (props.disabled || pressed) && { opacity: props.disabled ? 0.4 : 0.8 },
        props.style,
      ]}
    >
      {props.busy ? (
        <ActivityIndicator color={primary ? '#fff' : c.accent} />
      ) : (
        <Text style={[s.btnText, { color: primary ? '#fff' : c.accent }]}>{props.label}</Text>
      )}
    </Pressable>
  );
}

export function Chip(props: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: props.on }}
      onPress={props.onPress}
      hitSlop={4}
      style={[s.chip, props.on ? s.chipOn : s.chipOff]}
    >
      <Text style={{ color: props.on ? '#fff' : c.ink, fontWeight: '600' }}>{props.label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Notice({ children, tone = 'warn' }: { children: ReactNode; tone?: 'warn' | 'ok' }) {
  return (
    <View style={[s.notice, { backgroundColor: tone === 'warn' ? c.warnSoft : c.accentSoft }]}>
      <Text style={{ color: tone === 'warn' ? c.warn : c.accent, lineHeight: 20 }}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  primary: { backgroundColor: c.accent },
  secondary: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line },
  btnText: { fontSize: 17, fontWeight: '600' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, minHeight: 36, justifyContent: 'center' },
  chipOn: { backgroundColor: c.accent, borderColor: c.accent },
  chipOff: { backgroundColor: c.card, borderColor: c.line },
  card: { backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line, padding: 16 },
  notice: { borderRadius: 12, padding: 12 },
});
