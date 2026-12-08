import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatEuro } from '../lib/money.ts';
import { computeShares, unassigned } from '../lib/split.ts';
import { useStore } from '../lib/store.tsx';
import { c } from '../lib/theme.ts';
import { Button, Card, Chip, Notice } from '../lib/ui.tsx';

export default function Verdeel() {
  const store = useStore();
  const items = store.items.filter((i) => i.name.trim() && i.price !== 0);
  const shares = computeShares(items, store.people, store.assignments);
  const open = unassigned(items, store.assignments);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.wrap}>
        <Text style={s.p}>Tik bij elk artikel aan wie ervan had. Gedeeld wordt gelijk verdeeld.</Text>
        {items.map((item) => {
          const who = store.assignments[item.id] ?? [];
          return (
            <Card key={item.id} style={{ gap: 10 }}>
              <View style={s.itemHead}>
                <Text style={s.itemName} numberOfLines={2}>
                  {item.qty > 1 ? `${item.qty}x ` : ''}
                  {item.name}
                </Text>
                <Text style={s.itemPrice}>{formatEuro(item.price)}</Text>
              </View>
              <View style={s.chips}>
                {store.people.map((p) => (
                  <Chip key={p.id} label={p.name} on={who.includes(p.id)} onPress={() => store.toggle(item.id, p.id)} />
                ))}
                <Chip label="Iedereen" on={who.length === store.people.length} onPress={() => store.setAll(item.id)} />
              </View>
              {who.length > 1 && <Text style={s.hint}>{formatEuro(Math.round(item.price / who.length))} p.p.</Text>}
            </Card>
          );
        })}
      </ScrollView>

      <View style={s.footer}>
        <View style={s.chips}>
          {shares.map((sh) => {
            const p = store.people.find((x) => x.id === sh.personId)!;
            return (
              <Text key={sh.personId} style={s.share}>
                {p.name} <Text style={{ fontWeight: '700' }}>{formatEuro(sh.amount)}</Text>
              </Text>
            );
          })}
        </View>
        {open.length > 0 && <Notice>Nog {open.length} {open.length === 1 ? 'artikel' : 'artikelen'} zonder iemand.</Notice>}
        <Button label="Naar betaalverzoeken" disabled={open.length > 0} onPress={() => {
            store.saveNames();
            router.push('/verzoeken');
          }} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 24 },
  p: { fontSize: 15, color: c.muted },
  itemHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  itemName: { fontSize: 17, fontWeight: '600', color: c.ink, flex: 1 },
  itemPrice: { fontSize: 17, color: c.ink, fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { color: c.muted, fontSize: 13 },
  footer: { padding: 16, gap: 10, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.card },
  share: { fontSize: 15, color: c.ink, fontVariant: ['tabular-nums'] },
});
