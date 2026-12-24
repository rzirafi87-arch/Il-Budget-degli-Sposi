# Materiali dei 15 eventi — 23 dicembre 2026

Questa cartella contiene i sorgenti editoriali: 15 eventi, 45 scenari, 317 chiavi e 1.585 testi nelle cinque lingue, 116 attività e i manifest delle 90 fotografie generate. I WebP si trovano nella radice del progetto, in `public/images/events/`.

Da un clone completo si può aprire `anteprima.html`: i collegamenti puntano agli asset nella radice del repository. Le 15 sottocartelle `eventi/` raccolgono percorso, testi, checklist, programmi, budget, inviti e manifest fotografici. I JSON di mappa usano percorsi del progetto; i manifest delle singole cartelle indicano la radice relativa.

I documenti Word, Excel e PDF, il pacchetto completo da consultare offline e i 90 PNG originali sono consegnati nei file salvati di App Matrimonio. Non sono duplicati in Git. I dati economici sono esempi fittizi, non dati degli utenti o prezzi di mercato.

Celibato e nubilato: implementazione privata nella PR101, codice 2ba9af8, CI completa 42/42 PASS. I primi 13 percorsi restano da integrare e collaudare individualmente. La disponibilità pubblica è disattivata. Il controllo della galleria è statico: il browser locale non è disponibile; non è un PASS browser mobile. Le prove browser autenticate della CI riguardano il planner, non questa galleria.

Il checksum si verifica dalla radice del repository con `sha256sum -c docs/eventi/materiali_20261223/SHA256SUMS.txt`. Non applicare migrazioni a un ambiente persistente o rilasciare senza il checkpoint del progetto.
