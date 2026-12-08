# Splitbon MVP-plan

**Doel**: binnen een minuut na het afrekenen heeft iedereen een betaalverzoek voor precies wat hij had.

**Waarom dit kan winnen**: Tricount/Splitwise verdelen totalen; scannen per artikel is daar betaald of ontbreekt. Wel concurrentie op itemniveau in de App Store (o.a. BilliePay, SplitBill AI, Splitsies), dus onderscheid zit in Nederlandse bonnen goed lezen en de betaalstap (bunq.me/Tikkie/IBAN in één WhatsApp-bericht).

## Fase 1 (deze versie)
Foto/plak/handmatig, artikelen nakijken, mensen toevoegen, aantikken, berichten delen. Alles lokaal, geen account, geen server.

## Fase 2: OCR-kwaliteit (grootste risico)
1. EAS development build, 20 echte bonnen fotograferen (Albert Heijn, Jumbo, horeca, kassasystemen als Lightspeed/Untill).
2. Meten: % artikelen goed, totaal klopt.
3. Lager dan ~85%: overstappen op een vision-LLM via een kleine server (kost ~1 cent per bon, foto verlaat het toestel). Pas beslissen na meting.

## Fase 3: App Store
Icoon en naam vastleggen, privacylabel ("geen data verzameld" zolang alles lokaal blijft), TestFlight met vrienden, dan publiceren.

## Later
Fooi/servicekosten verdelen, groepen onthouden, contacten kiezen, Android.
