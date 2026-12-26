# Celibato e nubilato — QA privata PASS e materiali conclusi, 23 dicembre 2026

Chi festeggia oppure amici, testimoni o futuro coniuge possono organizzare cena, giornata insieme o weekend. Programma anche su più giorni, checklist e inviti nelle cinque lingue; età non applicabile. Eventi, budget, spese, preventivi/pagamenti, invitati e contatti usano le tabelle canoniche e il contesto evento autorevole. Le note private sono escluse dagli inviti.

Codice applicativo verificato: 2ba9af8c759a6a9d86e4b79640ca9bd29048c6f3, tree 91f34fda69ffd6be5537475a6d2770ac39df66e0. PR101, branch feature/prewedding-events-20261221, base iniziale 05023f062d87ad2e35c42bfdd4550e361c5ea4c4 della PR100. Il successivo pacchetto materiali ab13cf26f6ad8c8c08ef48c466f8bc30625b63b9 non modifica quel codice. I PASS di questa sezione restano riferiti allo SHA storico. Il nuovo allineamento con la navigazione PR100 è descritto in ALLINEAMENTO_20261223.md, con verifiche separate sul candidato ab592c2e332763a517121f3f88c746f97ad96a31.

Verifiche locali: 126 test in 11 suite, TypeScript, build e 67 controlli PGlite PASS. Run 50786849917, job 156726964528: log letti, schema completo, lifecycle canonico dei nuovi tipi, transazioni/concorrenza/collisioni UUID, Auth e cleanup PASS. 42 casi autenticati nelle cinque lingue, Chromium a 360/390 px PASS, inclusi creazione, salvataggi, reload, logout/login, cambio evento e isolamento. Safari/iOS reale non certificato.

La migrazione 20261221090000_prewedding_celebration_support.sql sostituisce sei funzioni preservando ACL/RLS e calcoli monetari; applicata soltanto nello stack effimero dei test. Nessuna applicazione a QA condiviso, progetto persistente PR100 o Production. Tipi pubblici ancora disabilitati; route/API bloccate in Production. Non è stato attivato un percorso persistente dei due nuovi eventi da questa lavorazione.

Materiali completati: 15 eventi, 45 scenari, 317 chiavi/1.585 stringhe, 116 attività, 90 foto generate (45 coppie wide/mobile). Cartelle e sorgenti in docs/eventi/materiali_20261223; WebP in public/images/events. Originali PNG, dossier 48 pagine, Excel 10 fogli e catalogo 15 pagine nei file salvati di App Matrimonio. 45 budget e token nelle cinque lingue riconciliati; formule Excel e cambi di input PASS, 15 hyperlink conservati/verificati, impaginazione Word/PDF controllata. 90 asset decodificati e verificati con dimensioni e hash.

Galleria: sintassi JS, 15 eventi, 45 scene, 90 percorsi univoci e cinque lingue PASS statico. Il launcher Chromium locale non ha un binario utilizzabile: prova browser della galleria NON ESEGUITA. Nessuna estensione del PASS CI del planner a questa pagina.

I primi 13 percorsi restano specifiche editoriali: integrazione e QA applicativa dedicate ancora da eseguire. Le nuove fotografie e traduzioni attendono revisione del proprietario prima della pubblicazione. Backup/configurazioni e rilascio sono gate separati del progetto. Nessun servizio a pagamento, merge o modifica Production.
