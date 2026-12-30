# Prossima fase dopo la prova personale — 23 dicembre 2026

L'utente ha completato l'accesso e riferisce che l'anteprima sembra funzionare. È un primo riscontro personale positivo; la revisione completa e il lancio pubblico restano attività distinte. Le prove tecniche PASS e i loro limiti rimangono nel rapporto del 21 dicembre, ANTEPRIMA_PRIVATA.md.

## Stato verificato

| Percorso | Evidenza disponibile | Lavoro successivo |
| --- | --- | --- |
| Matrimonio e Battesimo | PR94 a4bd47f, PASS QA conservati; PR aperta | Preservare i percorsi e verificare le regressioni delle parti coinvolte nell'integrazione |
| Diciottesimo | PR95 98a1aebe, PASS QA conservati; PR aperta | Preservare programma, pagamenti, checklist e contesto evento |
| Compleanno e 50 anni | PR100 bfe2ce8, Preview privata collaudata; accesso personale verificato | Integrazione coerente del percorso, revisione dell'esperienza e collaudo del nuovo candidato |
| Recupero prima del rilascio pubblico | PR97 e29e4c9, STOP configurazioni | Export completo Auth, valori originali Vercel mancanti e verifica di recupero dei servizi |

Le quattro PR sono state rilette il 23 dicembre: HEAD invariati. I riferimenti non certificano nuovamente tutti i flussi sul medesimo candidato. Account, sessione e dati della revisione personale vanno conservati.

## Primo lotto completato: ingresso e navigazione coerenti

Obiettivo: l'utente riconosce l'evento attivo, ritrova le proprie feste e raggiunge budget, spese, invitati, contatti e programma con indicazioni coerenti da smartphone. Il primo candidato deve collegare i cinque eventi già sviluppati mantenendo il perimetro privato.

Riscontri sul codice di PR100, invariato dalla verifica precedente:

- `src/app/[locale]/anteprima/feste/page.tsx` protegge la Preview con CELEBRATION_PREVIEW e nega Production. Questo perimetro resta la destinazione del lotto.
- `CelebrationHub.tsx` gestisce selezione autorevole, login/logout e protezione delle modifiche; i due eventi usano il percorso dedicato `/anteprima/feste`.
- `CelebrationWorkspace.tsx` contiene dashboard, budget, preventivi/spese, pagamenti, invitati e contatti in un'unica pagina lunga. Le categorie delle nuove spese sono campi liberi. Navigazione per sezione e categorie guidate sono miglioramenti da progettare.
- `CelebrationPlanner.tsx` contiene dati festa, programma, checklist e invito testuale. Documenti, esportazioni e altre funzioni del Matrimonio non sono certificati per questi due planner: valutarli in base al bisogno dell'evento.
- `src/lib/eventDestination.ts` distingue attualmente Battesimo e dashboard generica; il percorso privato delle celebrazioni è gestito localmente dal relativo Hub. L'allineamento deve rispettare selezione server, autorizzazioni e flag della Preview.
- `src/lib/eventTypeCapabilities.ts` conserva birthday/fifty come COMING_SOON nel percorso pubblico. La presenza dei flag storici in `config/flags.ts` non dimostra l'attivazione completa di un evento.

Consegna: candidato su branch isolato, mappa di ingresso e ritorno per i cinque eventi, controlli mirati di selezione/salvataggio/rientro e mobile 360/390 nelle cinque lingue interessate, anteprima collegata al solo backend dedicato. Le capability pubbliche richiedono un checkpoint distinto. Conservare i PASS precedenti e ripetere i controlli coinvolti nelle modifiche.

## Candidato per i tester privati

Dopo il primo lotto, preparare una consegna identificata da link, commit, eventi disponibili, accessi privati e scenari di prova riproducibili. Il criterio di uscita è completare creazione, budget, spesa/preventivo, acconto/saldo, invitati, programma e rientro, con isolamento tra eventi. Distinguere errori bloccanti, errori funzionali e osservazioni d'uso.

La revisione personale già avviata può proseguire sull'anteprima consegnata. I PASS mobili disponibili riguardano Chromium a viewport ridotto; un nuovo collaudo Safari/iOS reale va registrato soltanto quando eseguito. Questo piano non invia inviti o messaggi ai tester.

## Eventi successivi

Ordine proposto: Laurea; Prima Comunione e Cresima; addio al celibato e addio al nubilato. La Laurea può riusare la base festa; Comunione e Cresima richiedono ruoli e momenti della cerimonia; gli addii richiedono un modello esplicito di chi organizza e per chi. Ogni evento conserva testi, categorie e checklist pertinenti, condividendo la stessa qualità tecnica.

Prima di ciascuna integrazione: verificare branch concorrenti e versione attuale dei pacchetti editoriali/fotografici, recuperare le scelte approvate, mappare contenuti e moduli, poi collaudare il percorso completo. L'esistenza di Word, Excel o fotografie non equivale a integrazione o PASS applicativo. Le fotografie sono seguite nel loro pacchetto dedicato; questo lotto non le rigenera.

## Rilascio pubblico

Completare il gate di recupero della PR97, riesaminare gli avvisi di sicurezza già registrati e presentare un checkpoint completo prima del rilascio pubblico. Restano invariati i vincoli su costi, ambienti condivisi e Production.

Il lavoro dell'assistente segue sviluppo, esperienza utente, contenuti e verifiche del progetto. Ogni decisione parte da un percorso concreto e da evidenze del codice. Il primo lotto di ingresso e navigazione è ora implementato e verificato sul codice aae9beb: rapporto NAVIGAZIONE_CINQUE_EVENTI.md, run51337497269 SUCCESS, nuova Preview READY. Restano rifiniture e consegna ai tester, integrazioni successive e gate per il rilascio pubblico. Per gli addii verificare prima il branch separato feature/prewedding-events-20261221 già osservato in sviluppo.
