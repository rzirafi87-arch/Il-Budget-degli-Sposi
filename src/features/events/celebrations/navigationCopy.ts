import { isCelebrationType } from './model';
import { getCelebrationCopy } from './copy';

const copy = {
  it: { sections: 'Vai a una sezione', contacts: 'Fornitori e location', wedding: 'Matrimonio', baptism: 'Battesimo', eighteenth: 'Diciottesimo', birthday: 'Compleanno', fifty: 'Festa dei 50 anni' },
  en: { sections: 'Go to a section', contacts: 'Suppliers and venues', wedding: 'Wedding', baptism: 'Baptism', eighteenth: '18th birthday', birthday: 'Birthday', fifty: '50th birthday' },
  fr: { sections: 'Aller à une rubrique', contacts: 'Prestataires et lieux', wedding: 'Mariage', baptism: 'Baptême', eighteenth: '18e anniversaire', birthday: 'Anniversaire', fifty: '50e anniversaire' },
  es: { sections: 'Ir a una sección', contacts: 'Proveedores y lugares', wedding: 'Boda', baptism: 'Bautizo', eighteenth: '18 cumpleaños', birthday: 'Cumpleaños', fifty: '50 cumpleaños' },
  de: { sections: 'Zu einem Bereich', contacts: 'Dienstleister und Orte', wedding: 'Hochzeit', baptism: 'Taufe', eighteenth: '18. Geburtstag', birthday: 'Geburtstag', fifty: '50. Geburtstag' },
};
export const navigationCopy = (locale: string) => copy[locale as keyof typeof copy] || copy.it;
export function eventLabel(locale: string, type: string) {
  if (isCelebrationType(type)) return getCelebrationCopy(locale, type)[type];
  const c = navigationCopy(locale);
  return ['wedding', 'baptism', 'eighteenth', 'birthday', 'fifty'].includes(type)
    ? c[type as Exclude<keyof typeof c, 'sections' | 'contacts'>] : type;
}
