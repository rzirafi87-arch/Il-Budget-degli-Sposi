'use client';
import { celebrationScenarios, chosenScenarios, scenarioFields, type CelebrationPlan, type CelebrationScenario, type CelebrationType } from './model';

const hint: Record<string, string> = {
  it: 'Puoi sceglierne più di uno, oppure nessuno se non hai ancora deciso.',
  en: 'You can pick more than one, or none if you have not decided yet.',
  es: 'Puedes elegir más de una, o ninguna si aún no lo has decidido.',
  fr: 'Vous pouvez en choisir plusieurs, ou aucun si vous n’avez pas encore décidé.',
  de: 'Du kannst mehrere wählen oder keine, wenn du noch nicht entschieden hast.',
};

type Value = Pick<CelebrationPlan, 'scenario' | 'moreScenarios'>;

/** Ways of celebrating as checkboxes: several can be chosen together (e.g. a toast, then a dinner, then a party). */
export default function ScenarioPicker({ type, value, onChange, label, labels, locale }: {
  type: CelebrationType; value: Value; onChange: (next: Value) => void; label: string; labels: Record<string, string>; locale: string;
}) {
  const chosen = chosenScenarios(value);
  const options = celebrationScenarios(type).filter((item): item is CelebrationScenario => item !== 'undecided');
  return <fieldset className="grid gap-2">
    <legend className="mb-1">{label}</legend>
    <p className="text-sm text-gray-600">{hint[locale] ?? hint.it}</p>
    {options.map(option => <label key={option} className="flex min-h-11 items-center gap-3 rounded-lg border p-3">
      <input type="checkbox" className="h-5 w-5" checked={chosen.includes(option)}
        onChange={event => onChange(scenarioFields(event.target.checked ? [...chosen, option] : chosen.filter(item => item !== option)))} />
      <span>{labels[option]}</span>
    </label>)}
  </fieldset>;
}
