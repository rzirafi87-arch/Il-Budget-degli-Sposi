# Compleanno e 50 anni — 29 novembre 2026

Ripresa da PR98@5e7ea20. Nuovo branch feature/celebrations-20261129, PR99 draft; primo modello persistito a7d803c0b69dfd0ce66145911e2abd125e59787f2. HEAD main e PR95/97 osservati invariati rispetto al checkpoint precedente. Nessun merge, modifica dati/configurazioni o deploy app Production.

## In corso
Modello birthday/fifty:24 test PASS, parser unknown, data facoltativa, età/tema facoltativi per Compleanno e50 fisso per Cinquantesimo, ruolo organizzatore/festeggiato, scenari casa/ristorante/sala, programma/checklist relative e inviti IT/EN/FR/ES/DE senza note private. Scelte editoriali marcate proposta da revisionare.

API nuova celebration-plan e interfaccia dedicate in implementazione, con contesto evento autorevole, revisione ottimistica e mutazione atomica; nessun riuso delle vecchie API limit(1)/delete-then-insert. Registro e capacità pubbliche invariati. Endpoint e route /[locale]/anteprima/feste richiedono CELEBRATION_PREVIEW=1; default404. Non impostare questo flag su Preview collegata ai dati Production.

Nuova migrazione progettata esclusivamente per ambiente isolato; non applicata su QA condiviso né Production. Docker/psql non disponibili localmente; la prova SQL deve essere eseguita con un runtime Postgres isolato o restare dichiarata NON VERIFICATA. API mock non certifica lock/RLS/ACL reali.

## Limiti conservati
Backup DB e Storage vuoto PASS nel perimetro storico; configurazioni Auth/Vercel e recupero servizi restano STOP. Nessun nuovo Safari/iOS reale certificato. Budget/pagamenti/invitati/fornitori/location devono ancora essere integrati ai nuovi percorsi; nessun PASS funzionale complessivo dei due eventi.

## Prossima azione
Concludere test modello/API/UI e build; verificare migration e isolamento SQL se runtime disponibile. Salvare checkpoint remoto prima di un’altra fase impegnativa. Integrare creazione birthday/fifty e moduli finanziari condivisi solo in ambiente isolato, senza flag pubblico. Conservare i PASS dei tre eventi precedenti; regressioni soltanto per codice/dependenze modificati.

## Esiti implementazione
55 test mirati in5 suite PASS (24 dominio,7UI/copy,21API,3gate route), TypeScript e build PASS. Drill reale PostgreSQL WASM PGlite0.6.1 con dati sintetici:33 verifiche PASS, migrazione eseguita su fixture minima, revisioni/conflitti/idempotenza, autorizzazioni/ACL/RLS, alias e date nulle, rollback e acconti preesistenti invariati. Il primo errore di sintassi CASE rilevato dal drill è corretto; esito finale PASS. Non equivale a parità schema Supabase o concorrenza multi-connessione; nessuna applicazione remota. Runner scripts/tests/celebration-plans-pglite.mjs riproducibile; dipendenza installata solo scratch. Workflow dedicato isolato aggiunto, esito remoto da verificare dopo push.

## Candidato remoto
Codice1d7eeff1b304c79499a65bc0b52f7e31fce95015 persistito nella PR99. Run CI46244751691 avviato sullo stesso codice, non ancora classificato PASS al momento di questo checkpoint. Preview dpl_HHj3hgBubQCxmQg3eKxBxMFNm3iF in build; flag disattivato, nessuna Preview funzionale del planner dichiarata. Registrare il risultato terminale separatamente senza estendere il PASS sintetico al browser.
