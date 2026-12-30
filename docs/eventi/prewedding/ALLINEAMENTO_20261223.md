# Addii e navigazione condivisa — 23 dicembre 2026

## Candidato applicativo

Codice: `ab592c2e332763a517121f3f88c746f97ad96a31`, tree `8bd7c94132b98b8ef1b996e97ffe4ae7d6216f3d`. PR101, branch `feature/prewedding-events-20261221`.

Il merge conserva il pacchetto fotografico/editoriale `ab13cf26f6ad8c8c08ef48c466f8bc30625b63b9` e il codice di navigazione PR100 `aae9beb4b906e96503ccaff0eead3a123f5c719a`. Risolti i tre conflitti in CelebrationHub, CelebrationStart e nel test lifecycle. Le successive note PR100 `38b33e7a820a572f5e091130eaeeb3659ea96e18` modificano esclusivamente documentazione e sono conservate separatamente nel commit conclusivo.

## Comportamento verificato localmente

- La selezione autorizzata dal server e il rientro ordinario riconoscono sette tipi: Matrimonio, Battesimo, Diciottesimo, Compleanno, 50 anni, addio al celibato e addio al nubilato.
- Gli addii usano lo stesso ingresso privato delle feste, con etichette nelle cinque lingue e scelta fra chi festeggia e amici, testimoni o futuro coniuge.
- La scelta dello scenario viene riportata a “Da decidere” quando si cambia verso un evento per cui lo scenario precedente non è valido.
- Restano la navigazione per sezioni, l'apertura dei dettagli, la protezione delle modifiche non salvate e la selezione autorevole aggiunte da PR100.
- I guard pubblici conservano gli eventi non pronti come Coming Soon; il flag di anteprima rimane server-side e disabilitato in Production.

Le sei regressioni di routing dei due nuovi tipi sono state prima riprodotte e poi corrette tramite il predicato canonico `isCelebrationType`. Aggiornati inoltre i tre test che contavano i vecchi 18 tipi: i tipi pubblicamente elencati sono ora 20, dei quali 19 Coming Soon. Questo conteggio non abilita la registrazione dei nuovi eventi.

## Verifiche

| Controllo | Esito |
| --- | --- |
| Jest locale completo | PASS: 1.172 test, 167 suite |
| TypeScript locale | PASS |
| Build locale con credenziali sintetiche | PASS |
| CI sintetica, run 51398367019 | PASS: 1.172 test, 167 suite, TypeScript e 67 controlli PGlite |
| Schema completo, Auth e browser | PASS: 44 casi Chromium, cleanup completato |

Log dei job 158810861372 e 158810861854 letti: creazione canonica, spese/pagamenti, concorrenza, collisioni UUID, Auth e cleanup PASS. Il browser ha superato 44 casi in 6,7 minuti: 40 lifecycle delle quattro feste nelle cinque lingue a 360/390 px, due prove di selezione/rientro fra sette eventi e due prove di sicurezza/cleanup. Lo stack Supabase temporaneo è stato distrutto. Rapporto dettagliato: ESITO_ALLINEAMENTO_20261223.json. Safari/iOS reale richiede una prova distinta. Il job recovery-inputs verifica soltanto la presenza di input protetti; il suo successo non certifica backup o copertura delle configurazioni.

## Materiali e limiti del rilascio

Materiale completo dei 15 eventi: 45 scenari, 90 foto generate, testi in cinque lingue, checklist, programmi, esempi d'invito e budget. Sorgenti e WebP sono sul branch; dossier Word, Excel, catalogo PDF, pacchetto completo e originali PNG sono nei cinque file salvati di App Matrimonio.

I file finali dei materiali conservano l'audit del codice storico `2ba9af8`: non attribuiscono automaticamente il vecchio PASS a questo candidato. La galleria fotografica è stata verificata staticamente; nessun PASS browser viene esteso a quella pagina. La documentazione dei 13 ulteriori percorsi è materiale di integrazione e non certifica la loro QA applicativa.

La migrazione dei due addii è eseguita soltanto negli stack effimeri CI. Nessuna modifica al backend persistente della PR100, agli account di revisione personale, a main o a Production; nessun merge della PR o attivazione pubblica. Il gate di recupero/configurazioni del progetto resta separato.
