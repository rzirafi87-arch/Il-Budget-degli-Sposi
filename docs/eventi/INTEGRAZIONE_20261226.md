# Integrazione dei materiali e dei 20 eventi — checkpoint 26 dicembre 2026

Branch `claude/project-thread-s2z8zq`, PR #115 (bozza, base `main` ead1eb2). Nessun merge, nessuna migrazione in Production.

## 1. Materiali integrati (pacchetto `docs/eventi/materiali_20261223`)

| Materiale | Nel pacchetto | Usato nell'app | Dove |
|---|---|---|---|
| Eventi aggiuntivi | 15 | 15 | planner feste (`src/features/events/celebrations`) |
| Scenari organizzativi | 45 | 45 | programmi e spese suggerite (`editorialPlans.generated.ts`) |
| Attività (checklist) | 116 | 116 | checklist con id stabili e scadenze relative |
| Momenti di programma | 189 | 189 | "Programmi suggeriti" |
| Voci di budget d'esempio | 270 | 270 come voci, 0 importi salvati | "Spese suggerite" (importi solo in anteprima) |
| Fotografie (WebP 16:9 + 4:5) | 90 file, 45 scene | 45 scene / 90 file | carosello in cima alla festa (PR #113) e anteprima del programma scelto |
| Chiavi editoriali (`copy`) | 317 × 5 lingue = 1.585 testi | 264 chiavi già nei testi dell'app + promemoria e ringraziamento | vedi sezione 4 |
| Testi di checklist/programmi/scenari dei JSON per evento | 116 + 189 + 45 etichette × 5 lingue = 1.750 testi | 1.750 | generati dai JSON |

I documenti Word/Excel/PDF restano fonti di consultazione: i loro contenuti sono già nei JSON del pacchetto.

## 2. Stato reale dei 20 eventi

Legenda: ✅ raggiungibile, salvabile e coperto da test; ◐ parziale; — non presente.

| # | Evento | Percorso | Checklist | Programma | Budget e pagamenti | Invitati | Fornitori/location | Inviti/promemoria | Foto | 5 lingue | Funzione specifica |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 01 | Matrimonio | app principale | esistente, non modificato in questo lotto ||||||||||
| 02 | Battesimo | planner dedicato | esistente, non modificato in questo lotto ||||||||||
| 03 | Prima Comunione | feste | ✅ 8 attività | ✅ 3 modelli | ✅ + quote due famiglie | ✅ celebrazione/pranzo, menù | ✅ | ✅ invito, promemoria, grazie | ✅ | ✅ | rimborsi tra famiglie ◐ (quote sì, rimborsi no) |
| 04 | Cresima | feste | ✅ 8 | ✅ 3 | ✅ | ✅ celebrazione/pranzo | ✅ | ✅ | ✅ | ✅ | padrino/madrina ◐ (nelle note, nessun campo) |
| 05 | Laurea | feste | ✅ 8 | ✅ 3 | ✅ | ✅ proclamazione/festa separate | ✅ | ✅ | ✅ | ✅ | data proclamazione distinta ◐ |
| 06 | Anniversario | feste | ✅ 8 (rinnovo solo se scelto) | ✅ 3 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | rinnovo promesse facoltativo ✅ |
| 07 | Gender Reveal | feste | ✅ 8 | ✅ 3 | ✅ | ✅ | ✅ | ✅ (nessun dettaglio rivelato) | ✅ | ✅ | tutela sorpresa ✅ (messaggi solo da campi pubblici) |
| 08 | Compleanno | feste | ✅ 6 standard | manuale | ✅ | ✅ | ✅ | ✅ invito | — nessuna foto vera | ✅ | — |
| 09 | 50 anni | feste | ✅ 6 standard | manuale | ✅ | ✅ | ✅ | ✅ invito | — nessuna foto vera | ✅ | — |
| 10 | Pensionamento | feste | ✅ 8 | ✅ 3 | ✅ + quota per confermato | ✅ | ✅ | ✅ | ✅ | ✅ | regalo collettivo ◐ (quota sì, raccolta no) |
| 11 | Diciottesimo | planner dedicato | esistente, non modificato in questo lotto ||||||||||
| 12 | Baby Shower | feste | ✅ 8 | ✅ 3 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | giochi/lista regali facoltativi ◐ (voce di spesa) |
| 13 | Fidanzamento | feste | ✅ 8 | ✅ 3 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| 14 | Proposta | feste | ✅ 8 | ✅ 3 (momenti riservati) | ✅ | ✅ | ✅ | ✅ (nessun avviso automatico) | ✅ | ✅ | gestione riservata ✅ |
| 15 | Bar/Bat Mitzvah | feste | ✅ 8 | ✅ 3 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| 16 | Quinceañera | feste | ✅ 8 | ✅ 3 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| 17 | Evento aziendale | feste | ✅ 8 | ✅ 3 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ruoli e approvazioni — |
| 18 | Gala/benefico/culturale | feste | ✅ 8 | ✅ 3 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | sponsorizzazioni/promesse/incassi — |
| 19 | Addio al celibato | feste | ✅ 6 | ✅ 3 (più giorni) | ✅ + quota per confermato | ✅ | ✅ | ✅ | ✅ | ✅ | quote ✅, programma più giorni ✅ |
| 20 | Addio al nubilato | feste | ✅ 6 | ✅ 3 (più giorni) | ✅ + quota per confermato | ✅ | ✅ | ✅ | ✅ | ✅ | quote ✅, programma più giorni ✅ |

Il cambio evento senza perdita di dati è coperto dal menu "Cambia evento" (PR #112, #114) e dalla prova Playwright `e2e/celebration-lifecycle.spec.ts`.

## 3. PR aperte

| PR | Contenuto | Stato rispetto a main | Azione |
|---|---|---|---|
| #77 | Chiusura menu utente | mancante | recuperata in #115 |
| #79 | Idea di Budget bloccata, Modifica, conferma | mancante | recuperata in #115 |
| #83 | Content-Security-Policy e header | mancante | recuperata in #115 (host esterni lato browser verificati: solo Google Analytics e Supabase) |
| #87 | Errori invitati senza dettagli interni | già incorporata | chiudibile |
| #88 | Idea di Budget atomica | già incorporata (route e migrazione identiche) | chiudibile |
| #89 | Salvataggio atomico dettagli evento | già incorporata (route e migrazione identiche) | chiudibile |
| #76 | Catalogo fornitori, categorie, duplicati | mancante | **da decidere**: la migrazione modifica righe del catalogo in Production (duplicati nascosti, stato di verifica) |
| #75 | HANDOFF.md | mancante (solo documento) | facoltativa |
| #91, #92, #93, #95 | vecchi rami Diciottesimo/Battesimo/Matrimonio tester | superate (contenuto su main, migrazioni rinominate da #104) | chiudibili |
| #98, #99, #100, #106 | catena feste | già incorporate (nessuna differenza da main) | chiudibili; #100 resta il ramo dell'anteprima |
| #97, #103 | backup Production | separate | seguite dal thread del backup |
| #108 | evidenze rilascio feste | solo documento | separata |
| #5, #6, #7, #15 | rami di ottobre/novembre 2025 | superate | chiudibili |

Nessuna PR è stata chiusa: la chiusura spetta a Rocco.

## 4. Ancora mancante

- Rimborsi tra le due famiglie della Comunione (oggi: quote calcolate, nessun registro dei rimborsi).
- Laurea: data e ora della proclamazione distinte dalla festa (oggi una sola data; le conferme sono già separate).
- Cresima: campo padrino/madrina.
- Aziendale: ruoli organizzativi e approvazioni. Gala: sponsorizzazioni, promesse e incassi separati dalle spese.
  Questi richiedono nuove colonne o tabelle (migrazioni additive) e vanno progettati con Rocco.
- Compleanno e 50 anni: nessuna foto vera nel materiale.
- 53 chiavi editoriali comuni non usate testualmente: l'app ha già testi equivalenti (salvataggio, conflitto, copia, categorie); restano i messaggi "aggiornamento" e "salva la data".

## 5. Verifiche

Locali: TypeScript, ESLint senza errori, Jest (tutte le suite), validatore SQL in PGlite.
CI su #115: vedi la PR (stack Supabase isolato, test SQL `database/tests/editorial_checklists.sql`, Playwright 5 lingue a 360/390 px).

## 6. Piano di pubblicazione

1. CI verde su #115.
2. Anteprima: migrazione `20261226220000` sul DB feste (prefisso `pr100_`, solo funzione, dati verificati prima e dopo), poi avanzamento lineare di `cloud/restart-20261215`.
3. Prova di Rocco in anteprima.
4. Con il sì esplicito di Rocco: merge di #115 su main → deploy Production e migrazione applicata in automatico.
5. Controlli dopo il rilascio: 72 migrazioni in Production, conteggi utenti/eventi/spese invariati, pagina feste 200.
6. Rollback: codice al deploy precedente; DB rieseguendo la funzione di `20261226190000`.

## 7. Aggiornamento 26 dicembre, 23:10 (ora italiana)

- PR #115 pubblicata con il sì di Rocco: main 21eae89, deploy Production `dpl_2gFoYW3ZgQCmtrko7izugGSuK16K` READY, pagina feste 200. Production: 72 migrazioni (head 20261226220000), dati invariati (16 utenti, 27 eventi, 764 spese, 0 invitati, 0 piani). Rollback codice: `dpl_CSpFM3BzSMC5okTTZVCfoHHxrqiC` (ead1eb2).
- PR #76 chiusa su richiesta di Rocco (non tocca il catalogo online); ramo conservato.
- In corso, ramo `claude/feste-funzioni-specifiche` (049eedf, non pubblicato): dettagli per evento salvati nel piano (chiave facoltativa `details`): proclamazione Laurea, padrino/madrina Cresima, rimborsi tra famiglie della Comunione, squadra e approvazione del budget dell'evento aziendale, sponsor/promesse/somme ricevute del gala. Migrazione `20261227090000_celebration_event_details` (solo funzioni di validazione). Test Jest e SQL scritti, PGlite PASS; manca la CI e la revisione con Rocco.
