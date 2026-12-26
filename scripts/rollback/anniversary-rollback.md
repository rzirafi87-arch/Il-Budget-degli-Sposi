# Rollback dell'Anniversario di matrimonio

La migrazione `20261226150000_anniversary_celebration_support.sql` sostituisce soltanto le sei funzioni delle feste: nessuna tabella, colonna o riga cambia.

Per tornare alle funzioni precedenti, nello stesso ordine:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261223190000_ceremony_celebration_support.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261224090000_ceremony_guest_details.sql
```

Entrambi i file sono idempotenti. Dopo il rollback gli eventi `anniversary` già creati restano nel database ma non si aprono più nel planner: prima di farlo, contarli con `select count(*) from public.events where event_type='anniversary';`.

Per il codice basta ridistribuire il deployment precedente; senza il codice nuovo l'Anniversario torna "Coming soon".

`scripts/rollback/feste-release-rollback.sql` (rollback completo delle feste) elimina anche queste funzioni, quindi resta valido.
