'use client';
import { useState } from 'react';
import type { CelebrationLocale, CelebrationPlan, CelebrationType } from './model';
import { editorialPlanFor, editorialScenarioKey, editorialText, programmeFromTemplate } from './editorial';
import { editorialCopy, fill } from './editorialCopy';
import { imagesFor } from './images';

type Props = { plan: CelebrationPlan; eventType: CelebrationType; locale: string; disabled: boolean; onApply: (programme: CelebrationPlan['programme']) => void };

/** Editorial programme templates: preview first, then copy into the editable programme (saved with the plan). */
export default function ProgrammeTemplates({ plan, eventType, locale, disabled, onApply }: Props) {
  const editorial = editorialPlanFor(eventType), t = editorialCopy(locale);
  const [picked, setPicked] = useState<string | null>(null), [notice, setNotice] = useState('');
  if (!editorial) return null;
  const key = picked ?? editorialScenarioKey(eventType, plan.scenario);
  const scenario = editorial.scenarios.find(s => s.key === key) ?? editorial.scenarios[0];
  const appScenario = Object.entries(editorial.scenarioMap).find(([, value]) => value === scenario.key)?.[0];
  const image = appScenario ? imagesFor(eventType, appScenario)[0] : undefined;
  const lang = (['it', 'en', 'fr', 'es', 'de'].includes(locale) ? locale : 'it') as CelebrationLocale;
  const multiDay = scenario.moments.some(m => m.day > 0);
  function apply() {
    const programme = programmeFromTemplate(plan, scenario, locale);
    if (!programme) { setNotice(t.needDate); return; }
    if (plan.programme.length && !window.confirm(fill(t.replaceConfirm, { count: plan.programme.length }))) return;
    onApply(programme); setNotice(t.programmeApplied);
  }
  return <section className="grid min-w-0 gap-3 rounded-2xl border bg-sage-50 p-4" aria-labelledby="programme-templates">
    <h2 id="programme-templates" className="text-xl font-semibold">{t.suggested}</h2>
    <p className="text-sm">{t.suggestedHint}</p>
    <div className="flex flex-wrap gap-2" role="group" aria-label={t.pick}>{editorial.scenarios.map(s =>
      <button key={s.key} type="button" aria-pressed={s.key === scenario.key} disabled={disabled} onClick={() => { setPicked(s.key); setNotice(''); }}
        className={`app-button min-h-11 ${s.key === scenario.key ? 'app-button--primary' : 'app-button--outline'}`}>{editorialText(s.label, locale)}</button>)}
    </div>
    {image && <picture><source media="(max-width: 640px)" srcSet={image.mobile} /><img src={image.wide} alt={image.alt[lang]} width={image.width} height={image.height} loading="lazy" decoding="async" className="block aspect-[4/5] w-full rounded-xl object-cover sm:aspect-video" /></picture>}
    <ol className="grid gap-2">{scenario.moments.map((m, i) =>
      <li key={`${m.stage}-${i}`} className="flex min-w-0 gap-3 rounded-xl border bg-white p-3">
        <span className="w-24 shrink-0 text-sm font-semibold">{multiDay && `${fill(t.dayLabel, { n: m.day + 1 })} · `}{m.time ?? t.openTime}</span>
        <span className="min-w-0 break-words">{editorialText(m.label, locale)}{m.private && <small className="ml-2 rounded bg-sage-100 px-2">{t.privateMoment}</small>}</span>
      </li>)}
    </ol>
    <button type="button" className="app-button app-button--outline min-h-11" disabled={disabled} onClick={apply}>{t.useProgramme}</button>
    {notice && <p role="status">{notice}</p>}
  </section>;
}
