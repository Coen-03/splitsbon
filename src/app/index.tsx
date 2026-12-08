import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { OcrUnavailableError, recognizeReceipt } from '../lib/ocr.ts';
import { parseReceipt } from '../lib/parseReceipt.ts';
import { useStore } from '../lib/store.tsx';
import { c } from '../lib/theme.ts';
import { Button, Notice } from '../lib/ui.tsx';

export default function Start() {
  const store = useStore();
  const [busy, setBusy] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasted, setPasted] = useState('');
  const [ocrMissing, setOcrMissing] = useState(false);

  function openBon(text: string) {
    store.startBon(parseReceipt(text));
    router.push('/bon');
  }

  async function scan(source: 'camera' | 'library') {
    const perm =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Geen toegang',
        source === 'camera'
          ? 'Splitbon heeft de camera nodig om de bon te lezen. Zet dit aan in Instellingen.'
          : 'Splitbon heeft toegang tot je foto’s nodig. Zet dit aan in Instellingen.',
      );
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled) return;

    setBusy(true);
    try {
      openBon(await recognizeReceipt(res.assets[0].uri));
    } catch (e) {
      if (e instanceof OcrUnavailableError) {
        setOcrMissing(true);
      } else {
        Alert.alert('Bon niet gelezen', 'Probeer een scherpere foto, recht van boven en met goed licht. Of voer de bon zelf in.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Text style={s.h1}>Bon splitsen in een minuut</Text>
      <Text style={s.p}>Maak een foto van de bon, tik per artikel aan wie het had en stuur iedereen een betaalverzoek.</Text>

      {ocrMissing && (
        <Notice>
          Foto’s lezen werkt nog niet in Expo Go, alleen in een echte build. Plak de bontekst of voer de artikelen zelf in.
        </Notice>
      )}

      <View style={{ gap: 12, marginTop: 8 }}>
        <Button label="Foto van bon maken" onPress={() => scan('camera')} busy={busy} />
        <Button label="Kies foto uit galerij" kind="secondary" onPress={() => scan('library')} disabled={busy} />
        <Button label="Bontekst plakken" kind="secondary" onPress={() => setPasteOpen(true)} disabled={busy} />
        <Button
          label="Zelf invoeren"
          kind="secondary"
          disabled={busy}
          onPress={() => {
            store.startBon({ merchant: null, items: [], total: null });
            store.addItem();
            router.push('/bon');
          }}
        />
      </View>

      <Modal visible={pasteOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPasteOpen(false)}>
        <View style={[s.wrap, { flex: 1, backgroundColor: c.bg }]}>
          <Text style={s.h2}>Plak de tekst van de bon</Text>
          <Text style={s.p}>Tip: op iPhone kun je in Foto’s tekst op een foto van de bon selecteren (Livetekst) en die hier plakken.</Text>
          <TextInput
            style={s.paste}
            multiline
            value={pasted}
            onChangeText={setPasted}
            placeholder={'Hertog Jan 3,50\nNacho’s 9,50\nTOTAAL 13,00'}
            placeholderTextColor={c.muted}
            autoFocus
          />
          <Button
            label="Lees bon"
            disabled={!pasted.trim()}
            onPress={() => {
              setPasteOpen(false);
              openBon(pasted);
              setPasted('');
            }}
          />
          <Button label="Annuleer" kind="secondary" onPress={() => setPasteOpen(false)} />
        </View>
      </Modal>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, gap: 12 },
  h1: { fontSize: 28, fontWeight: '700', color: c.ink, marginTop: 8 },
  h2: { fontSize: 22, fontWeight: '700', color: c.ink },
  p: { fontSize: 16, color: c.muted, lineHeight: 22 },
  paste: {
    flex: 1,
    minHeight: 200,
    backgroundColor: c.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.line,
    padding: 12,
    fontSize: 15,
    textAlignVertical: 'top',
    color: c.ink,
  },
});
