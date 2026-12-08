import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useStore } from '../lib/store.tsx';
import { c } from '../lib/theme.ts';
import { Button } from '../lib/ui.tsx';

function Field(props: { label: string; help?: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{props.label}</Text>
      <TextInput
        style={s.input}
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.placeholder}
        placeholderTextColor={c.muted}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {props.help && <Text style={s.help}>{props.help}</Text>}
    </View>
  );
}

export default function Instellingen() {
  const store = useStore();
  const [form, setForm] = useState(store.settings);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Field label="Jouw naam" value={form.myName} onChange={set('myName')} placeholder="Coen" />
      <Text style={s.h2}>Hoe wil je betaald worden?</Text>
      <Text style={s.help}>Vul er één in. Splitbon kiest in deze volgorde: bunq.me, Tikkie, IBAN.</Text>
      <Field
        label="bunq.me-naam"
        value={form.bunqMe}
        onChange={set('bunqMe')}
        placeholder="jouwnaam"
        help="Iedereen krijgt een link met het juiste bedrag al ingevuld. Betalen kan met elke bank."
      />
      <Field
        label="Tikkie-link"
        value={form.tikkieLink}
        onChange={set('tikkieLink')}
        placeholder="https://tikkie.me/pay/..."
        help="Maak in de Tikkie-app een verzoek waarbij de ander zelf het bedrag invult, en plak die link hier. Splitbon zet het bedrag per persoon in het bericht."
      />
      <Field label="IBAN" value={form.iban} onChange={set('iban')} placeholder="NL00 BANK 0123 4567 89" />
      <Button
        label="Bewaar"
        onPress={() => {
          store.setSettings(form);
          router.back();
        }}
        style={{ marginTop: 8 }}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, gap: 16 },
  h2: { fontSize: 20, fontWeight: '700', color: c.ink, marginTop: 8 },
  label: { fontSize: 15, fontWeight: '600', color: c.ink },
  help: { fontSize: 13, color: c.muted, lineHeight: 18 },
  input: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 46,
    fontSize: 16,
    color: c.ink,
  },
});
