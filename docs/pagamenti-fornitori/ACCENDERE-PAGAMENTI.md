# Abbonamenti dei fornitori: pronti ma SPENTI

Stato: il codice è pronto, i pagamenti sono spenti (`config/flags.ts` → `payments_stripe: false`).
Finché resta `false` ogni indirizzo dei pagamenti risponde 409 `FEATURE_DISABLED`
prima di leggere chiavi, database o Stripe (test `src/app/api/monetization-disabled.test.ts`).

## Come funziona quando sarà acceso

1. Il fornitore (o la location, o il luogo di culto) apre **Pacchetti fornitori** e sceglie Base, Premium o Premium Plus, mensile o annuale.
2. Il server controlla che la scheda sia **sua** e che non abbia già un abbonamento attivo, prende il prezzo dal database (`subscription_packages`) e apre Stripe Checkout in modalità **abbonamento** (rinnovo automatico).
3. Stripe chiama `/api/stripe/webhook` a ogni fattura pagata (`invoice.paid`, anche i rinnovi): si registra il pagamento una volta sola (id fattura, indice unico) e la scheda riceve livello e scadenza (fine periodo + 2 giorni di margine).
4. Dal pannello fornitore il pulsante **Gestisci abbonamento** apre il portale Stripe: disdetta, carta, fatture.
5. Dopo una disdetta o un pagamento non riuscito la scheda resta attiva fino alla scadenza, poi il lavoro notturno `/api/cron/check-subscriptions` la riporta a gratuita.

Prezzi attuali nel database: Base 29,90 €/mese o 299 €/anno; Premium 69,90 / 699; Premium Plus 129,90 / 1.299.

Il livello pagato conta già nel catalogo (ordine "In evidenza", PR #117) e nel carosello (PR #139).

## Cosa serve per accenderlo (ognuno richiede il sì di Rocco)

1. **Vercel Pro**: il piano Hobby non permette uso commerciale.
2. **Account Stripe** intestato al titolare (dati fiscali, IBAN). Prima in modalità test.
3. Nel pannello Stripe:
   - Webhook verso `https://<sito>/api/stripe/webhook` con gli eventi `invoice.paid`, `invoice.payment_failed`, `customer.subscription.deleted`.
   - Portale clienti (Settings → Billing → Customer portal) con la disdetta attiva.
4. Variabili su Vercel (Production): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_SITE_URL`.
5. Fiscale: IVA e fatturazione elettronica italiana non sono gestite da Stripe da sole. Decidere con il commercialista (prezzi IVA inclusa o esclusa, fattura SdI). Stripe Tax è a pagamento.
6. Termini di servizio per i fornitori (rinnovo automatico, disdetta, recesso).
7. Aggiungere a `vercel.json` il cron giornaliero di `/api/cron/check-subscriptions`.
8. Mettere `payments_stripe: true` in `config/flags.ts` e aggiornare il test che oggi pretende `false`.

## Database

Migrazione `supabase/migrations/20270101090000_supplier_subscription_billing.sql`: solo due colonne
(`stripe_customer_id`, `stripe_subscription_id`), un vincolo unico su (`payment_provider`, `payment_id`) e due indici.
Nessun dato toccato. Rollback: `scripts/rollback/supplier-subscription-billing-rollback.sql`.
Attenzione: un merge su main la applica da solo a Production.

## Limiti voluti di questa prima versione

- Cambio piano con abbonamento in corso: si disdice e, a scadenza, se ne sceglie un altro (niente ricalcolo proporzionale).
- Nessun codice sconto.

## Galleria foto e video della scheda (richiesta di Rocco, 1 gennaio 2027)

Dal pannello fornitore ("Galleria foto e video della tua attività") chi ha un abbonamento attivo
aggiunge foto e video, che compaiono nella sua pagina pubblica (`/fornitori/<id>`).

| Piano | Foto | Video |
| --- | --- | --- |
| Gratuito | 0 | 0 |
| Base | 5 | 1 |
| Premium | 10 | 3 |
| Premium Plus | 40 | 10 |

- Foto: JPG/PNG/WEBP fino a 5 MB, nel bucket pubblico `catalog-showcase` sotto `gallery/`.
- Video: solo link YouTube o Vimeo, mostrati con il player ufficiale (YouTube in modalità privacy).
  Nessun file video sul nostro spazio, quindi nessun costo di archiviazione.
- Se l'abbonamento scade la galleria non si vede più ma resta salvata; torna visibile al rinnovo.
  Se il piano scende, si vedono solo le prime foto/video entro il nuovo limite.
- Alla cancellazione dell'account foto e righe vengono tolte.
- Migrazione `20270101100000_catalog_gallery_media.sql` (tabella nuova, solo server), rollback
  `scripts/rollback/catalog-gallery-rollback.sql` (i file `gallery/` vanno tolti con le API Storage).
- Nota: nel database il pacchetto Premium Plus promette "Galleria illimitata"; il limite è 40 foto e 10 video.
