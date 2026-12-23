# Esito backup Production — 23 dicembre 2026

**Chiuso con eccezione accettata, non PASS completo.** Rocco ha deciso di non
raccogliere i valori delle variabili Vercel sensitive. Integra
`docs/releases/2026-11-27/BACKUP_REALE_STATO.md` (commit 568c700, PR #96).
Nessun valore o dato personale in questo documento.

## Coperto
- **Database e utenti Auth**: dump del 28/11/2026 (`Backup_Production_20261128_Checkpoint.enc`,
  SHA256 89069e5f…1b0ff), restore isolato verificato: 108 tabelle, RLS/ACL,
  ruoli, `auth.users` e identità inclusi. Storage: 1 bucket, 0 oggetti.
- **Configurazione Auth e chiavi API**: export in sola lettura del 23/12/2026
  16:55 UTC (17:55 ora italiana), run 51387669285, PR #103. Endpoint tutti HTTP 200:
  config Auth (244 impostazioni: 14 template, 14 oggetti email, sessioni, 7 rate limit,
  11 MFA, 21 hook, SMTP, provider), 4 chiavi API compresa la secret key,
  signing keys, auth di terze parti, SSO, Data API, progetto.
  Artifact cifrato `production-encrypted-config-51387669285` (id 17683624605,
  digest sha256:901f3099…cb85c3), formato `production-backup-v1`, decifrabile con
  `scripts/backup/decrypt-local.py`. **Scade il 30/12/2026 alle 17:55 ora italiana**:
  va scaricato dalla pagina del run e conservato accanto al pacchetto del 28/11.

## Eccezione accettata
Valori originali delle 7 variabili Vercel sensitive NON raccolti:
EMAIL_PROVIDER, EMAIL_FROM, EMAIL_FROM_NAME, BREVO_API_KEY, RESEND_API_KEY,
SUPABASE_SECRET_KEY, SUPABASE_JWT_SECRET. Vercel non li rende leggibili.
In caso di ripristino:
- mittente e provider email vanno reimpostati a mano;
- le chiavi Brevo/Resend vanno ricreate nei pannelli dei provider;
- `SUPABASE_SECRET_KEY` è nell'export del 23/12 (fonte Supabase); il legacy JWT
  secret non è leggibile via API e va ripreso dal pannello o le chiavi ruotate.
Rocco ha indicato che a fine progetto tutte le chiavi saranno sostituite.

## Note operative
- Il secret `BACKUP_SUPABASE_ACCESS_TOKEN` non contiene più il token (sovrascritto
  per errore il 23/12): un nuovo export richiede di reinserirlo.
- Nessun merge, migrazione o scrittura in Production durante questo lavoro.
- Migrazioni B54 (20261123131655) e B57 (20261123131705) già registrate in
  Production dal 23/11, testo identico ai file della PR #86.
