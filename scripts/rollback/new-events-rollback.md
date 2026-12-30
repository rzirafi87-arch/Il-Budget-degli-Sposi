# Rollback delle nove feste nuove

La migrazione `20261226190000_new_event_types_celebration_support.sql` (Gender reveal, Baby shower, Pensionamento, Fidanzamento, Proposta, Evento aziendale, Bar/Bat Mitzvah, Quinceañera, Evento culturale/benefico/gala) sostituisce soltanto le sei funzioni delle feste: nessuna tabella, colonna o riga cambia.

Per tornare alle funzioni precedenti:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261226150000_anniversary_celebration_support.sql
```

Il file è idempotente. Dopo il rollback gli eventi di questi nove tipi già creati restano nel database ma non si aprono più nel planner: prima di farlo, contarli con
`select event_type, count(*) from public.events where event_type in ('gender-reveal','baby-shower','retirement','engagement-party','proposal','corporate','bar-mitzvah','quinceanera','charity-gala') group by 1;`.

Per il codice basta ridistribuire il deployment precedente; senza il codice nuovo questi eventi tornano "Coming soon".

`scripts/rollback/feste-release-rollback.sql` (rollback completo delle feste) elimina anche queste funzioni, quindi resta valido.
