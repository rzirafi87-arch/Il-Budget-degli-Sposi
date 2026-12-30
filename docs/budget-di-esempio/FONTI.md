# Budget di esempio per evento: fonti e metodo (29 dicembre 2026)

Richiesta di Rocco del 29 dicembre 2026: un budget nazionale di esempio per ogni evento,
prima per l'Italia e poi per gli altri paesi attivi. Dati in
`src/features/events/celebrations/nationalBudgets.ts`.

## Metodo

- **Italia**: per ogni festa un numero tipico di persone, un totale indicativo e la divisione
  per voce (le stesse voci guidate della festa). Sono stime ragionate, non medie di un sondaggio.
- **Altri paesi** (Spagna, Francia, Germania, Regno Unito, Stati Uniti, Emirati, Giappone,
  Messico, Brasile, India): stessa forma dell'evento, totale moltiplicato per il livello dei
  prezzi rispetto all'Italia (indici World Bank / Eurostat arrotondati) e convertito nella moneta
  del paese con cambi arrotondati di fine 2026. Tutto arrotondato a due cifre significative.
- Fascia mostrata: dal 60% al 160% del totale.
- Nulla viene salvato: l'utente può solo aprire il modulo del budget già compilato con il totale.

## Matrimonio, Battesimo e 18 anni

Hanno pagine proprie: l'esempio è solo da leggere (niente tasto per copiarlo nel budget).
Matrimonio 25.000 euro per 100 invitati, viaggio di nozze compreso (stampa 2025-2026: oltre
23.000-25.000 euro, https://dilei.it/matrimonio/quanto-costa-sposarsi-italia-2026/2218856/).
Battesimo 2.500 euro per 40 persone; 18 anni 2.500 euro per 60 persone in un locale.
Il Battesimo prende il paese salvato nel browser (scelto nella pagina degli eventi).

## Riferimenti italiani usati

- Prima Comunione: Federconsumatori (O.N.F.) 2017, 4.951-8.954 euro; ricevimento in agriturismo circa 30 euro a persona. https://www.investireoggi.it/comunione-quanto-costa-risparmiare/
- Festa di laurea: circa 650 euro a studente; buffet 30-60 euro a persona; corona d'alloro 40-80 euro. https://areasosta.com/faq/quanto-spendere-festa-di-laurea
- 18 anni: circa 500 euro per 30 invitati; buffet 20-30 euro a persona. https://dilei.it/lifestyle/mia-figlia-vuole-un-diciottesimo-da-sogno-come-spendere-meno/1687848/amp/
- Addio al nubilato: circa 869 euro in Italia, circa 1.470 euro all'estero (Panorama, aprile 2026). https://www.panorama.it/tempo-libero/viaggi/addio-al-nubilato-il-viaggio-ha-sostituito-la-festa-quanto-spendono-gli-italiani-e-dove-vanno-davvero
- Sagre e feste di paese: circa 1.000 euro di adempimenti per 110 persone, SIAE circa 150 euro, piano di sicurezza oltre 400 euro (Il Post, settembre 2026). https://ilpost.it/2026/09/28/sagre-feste-paese-organizzazione-costi-burocrazia

Per gli altri eventi (pensione, fidanzamento, proposta, aziendale, gala, concerti, fiere,
rievocazioni, eventi del Comune, discoteca, viaggio con gli amici) non è stata trovata una media
nazionale pubblicata: i totali partono da prezzi tipici a persona e dalle voci del modello.
Da rivedere con Rocco prima della pubblicazione.
