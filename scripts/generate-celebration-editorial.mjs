#!/usr/bin/env node
// Builds src/features/events/celebrations/editorialPlans.generated.ts from the editorial
// package in docs/eventi/materiali_20261223/eventi (checklist, programmi, budget).
// Run: node scripts/generate-celebration-editorial.mjs  (the output is committed).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const source = join(root, 'docs/eventi/materiali_20261223/eventi');
const target = join(root, 'src/features/events/celebrations/editorialPlans.generated.ts');
const locales = ['it', 'en', 'fr', 'es', 'de'];

// App scenario (stored in the plan) -> editorial scenario file.
const scenarioMap = {
  graduation: { toast: 'toast', dinner: 'dinner', hall: 'venue' },
  communion: { home: 'home', restaurant: 'restaurant' },
  confirmation: { ceremony: 'ceremony', lunch: 'lunch', aperitif: 'aperitif' },
  anniversary: { dinner: 'dinner', family: 'family', vows: 'vows' },
  'bachelor-party': { restaurant: 'restaurant', 'day-out': 'day-out', weekend: 'weekend' },
  'bachelorette-party': { restaurant: 'restaurant', 'day-out': 'day-out', weekend: 'weekend' },
  'gender-reveal': { home: 'home', 'day-out': 'garden', hall: 'venue' },
  'baby-shower': { home: 'home', lunch: 'brunch', hall: 'venue' },
  retirement: { aperitif: 'work', dinner: 'dinner', family: 'family' },
  'engagement-party': { home: 'home', dinner: 'dinner', hall: 'party' },
  proposal: { home: 'private', dinner: 'dinner', toast: 'gathering' },
  corporate: { 'day-out': 'team', hall: 'meeting', dinner: 'celebration' },
  'bar-mitzvah': { ceremony: 'ceremony', lunch: 'meal', hall: 'party' },
  quinceanera: { family: 'family', ceremony: 'ceremony', hall: 'dance' },
  'charity-gala': { aperitif: 'culture', dinner: 'charity', hall: 'gala' },
};
// Tasks that the editorial conditions limit to some scenarios (editorial scenario keys).
const taskScenarios = {
  'anniversary.task.04': ['vows'],
  'gender-reveal.task.03': ['garden'],
  'confirmation.task.03': ['lunch', 'aperitif'],
};
// Budget rows whose editorial key differs from the app category key.
const categoryAlias = { activities: 'activity' };

const label = (value, where) => {
  for (const locale of locales) if (typeof value?.[locale] !== 'string' || !value[locale].trim()) throw new Error(`Missing ${locale} label in ${where}`);
  return Object.fromEntries(locales.map(locale => [locale, value[locale].trim()]));
};
const read = path => JSON.parse(readFileSync(path, 'utf8'));

const output = {};
let taskCount = 0, scenarioCount = 0, momentCount = 0, rowCount = 0;
for (const type of Object.keys(scenarioMap)) {
  const dir = join(source, type);
  const tasks = read(join(dir, 'checklist/checklist.json')).map(task => {
    if (!/^[a-z][a-z-]{1,30}\.task\.[a-z0-9]{2,12}$/.test(task.id)) throw new Error(`Bad task id ${task.id}`);
    if (!['party', 'ceremony', 'manual'].includes(task.anchor)) throw new Error(`Bad anchor ${task.id}`);
    taskCount++;
    return { id: task.id, anchor: task.anchor, offset: task.anchor === 'manual' ? null : task.offset_days, label: label(task.label, task.id), ...(taskScenarios[task.id] ? { scenarios: taskScenarios[task.id] } : {}) };
  });
  const keys = readdirSync(join(dir, 'programmi')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort();
  const scenarios = keys.map(key => {
    const programme = read(join(dir, 'programmi', `${key}.json`));
    const budget = read(join(dir, 'budget', `${key}.json`));
    scenarioCount++;
    return {
      key, label: label(programme.label, `${type}/${key}`),
      moments: programme.moments.map((m, index) => {
        // "G2 10:00" = second day of a multi-day programme; free text ("Da confermare") = no fixed time.
        const day = /^G([1-9]) /.exec(m.time), clock = /([01]\d|2[0-3]):[0-5]\d/.exec(m.time);
        if (!clock && /\d/.test(m.time)) throw new Error(`Bad time ${type}/${key}/${index}`);
        momentCount++;
        return { stage: m.stage, day: day ? Number(day[1]) - 1 : 0, time: clock ? clock[0] : null, anchor: m.anchor, private: m.visibility === 'private', label: label(m.label, `${type}/${key}/${m.stage}`) };
      }),
      budget: {
        currency: budget.currency, cap: budget.budget_cap, participants: budget.participants,
        rows: budget.rows.map(r => { rowCount++; return { category: categoryAlias[r.category] ?? r.category, quantity: r.quantity, unitAmount: r.unit_amount, planned: r.planned }; }),
      },
    };
  });
  for (const [app, editorial] of Object.entries(scenarioMap[type])) if (!keys.includes(editorial)) throw new Error(`Missing scenario ${type}/${editorial} for ${app}`);
  output[type] = { title: label(read(join(dir, 'profilo.json')).title, `${type}/title`), scenarioMap: scenarioMap[type], tasks, scenarios };
}

// Shared copyable messages (reminder and thanks) from the editorial copy table.
const copy = read(join(root, 'docs/eventi/materiali_20261223/dati/Eventi_Residui_Contenuti_20261223.json')).copy;
const messages = Object.fromEntries(['reminder', 'thanks'].map(key => [key, label(copy[`eventEditorialV2.common.${key}`].text, key)]));
const header = `// GENERATED by scripts/generate-celebration-editorial.mjs from docs/eventi/materiali_20261223/eventi.
// Do not edit by hand. ${taskCount} tasks, ${scenarioCount} scenarios, ${momentCount} programme moments, ${rowCount} budget rows.
// Budget amounts are fictitious editorial examples: they are only shown as a reference and never saved.
`;
writeFileSync(target, `${header}import type { EditorialMessages, EditorialPlans } from './editorialTypes';\n\nexport const editorialPlans: EditorialPlans = ${JSON.stringify(output, null, 1)};\n\nexport const editorialMessages: EditorialMessages = ${JSON.stringify(messages, null, 1)};\n`);
console.log(`Wrote ${target}: ${taskCount} tasks, ${scenarioCount} scenarios, ${momentCount} moments, ${rowCount} rows`);
