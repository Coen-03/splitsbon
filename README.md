# Splitbon

Bon splitsen in een minuut: foto van de kassabon, per artikel aantikken wie het had, en iedereen krijgt via WhatsApp een betaalverzoek met het juiste bedrag.

## Starten op je iPhone (Expo Go)

1. Installeer Node.js (LTS) op je laptop en **Expo Go** op je iPhone.
2. In deze map: `npm install` en daarna `npx expo start`.
3. Scan de QR-code met de iPhone-camera (zelfde wifi, anders `npx expo start --tunnel`).

In Expo Go werkt alles behalve foto's lezen: die tekstherkenning (Google ML Kit) is een native module en zit niet in Expo Go. Test daar met **Bontekst plakken**. Tip: open een foto van een bon in Foto's, selecteer de tekst met Livetekst, kopieer en plak.

Foto's lezen werkt pas in een eigen build (vereist Apple Developer-account, $99 per jaar):

1. `npx eas-cli@latest login` (gratis Expo-account)
2. `npx eas-cli@latest build --profile development --platform ios`
3. EAS vraagt je Apple-login, registreert je iPhone en maakt de certificaten. Na ±15 minuten krijg je een link om de app op je iPhone te zetten.
4. Daarna `npx expo start` en de app op je iPhone verbindt met je laptop, net als Expo Go.

Voor TestFlight/App Store: `--profile production` en daarna `npx eas-cli@latest submit -p ios`.

## Hoe het werkt

1. **Start**: foto maken, foto kiezen, bontekst plakken of zelf invoeren.
2. **Klopt de bon?**: gelezen artikelen nalopen, aanpassen, en mensen toevoegen (namen van vorige keren staan klaar als snelknop). Splitbon vergelijkt de som met het totaal op de bon.
3. **Wie had wat?**: per artikel namen aantikken. Gedeelde artikelen worden gelijk verdeeld, tot op de cent kloppend.
4. **Betaalverzoeken**: vul in wat je echt afrekende (incl. fooi); Splitbon verdeelt de fooi naar rato. Per persoon een bericht via het deelmenu (WhatsApp enz.) met bedrag, wat diegene had en een betaallink.

## Betalen: waarom geen automatische Tikkie

De Tikkie API is alleen voor bedrijven met een Tikkie Zakelijk-contract en verbiedt expliciet consument-naar-consument gebruik en verzoeken namens anderen (developer.abnamro.com/api-products/tikkie). Splitbon kan dus geen Tikkies voor gebruikers aanmaken. Wat wel kan, in deze volgorde:

- **bunq.me**: link met bedrag en omschrijving al ingevuld (`https://bunq.me/naam/12.40/omschrijving`). Betalen kan met elke bank. Alleen voor wie bunq heeft.
- **Tikkie-link**: gebruiker maakt zelf één Tikkie in de Tikkie-app en plakt de link; Splitbon zet het bedrag per persoon in het bericht.
- **IBAN**: bericht met bedrag, IBAN en omschrijving.

## Structuur

- `src/app/` schermen: `index` (start), `bon`, `verdeel`, `verzoeken`, `instellingen`
- `src/lib/parseReceipt.ts` artikelen en totaal uit bontekst halen
- `src/lib/rows.ts` OCR-tekstblokken weer tot bonregels samenvoegen (naam links, prijs rechts)
- `src/lib/ocr.ts` ML Kit-tekstherkenning op het toestel
- `src/lib/split.ts` verdelen in centen
- `src/lib/payment.ts` betaalberichten en bunq.me-links
- `tests/logic.test.ts` tests: `npm test`

## Getest op echte bonnen

Acht echte bonfoto's (Wikimedia Commons en een L1-nieuwsartikel: ALDI, Lidl, Kruidvat, Albert Heijn, C1000 en drie horecabonnen) door een OCR-engine gehaald en door de bonnenlezer gestuurd (`tests/fixtures`, `npm test`):

- ALDI (47 artikelen), Lidl (32 artikelen, foto op zijn kop), Kruidvat en Albert Heijn: bedragen kloppen tot op de cent met het totaal.
- C1000 (scheef gefotografeerd, oude bon met twee prijskolommen): 8 van 9 regels goed, €0,30 statiegeld gemist. De app laat dan zien dat de som niet klopt met het totaal.
- Horeca: Eetcafé Prins Hendrik in Venlo (foto uit een L1-artikel), MacSweeneys in Brussel (Nederlandstalige bon met formulier en kassastrook naast elkaar) en Augustiner in München: alle regels en het totaal kloppen.
- Productnamen hebben soms een OCR-tikfout ("Kruicdlenboter"). Die kun je in de app aanpassen.

## Nog niet getest

- De OCR in de tests is RapidOCR en EasyOCR, niet ML Kit. ML Kit op een iPhone-foto zal vergelijkbaar of beter zijn, maar dat is niet gemeten.
- ML Kit-module (`@react-native-ml-kit/text-recognition`) gebruikt de oude React Native-architectuur; werkt naar verwachting via de compatibiliteitslaag in een EAS-build.

## Gecheckt

- bunq.me: `bunq.me/naam/12.40/omschrijving` wordt door bunq omgezet naar een betaalpagina met bedrag en omschrijving ingevuld.
- Tikkie: particulieren kunnen een Tikkie maken waarbij de betaler zelf het bedrag kiest (max. 30 betalingen per verzoek).
