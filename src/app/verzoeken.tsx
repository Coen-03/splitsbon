import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatEuro, parseEuro } from '../lib/money.ts';
import { sumItems } from '../lib/parseReceipt.ts';
import { buildRequestMessage, hasPayMethod } from '../lib/payment.ts';
import { addExtra, computeShares } from '../lib/split.ts';
import { useStore } from '../lib/store.tsx';
import { c } from '../lib/theme.ts';
import { Button, Card, Notice } from '../lib/ui.tsx';

export default function Verzoeken() {
  const store = useStore();
  const items = store.items.filter((i) => i.name.trim() && i.price !== 0);
  const itemsTotal = sumItems(items);
  const extra = store.paid !== null ? store.paid - itemsTotal : 0;
  const all = addExtra(computeShares(items, store.people, store.assignments), extra);
  const shares = all.filter((sh) => sh.personId !== 'me' && sh.amount > 0);
  const mine = all.find((sh) => sh.personId === 'me');
  const [paidText, setPaidText] = useState(store.paid !== null ? (store.paid / 100).toFixed(2).replace('.', ',') : '');

  async function send(personId: string) {
    const person = store.people.find((p) => p.id === personId)!;
    const share = shares.find((sh) => sh.personId === personId)!;
    const message = buildRequestMessage({ personName: person.name, share, merchant: store.merchant, settings: store.settings });
    const res = await Share.share({ message });
    if (res.action === Share.sharedAction) store.markSent(personId);
  }

  async function copy(personId: string) {
    const person = store.people.find((p) => p.id === personId)!;
    const share = shares.find((sh) => sh.personId === personId)!;
    await Clipboard.setStringAsync(
      buildRequestMessage({ personName: person.name, share, merchant: store.merchant, settings: store.settings }),
    );
    store.markSent(personId);
  }

  return (
    <ScrollView contentContainerStyle={s.wrap}>
      {!hasPayMethod(store.settings) && (
        <Pressable onPress={() => router.push('/instellingen')}>
          <Notice>Stel eerst in hoe je betaald wilt worden (bunq.me, Tikkie-link of IBAN). Tik hier.</Notice>
        </Pressable>
      )}

      <Card style={{ gap: 8 }}>
        <Text style={s.label}>Afgerekend, inclusief fooi</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 18, color: c.ink }}>€</Text>
          <TextInput
            style={s.input}
            value={paidText}
            onChangeText={setPaidText}
            onBlur={() => {
              const v = parseEuro(paidText);
              store.setPaid(v !== null && v !== itemsTotal ? v : null);
            }}
            keyboardType="numbers-and-punctuation"
            placeholder={(itemsTotal / 100).toFixed(2).replace('.', ',')}
            placeholderTextColor={c.muted}
            accessibilityLabel="Afgerekend bedrag inclusief fooi"
          />
        </View>
        <Text style={s.help}>
          {extra > 0
            ? `${formatEuro(extra)} fooi wordt naar rato verdeeld.`
            : extra < 0
              ? `${formatEuro(-extra)} korting wordt naar rato verdeeld.`
              : 'Fooi gegeven of afgerond? Vul in wat je echt betaalde, dan rekent Splitbon het naar rato mee.'}
        </Text>
      </Card>

      {mine && <Text style={s.p}>Jouw eigen deel: {formatEuro(mine.amount)}</Text>}

      {shares.map((sh) => {
        const p = store.people.find((x) => x.id === sh.personId)!;
        const sent = store.sent[sh.personId];
        return (
          <Card key={sh.personId} style={{ gap: 10 }}>
            <View style={s.head}>
              <Text style={s.name}>{p.name}</Text>
              <Text style={s.amount}>{formatEuro(sh.amount)}</Text>
            </View>
            <Text style={s.items}>
              {sh.items.map((i) => i.name).join(', ')}
              {sh.extra ? ` + ${formatEuro(sh.extra)} fooi` : ''}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                label={sent ? 'Opnieuw sturen' : 'Stuur verzoek'}
                kind={sent ? 'secondary' : 'primary'}
                style={{ flex: 1 }}
                onPress={() => send(sh.personId)}
              />
              <Button label="Kopieer" kind="secondary" onPress={() => copy(sh.personId)} />
            </View>
            {sent && <Text style={s.sent}>Verstuurd</Text>}
          </Card>
        );
      })}

      <Button label="Nieuwe bon" kind="secondary" onPress={() => router.dismissAll()} style={{ marginTop: 8 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 48 },
  p: { fontSize: 15, color: c.muted },
  head: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { fontSize: 18, fontWeight: '700', color: c.ink },
  amount: { fontSize: 18, fontWeight: '700', color: c.ink, fontVariant: ['tabular-nums'] },
  items: { color: c.muted, fontSize: 14 },
  sent: { color: c.accent, fontWeight: '600' },
  label: { fontSize: 15, fontWeight: '600', color: c.ink },
  help: { fontSize: 13, color: c.muted, lineHeight: 18 },
  input: {
    flex: 1,
    minWidth: 0,
    backgroundColor: c.bg,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 46,
    fontSize: 18,
    color: c.ink,
  },
});
