import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatEuro, parseEuro } from '../lib/money.ts';
import { sumItems, type Item } from '../lib/parseReceipt.ts';
import { useStore } from '../lib/store.tsx';
import { c } from '../lib/theme.ts';
import { Button, Chip, Notice } from '../lib/ui.tsx';

function PriceInput({ item }: { item: Item }) {
  const { updateItem } = useStore();
  const [text, setText] = useState(item.price ? (item.price / 100).toFixed(2).replace('.', ',') : '');
  return (
    <TextInput
      style={[s.input, s.price, parseEuro(text) === null && text !== '' && { borderColor: c.warn }]}
      value={text}
      onChangeText={setText}
      onBlur={() => {
        const v = parseEuro(text);
        if (v !== null) updateItem(item.id, { price: v });
      }}
      keyboardType="numbers-and-punctuation"
      placeholder="0,00"
      placeholderTextColor={c.muted}
      accessibilityLabel={`Prijs van ${item.name || 'artikel'}`}
    />
  );
}

export default function Bon() {
  const store = useStore();
  const [newPerson, setNewPerson] = useState('');
  const sum = sumItems(store.items);
  const diff = store.total !== null ? store.total - sum : 0;
  const validItems = store.items.filter((i) => i.name.trim() && i.price !== 0);

  function addPerson() {
    if (!newPerson.trim()) return;
    store.addPerson(newPerson);
    setNewPerson('');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <TextInput
          style={[s.input, s.merchant]}
          value={store.merchant}
          onChangeText={store.setMerchant}
          placeholder="Naam van de zaak"
          placeholderTextColor={c.muted}
        />

        {store.items.length === 0 && (
          <Notice>We vonden geen artikelen op de bon. Voeg ze hieronder zelf toe of probeer een nieuwe foto.</Notice>
        )}

        {store.items.map((item) => (
          <View key={item.id} style={s.row}>
            <TextInput
              style={[s.input, s.qty]}
              value={String(item.qty)}
              onChangeText={(t) => store.updateItem(item.id, { qty: Math.max(1, parseInt(t, 10) || 1) })}
              keyboardType="number-pad"
              accessibilityLabel="Aantal"
            />
            <TextInput
              style={[s.input, { flex: 1, minWidth: 0 }]}
              value={item.name}
              onChangeText={(t) => store.updateItem(item.id, { name: t })}
              placeholder="Artikel"
              placeholderTextColor={c.muted}
            />
            <PriceInput item={item} />
            <Pressable onPress={() => store.removeItem(item.id)} hitSlop={8} accessibilityLabel={`Verwijder ${item.name}`}>
              <Text style={s.remove}>✕</Text>
            </Pressable>
          </View>
        ))}

        <Pressable onPress={store.addItem} style={s.add}>
          <Text style={{ color: c.accent, fontWeight: '600', fontSize: 16 }}>+ Artikel toevoegen</Text>
        </Pressable>

        <View style={s.totals}>
          <Text style={s.totalLabel}>Som van artikelen</Text>
          <Text style={s.totalValue}>{formatEuro(sum)}</Text>
        </View>
        {store.total !== null && diff !== 0 && (
          <Notice>
            Het totaal op de bon is {formatEuro(store.total)}, dat is {formatEuro(Math.abs(diff))} {diff > 0 ? 'meer' : 'minder'} dan de
            artikelen. Check of er een regel mist of verkeerd is gelezen.
          </Notice>
        )}
        {store.total !== null && diff === 0 && sum !== 0 && <Notice tone="ok">Klopt met het totaal op de bon.</Notice>}

        <Text style={s.h2}>Wie deden mee?</Text>
        <View style={s.chips}>
          {store.people.map((p) => (
            <Chip key={p.id} label={p.id === 'me' ? `${p.name} (jij)` : `${p.name}  ✕`} on={false} onPress={() => p.id !== 'me' && store.removePerson(p.id)} />
          ))}
        </View>
        {(() => {
          const have = new Set(store.people.map((p) => p.name.trim().toLowerCase()));
          const recent = store.recentNames.filter((n) => !have.has(n.trim().toLowerCase()));
          if (!recent.length) return null;
          return (
            <View style={{ gap: 6 }}>
              <Text style={s.hint2}>Eerder bij:</Text>
              <View style={s.chips}>
                {recent.map((n) => (
                  <Chip key={n} label={`+ ${n}`} on={false} onPress={() => store.addPerson(n)} />
                ))}
              </View>
            </View>
          );
        })()}
        <View style={s.row}>
          <TextInput
            style={[s.input, { flex: 1, minWidth: 0 }]}
            value={newPerson}
            onChangeText={setNewPerson}
            onSubmitEditing={addPerson}
            placeholder="Naam toevoegen"
            placeholderTextColor={c.muted}
            returnKeyType="done"
            submitBehavior="submit"
          />
          <Button label="Voeg toe" kind="secondary" onPress={addPerson} disabled={!newPerson.trim()} />
        </View>

        <Button
          label="Verdelen"
          style={{ marginTop: 12 }}
          disabled={validItems.length === 0 || store.people.length < 2}
          onPress={() => router.push('/verdeel')}
        />
        {store.people.length < 2 && <Text style={s.hint}>Voeg minstens één andere persoon toe.</Text>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 48 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 44,
    fontSize: 16,
    color: c.ink,
  },
  merchant: { fontSize: 18, fontWeight: '600' },
  qty: { width: 44, textAlign: 'center' },
  price: { width: 84, textAlign: 'right', fontVariant: ['tabular-nums'] },
  remove: { fontSize: 18, color: c.muted, paddingHorizontal: 4 },
  add: { paddingVertical: 10 },
  totals: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: 1, borderColor: c.line },
  totalLabel: { fontSize: 16, color: c.muted },
  totalValue: { fontSize: 18, fontWeight: '700', color: c.ink, fontVariant: ['tabular-nums'] },
  h2: { fontSize: 20, fontWeight: '700', color: c.ink, marginTop: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { color: c.muted, textAlign: 'center' },
  hint2: { color: c.muted, fontSize: 14 },
});
