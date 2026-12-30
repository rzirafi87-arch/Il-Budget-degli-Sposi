'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabaseBrowser';
import { COUNTRIES } from '@/lib/loadConfigs';
import { emptyCelebrationPlan, celebrationTypeGroups, celebrationScenarios, chosenScenarios, scenarioFields, isCelebrationType, type CelebrationPlan, type CelebrationType } from './model';
import ScenarioPicker from './ScenarioPicker';
import { getCelebrationCopy } from './copy';
import { usePrivateEventPreview } from '@/components/PrivateEventPreview';
import { privateCreationDestination } from '@/lib/eventDestination';
import { eventLabel } from './navigationCopy';
import CelebrationGallery from './CelebrationGallery';

export const startCopy = {
  it: { groups: { private: 'Feste private', ceremonies: 'Cerimonie e traguardi', organized: 'Eventi aziendali e pubblici' }, title: 'Organizza una festa', type: 'Quale festa?', country: 'Nazione', create: 'Crea la festa', error: 'Creazione non riuscita. Riprova: la richiesta precedente non creerà duplicati.', auth: 'Accedi per creare la tua festa.', login: 'Accedi', uncertain: 'La richiesta precedente ha esito incerto. Ripristina i dati e riprova per evitare una seconda festa.', restore: 'Ripristina richiesta precedente' },
  en: { groups: { private: 'Private parties', ceremonies: 'Ceremonies and milestones', organized: 'Business and public events' }, title: 'Plan a celebration', type: 'Which celebration?', country: 'Country', create: 'Create celebration', error: 'Could not create the celebration. Retry without duplicating the previous request.', auth: 'Sign in to create your celebration.', login: 'Sign in', uncertain: 'The previous request is uncertain. Restore its details and retry to avoid a second celebration.', restore: 'Restore previous request' },
  fr: { groups: { private: 'Fêtes privées', ceremonies: 'Cérémonies et étapes', organized: 'Événements professionnels et publics' }, title: 'Organiser une fête', type: 'Quelle fête ?', country: 'Pays', create: 'Créer la fête', error: 'Création impossible. Réessayez sans dupliquer la demande précédente.', auth: 'Connectez-vous pour créer votre fête.', login: 'Se connecter', uncertain: 'Le résultat précédent est incertain. Rétablissez les données et réessayez pour éviter une seconde fête.', restore: 'Rétablir la demande précédente' },
  es: { groups: { private: 'Fiestas privadas', ceremonies: 'Ceremonias y logros', organized: 'Eventos de empresa y públicos' }, title: 'Organizar una fiesta', type: '¿Qué fiesta?', country: 'País', create: 'Crear fiesta', error: 'No se pudo crear. Reintenta sin duplicar la solicitud anterior.', auth: 'Inicia sesión para crear tu fiesta.', login: 'Iniciar sesión', uncertain: 'La solicitud anterior tiene resultado incierto. Restaura sus datos y reintenta para evitar otra fiesta.', restore: 'Restaurar solicitud anterior' },
  de: { groups: { private: 'Private Feiern', ceremonies: 'Zeremonien und Meilensteine', organized: 'Firmen- und öffentliche Veranstaltungen' }, title: 'Eine Feier planen', type: 'Welche Feier?', country: 'Land', create: 'Feier erstellen', error: 'Erstellen fehlgeschlagen. Wiederholen erzeugt keine doppelte Anfrage.', auth: 'Melde dich an, um deine Feier zu erstellen.', login: 'Anmelden', uncertain: 'Die vorige Anfrage ist ungeklärt. Stelle ihre Angaben wieder her, um eine zweite Feier zu vermeiden.', restore: 'Vorige Anfrage wiederherstellen' },
};
export default function CelebrationStart({ locale, initialType = 'birthday', onDirty }: { locale: string; initialType?: CelebrationType; onDirty?: (dirty: boolean) => void }) {
  const privatePreview = usePrivateEventPreview();
  const lang = Object.hasOwn(startCopy, locale) ? locale as keyof typeof startCopy : 'it';
  const s = startCopy[lang], router = useRouter();
  const [type, setType] = useState<CelebrationType>(initialType);
  const c = getCelebrationCopy(lang, type);
  const [role, setRole] = useState<'celebrant' | 'organizer'>(initialType === 'communion' ? 'organizer' : 'celebrant');
  const [scenarios, setScenarios] = useState<Pick<CelebrationPlan, 'scenario' | 'moreScenarios'>>({ scenario: 'undecided' });
  const scenario = scenarios.scenario;
  const [name, setName] = useState(''), [country, setCountry] = useState('IT');
  const [busy, setBusy] = useState(false), [error, setError] = useState<'error' | 'auth' | 'uncertain' | ''>('');
  const request = useRef<{ id: string; body: string } | null>(null), locked = useRef(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const dirty = busy || unconfirmed || !!name || type !== initialType || role !== 'celebrant' || scenario !== 'undecided' || country !== 'IT';
  useEffect(() => { onDirty?.(dirty); return () => onDirty?.(false); }, [dirty, onDirty]);
  useEffect(() => { if (!dirty) return; const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; }; window.addEventListener('beforeunload', guard); return () => window.removeEventListener('beforeunload', guard); }, [dirty]);
  async function create() {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError('');
    try {
      const { data, error: sessionError } = await getBrowserClient().auth.getSession();
      if (sessionError || !data.session?.access_token) { setError('auth'); return; }
      const plan = { ...emptyCelebrationPlan(type), role, ...scenarioFields(chosenScenarios(scenarios)), celebrantName: name.trim() };
      const body = JSON.stringify({ plan, country, locale: lang });
      // A lost response may have committed. Never create a second identity after edits.
      if (request.current && request.current.body !== body) { setError('uncertain'); return; }
      request.current ??= { id: crypto.randomUUID(), body };
      setUnconfirmed(true);
      const id = request.current.id;
      const response = await fetch('/api/my/celebration-create', { method: 'POST', headers: { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ eventId: id, ...JSON.parse(body) }) });
      if (response.status === 401) { setError('auth'); return; }
      if (!response.ok) throw Error();
      const result = await response.json();
      if (result.eventId !== id || result.eventType !== type) throw Error();
      setUnconfirmed(false); onDirty?.(false);
      // The server cookie has committed. Navigate even when browser storage is disabled.
      try { localStorage.setItem('eventType', type); localStorage.setItem('currentEventChangedAt', String(Date.now())); } catch { /* Optional cache. */ }
      router.replace(`/${lang}/anteprima/feste?eventId=${encodeURIComponent(id)}&type=${type}`);
      router.refresh();
    } catch { setError('error'); }
    finally { locked.current = false; setBusy(false); }
  }
  function restorePrevious() {
    if (!request.current) return;
    const previous = JSON.parse(request.current.body);
    setType(previous.plan.eventType); setRole(previous.plan.role); setScenarios({ scenario: previous.plan.scenario, moreScenarios: previous.plan.moreScenarios });
    setName(previous.plan.celebrantName); setCountry(previous.country); setError('');
  }
  const regions = new Intl.DisplayNames([lang], { type: 'region' });
  return <main className="mx-auto max-w-xl space-y-6 p-4"><h1 className="text-3xl font-serif">{s.title}</h1><p>{c.intro}</p>
    <CelebrationGallery type={type} scenario={scenario} locale={lang} />
    <form className="grid gap-4" onSubmit={e => { e.preventDefault(); void create(); }}><fieldset disabled={busy} className="grid min-w-0 gap-4">
      <label className="grid gap-1">{s.type}<select className="min-h-11 rounded-lg border p-3" value={type} onChange={e => {
        const next = e.target.value;
        if (isCelebrationType(next)) { setType(next); setScenarios(scenarioFields(chosenScenarios(scenarios).filter(item => celebrationScenarios(next).includes(item)))); if (next === 'communion') setRole('organizer'); return; }
        const destination = privateCreationDestination(lang, next);
        if (privatePreview && destination) window.location.assign(destination);
      }}>{celebrationTypeGroups.map(group => <optgroup key={group.id} label={s.groups[group.id]}>{group.types.map(value => <option key={value} value={value}>{c[value]}</option>)}</optgroup>)}{privatePreview && ['wedding', 'baptism', 'eighteenth'].map(value => <option key={value} value={value}>{eventLabel(lang, value)}</option>)}</select></label>
      <label className="grid gap-1">{c.role}<select className="min-h-11 rounded-lg border p-3" value={role} onChange={e => setRole(e.target.value as typeof role)}><option value="celebrant">{c.celebrant}</option><option value="organizer">{c.organizer}</option></select></label>
      <label className="grid gap-1">{c.name}<input className="min-h-11 rounded-lg border p-3" maxLength={120} value={name} onChange={e => setName(e.target.value)} /></label>
      <ScenarioPicker type={type} value={scenarios} onChange={setScenarios} label={c.scenario} labels={c as unknown as Record<string, string>} locale={lang} />
      <label className="grid gap-1">{s.country}<select className="min-h-11 rounded-lg border p-3" value={country} onChange={e => setCountry(e.target.value)}>{COUNTRIES.filter(item => item.available).map(item => <option key={item.code} value={item.code.toUpperCase()}>{regions.of(item.code.toUpperCase()) || item.label}</option>)}</select></label>
      <button type="submit" className="app-button app-button--primary min-h-11">{s.create}</button>
    </fieldset>{error && <p role="alert">{s[error]}{error === 'uncertain' && <> <button type="button" onClick={restorePrevious}>{s.restore}</button></>}{error === 'auth' && <> <a href={`/${lang}/auth`}>{s.login}</a></>}</p>}</form></main>;
}
