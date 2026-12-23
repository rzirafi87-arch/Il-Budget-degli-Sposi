# Export configurazione Auth e variabili Vercel sensitive

Chiude i due blocchi residui del backup Production (PR #96, BACKUP_REALE_STATO.md).
Il workflow `production-auth-config-export.yml` fa solo richieste GET alla
Management API Supabase del progetto `vsguhivizuneylqhygfk`, cifra il risultato
con `recipient.pem` (stesso formato `production-backup-v1`, si decifra con
`decrypt-local.py`) e nei log scrive solo codici HTTP, conteggi e presenza.

## Cosa viene esportato
- `/config/auth`: template email, sessioni, rate limit, MFA, hook, SMTP, provider.
- `/api-keys?reveal=true`: chiavi API, compresa la secret key (fonte di `SUPABASE_SECRET_KEY`).
- Facoltativi: signing keys Auth, auth di terze parti, SSO, configurazione Data API, progetto.
- Il secret `PRODUCTION_RECOVERY_CONFIG_BUNDLE`, se presente, validato e incluso.

Gli utenti Auth (`auth.users`, identità, sessioni) sono già nel dump PostgreSQL
del 28/11 verificato con restore isolato.

## Secret da inserire (Settings > Secrets and variables > Actions)
1. `BACKUP_SUPABASE_ACCESS_TOKEN`: token personale da
   https://supabase.com/dashboard/account/tokens . Non è la password del database.
   Si può revocare subito dopo l'esecuzione.
2. `PRODUCTION_RECOVERY_CONFIG_BUNDLE`: JSON con i valori originali delle 7
   variabili Vercel sensitive (dal gestore password o dalla fonte, mai da
   Vercel, che non li rende leggibili). Per una variabile che in Production non
   è configurata, scrivere `{"non_configurato": true}`; i segnaposto ("...", "<...>", testi di esempio) sono rifiutati, così come un provider diverso da brevo/resend, un mittente che non è un indirizzo email, chiavi più corte di 20 caratteri e la chiave del provider scelto attestata come non configurata.
   Se l'originale non è recuperabile (tipicamente `BREVO_API_KEY` o `RESEND_API_KEY`),
   creare una chiave aggiuntiva nel pannello del provider, senza eliminare quella in uso,
   e scrivere `{"valore": "...", "nuova_chiave_ripristino": true}`. Il rapporto la
   registra come `NUOVA_CHIAVE_RIPRISTINO`: è utilizzabile per il ripristino ma non
   è il valore originale di Vercel.

```json
{
  "vercel_production": {
    "EMAIL_PROVIDER": "...",
    "EMAIL_FROM": "...",
    "EMAIL_FROM_NAME": "...",
    "BREVO_API_KEY": "...",
    "RESEND_API_KEY": {"non_configurato": true},
    "SUPABASE_SECRET_KEY": "...",
    "SUPABASE_JWT_SECRET": "..."
  }
}
```

Dopo l'inserimento, rieseguire il workflow della PR. Esito atteso nel log:
`AUTH_EXPORT=PASS`, `VERCEL_SENSITIVE_BUNDLE=COMPLETO`, `FINAL=PASS_CONFIG_COVERAGE`.
L'artifact cifrato resta 7 giorni: va copiato nello spazio privato dove è
conservato `Backup_Production_20261128_Checkpoint.enc`.
