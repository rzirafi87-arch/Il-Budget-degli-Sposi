import { render, waitFor } from '@testing-library/react';
import ChiesePage from '@/app/[locale]/(routes)/chiese/page';
import LocationPage from '@/app/[locale]/(routes)/location/page';

jest.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'it' }));
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn() }), usePathname: () => '/it/chiese', useSearchParams: () => new URLSearchParams(), useParams: () => ({ locale: 'it' }) }));
jest.mock('@/components/ToastProvider', () => ({ useToast: () => ({ showToast: jest.fn() }) }));
jest.mock('@/components/catalog/CatalogMap', () => ({ CatalogMap: () => null, CatalogDataAttribution: () => null }));
jest.mock('@/components/catalog/ContributionPanel', () => () => null);
jest.mock('@/components/ImageCarousel', () => () => null);
jest.mock('@/lib/onboardingClient', () => ({ getOnboardingStatus: jest.fn().mockResolvedValue(null) }));
jest.mock('@/lib/supabaseBrowser', () => ({ getBrowserClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }) } }) }));

beforeEach(() => {
  localStorage.setItem('country', 'it');
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ churches: [{ id: '1', name: 'Abbazia', city: 'Veroli', province: 'Frosinone', region: 'Lazio', country_code: 'it' }], locations: [], pagination: { page: 1, limit: 12, total: 1, totalPages: 1 } }) }) as jest.Mock;
});

it.each([['chiese', ChiesePage, 'church-regions'], ['location', LocationPage, 'location-regions']] as const)('suggests every Italian region on %s, not only those of the first results', async (_name, Page, id) => {
  const { container } = render(<Page />);
  await waitFor(() => expect(container.querySelectorAll(`#${id} option`)).toHaveLength(20));
  const regions = [...container.querySelectorAll(`#${id} option`)].map(o => o.getAttribute('value'));
  expect(regions).toEqual(expect.arrayContaining(['Sicilia', 'Sardegna', "Valle d'Aosta", 'Toscana', 'Campania']));
});
