# Idee con il prezzo: fonti e metodo (30 dicembre 2026)

Fase 2 dello studio di mercato del 29 dicembre 2026: per ogni evento 6-10 idee prese dalle
tendenze (social, Pinterest, siti di nozze), ognuna con un costo indicativo e il pulsante
«Aggiungi al budget». Dati in `src/features/events/celebrations/ideas.ts`, riquadro in
`BudgetIdeas.tsx`.

## Metodo

- Prezzi italiani in euro, come fascia «da… a…». Alcune idee sono a persona e vengono
  moltiplicate per gli invitati confermati della festa (o, se non ce ne sono, per tutti gli
  invitati in lista; con lista vuota, per le persone del budget di esempio).
- Altri paesi: stessa fascia moltiplicata per il livello dei prezzi e convertita nella moneta
  del paese, come i budget di esempio (`nationalBudgets.ts`). Arrotondamento a due cifre significative.
- «Aggiungi al budget» apre il modulo della spesa già compilato come **preventivo**, con
  l'importo a metà della fascia: l'utente può cambiarlo e decide se salvarlo. Se le spese sono
  in un'altra moneta l'importo resta vuoto. Nessuna migrazione: si usa la spesa che esiste già.
- Matrimonio, Battesimo e 18 anni hanno pagine proprie: idee solo da leggere.

## Prezzi con fonte

- Photo booth: festa privata 250-600 euro per 2-4 ore, compleanno da circa 200, aziendale 800-2.500
  (Lokki, https://www.lokki.rent/it/media/prix-location-photobooth).
- Guestbook audio: dispositivo in acquisto o noleggio 200-500 euro, numero dedicato 75-110
  (DiLei, https://dilei.it/matrimonio/guestbook-audio-matrimonio/2160593/).
- Animatore per bambini: 2 ore con un animatore 115-150 euro, con extra 175-250
  (Cronoshare, https://www.cronoshare.it/quanto-costa/animatore-bambini).
- Confettata: 3-10 euro a invitato, 150-300 euro per 50 persone
  (Matrimonio.com, https://www.matrimonio.com/articoli/la-confettata--c472).
- Fontane fredde: da 375 euro (fornitore su Matrimonio.com,
  https://www.matrimonio.com/animazione-matrimoni/danilo-fontane-fredde--e398567).
- Composizioni di palloncini: 50-120 euro a composizione (Areasosta,
  https://areasosta.com/faq/quanto-costano-le-composizioni-di-palloncini); l'arco è stimato 120-350.
- Tendenze 2026 (flower bar, canzone scritta per l'occasione, proiettore, video guestbook):
  Pinterest Wedding Trends 2026, https://newsroom.pinterest.com/news/wedding-trend-report-2026/.

## Prezzi stimati

Le altre fasce (cocktail bar, food truck, gite di gruppo, attività per addii, team building,
ledwall, fuochi, falconeria, sbandieratori, sponsorizzate, ecc.) sono stime ragionate su listini
e offerte italiane comuni a fine 2026, non medie di un sondaggio. In app è scritto che i prezzi
sono indicativi e vanno confermati con un preventivo.
