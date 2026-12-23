# Candidato per i tester privati — 23 dicembre 2026

Stato: **anteprima pubblicata, non ancora consegnata ai tester**. Nessun invito o messaggio è stato inviato.

## Candidato

| Voce | Valore |
| --- | --- |
| Branch | `claude/project-thread-vxgrzk` (PR #106, bozza, base `feature/prewedding-events-20261221` / PR #101, che include la #100) |
| Commit | codice 249d27d (PR #106: categorie guidate + Laurea, Prima Comunione, Cresima), pubblicato su `cloud/restart-20261215` = 249d27d |
| Deployment | dpl_Hx9Zs3VL5eZD1eMAyrDcFu1bC7Bz, READY, Preview: https://il-budget-degli-sposi-i6xrlzteu-rzirafi87-archs-projects.vercel.app/it/anteprima/feste (alias stabile del branch: https://il-budget-degli-sposi-git-cloud-b5a093-rzirafi87-archs-projects.vercel.app/it/anteprima/feste) |
| Verifiche sul deployment | pagina privata servita (titolo "Anteprima feste", accesso, I tuoi eventi, Laurea, Prima Comunione, Cresima); API `/api/my/celebration-workspace` anonima risponde 401. Il ciclo autenticato è certificato dalla CI isolata, non ripetuto sul deployment |
| Backend | Supabase dedicato `qrfvnvixmbqtezrzjpeu` (Feste PR100), riattivato il 23 dic 2026 alle 18:56 ora italiana. `Preview QA` messo in pausa per restare nel piano gratuito (max 2 progetti attivi) |
| Ingresso | `/{lingua}/anteprima/feste` (it, en, fr, es, de) |
| Eventi | Matrimonio, Battesimo, Diciottesimo (percorsi esistenti); Compleanno, 50 anni, Addio al celibato, Addio al nubilato, Laurea, Prima Comunione, Cresima (planner privato) |

### Pubblicazione dell'anteprima

Gli override Vercel che collegano l'app al database feste e attivano `CELEBRATION_PREVIEW=1` valgono solo per il branch `cloud/restart-20261215`; un deployment di un altro branch non apre l'anteprima privata (404 per costruzione). Per questo, dopo il PASS della CI isolata (run 51401474485 su cd73641: schema completo, ciclo di vita, addii, concorrenza, browser autenticato in 5 lingue a 360/390px), il candidato è stato portato su `cloud/restart-20261215` con un avanzamento lineare (nessun force push, nessuna riscrittura).

Aggiornamento del 23 dic 2026, 20:05 ora italiana: CI isolata verde sul commit 249d27d (run 51408221320: sintetica, schema completo con prove SQL di Laurea/Comunione/Cresima, browser autenticato a 360/390px). Ledger controllato (69 voci, nessuna migrazione delle cerimonie) e applicata soltanto `pr100_20261223190000_ceremony_celebration_support` (sostituisce le stesse 6 funzioni, nessuna tabella o riga modificata); md5 delle 6 funzioni uguali al file; conteggi (1 utente, 2 eventi, 1 spesa, 1 categoria) e impronte di utenti ed eventi identici prima e dopo. Poi `cloud/restart-20261215` avanzato linearmente f984b46 → 249d27d.

Database feste, 23 dic 2026: ledger controllato (68 voci, migrazione degli addii assente) e applicata soltanto `pr100_20261221090000_prewedding_celebration_support` (sostituisce 6 funzioni, nessuna tabella o riga modificata). Il testo delle 6 funzioni in database coincide con il file (md5 verificati). Conteggi e impronte di utenti ed eventi identici prima e dopo: account e dati personali conservati.

Attenzione per il rilascio: dal 23 dic la PR #104 ha allineato le versioni delle migrazioni di main a Production e l'integrazione Supabase applica a Production ogni migrazione nuova unita a main. Un merge su main di questo lavoro vale anche come rilascio del database e richiede un sì esplicito del proprietario.

## Accesso dei tester

- Ogni tester usa un proprio account creato nell'ambiente dedicato (registrazione email/password dalla pagina dell'anteprima). Non condividere l'account personale del proprietario.
- I dati inseriti dai tester restano nel database dedicato; nessun dato di Production è coinvolto.

### Alternative gratuite per superare la protezione Vercel (nessuna attivata)

Il deployment Preview è protetto da Vercel Authentication: oggi lo apre solo chi è nel team Vercel.

| Opzione | Costo | Protezione | Note |
| --- | --- | --- | --- |
| **A. Link di condivisione del deployment** (consigliata) | gratuito | resta attiva per tutti gli altri; il link si può revocare | Generato dal pannello Vercel (Share) o dal connettore; i link creati dal connettore scadono dopo 23 ore. Vale per un singolo deployment: a ogni nuova versione serve un nuovo link. Dentro l'app resta obbligatorio l'accesso con account proprio |
| B. Aggiungere i tester al team Vercel | a pagamento (piano Pro) | invariata | Esclusa dal vincolo di costo zero |
| C. Disattivare Vercel Authentication sulle Preview | gratuito | rimossa per tutte le Preview | Sconsigliata: esporrebbe anche le Preview di altri branch |

Raccomandazione: opzione A, generando il link solo quando il proprietario indica chi invitare e per quanto tempo; nessun invio automatico.

Da verificare prima del primo tester: la registrazione con email sul database dedicato usa l'invio email gratuito di Supabase, che ha limiti orari bassi. Se la conferma email non arriva, l'alternativa è creare gli account dal pannello Supabase senza conferma.

## Scenari di prova

Ogni scenario va eseguito da smartphone (360–414 px) e, se possibile, anche da desktop. Annotare lingua, dispositivo e browser.

1. **Ingresso e scelta evento**: accedere, vedere l'elenco "I tuoi eventi", creare una nuova festa (Compleanno, 50 anni, celibato o nubilato), tornare all'elenco e riaprirla.
2. **Budget**: impostare il budget totale e la valuta; verificare che il riepilogo mostri Disponibile.
3. **Preventivo**: aggiungere una spesa come Preventivo scegliendo una categoria guidata; verificare che non conti come Impegnato ma compaia "In preventivo" nel riepilogo per categoria.
4. **Spesa confermata, acconto e saldo**: trasformare il preventivo in spesa confermata, registrare un acconto e poi il saldo; il pulsante di pagamento sparisce a saldo completato.
5. **Categoria personalizzata**: aggiungere una spesa con "Altro" e un nome proprio; riaprirla e verificare che il nome resti.
6. **Superamento budget**: inserire spese oltre il budget; deve comparire l'avviso con l'importo eccedente.
7. **Invitati**: aggiungere almeno tre invitati con risposte diverse; controllare il conteggio Confermati.
8. **Fornitori e location**: cercare nel catalogo, salvare un risultato con preventivo, aggiungere un contatto personale.
9. **Dettagli, programma, checklist e invito**: compilare data, luogo, programma; spuntare voci di checklist; copiare l'invito e verificare che non contenga note private.
10. **Persistenza e isolamento**: uscire, rientrare, ricaricare; aprire un secondo evento e verificare che spese e invitati non si mescolino.
11. **Modifiche non salvate**: iniziare una modifica e usare i collegamenti rapidi o il ritorno all'elenco; deve comparire la richiesta di conferma.
12. **Lingue**: ripetere 1–3 in almeno una lingua diversa dall'italiano; le categorie guidate devono essere tradotte.

## Criteri di accettazione

- Gli scenari 1–10 completati senza perdita di dati né errori bloccanti in almeno due lingue e su smartphone.
- Importi coerenti: Impegnato = somma delle spese confermate; Da saldare = Impegnato − Pagato; Disponibile = Budget − Impegnato.
- Nessun dato di un evento visibile in un altro; nessuna nota privata nell'invito.
- Messaggi di errore o conferma comprensibili, senza dettagli tecnici.

Classificazione delle segnalazioni: **bloccante** (perdita o errore di dati, impossibile proseguire), **funzionale** (comportamento sbagliato con alternativa), **rifinitura** (testi, aspetto, comodità).

## Problemi residui noti

Bloccanti per la consegna ai tester:

- Modalità di accesso dei tester esterni da decidere (vedi alternative sopra).

Rifiniture:

- Il modulo di modifica appare in cima alla sezione spese/invitati/contatti; ora riceve il focus, ma resta lontano dal pulsante premuto su pagine lunghe.
- Le spese salvate prima di questo lotto mantengono categoria "Spese e preventivi" e voce "Descrizione" del vecchio precompilato: si correggono modificandole.
- Matrimonio, Battesimo e Diciottesimo usano i propri percorsi: le categorie guidate di questo lotto riguardano i quattro planner festa.
- Safari/iOS reale non certificato.
- Laurea, Prima Comunione e Cresima: nel planner privato dal 23 dic (scenari, categorie, checklist, inviti in 5 lingue). Fuori perimetro e da progettare: due appuntamenti e conferme separate per proclamazione e festa (Laurea), festa con due famiglie e quote separate (Prima Comunione), conferme distinte per celebrazione e pranzo, pasti adulti/bambini come conteggio.
