import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import BaptismEventNavigation from '@/components/BaptismEventNavigation';
import { PrivateEventPreviewProvider } from '@/components/PrivateEventPreview';

jest.mock('next-intl', () => ({ useLocale: () => 'it', useTranslations: () => (key: string) => key }));
jest.mock('@/lib/supabaseBrowser', () => ({ getBrowserClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'synthetic' } } }) } }) }));

const ready = { availabilityStatus: 'COMING_SOON' as const };
const events = [
  { id: 'baptism-1', eventType: 'baptism', name: 'Battesimo di Leo', date: null, capability: ready },
  { id: 'wedding-1', eventType: 'wedding', name: 'Matrimonio', date: null, capability: { availabilityStatus: 'READY' as const } },
  { id: 'retirement-1', eventType: 'retirement', name: 'Pensione di Anna', date: null, capability: ready },
];
let mockFetch: jest.Mock;
beforeEach(() => {
  mockFetch = jest.fn(async (_url: string, options?: RequestInit) => options?.method === 'POST'
    ? { ok: true, json: async () => ({ status: 'RESOLVED', events, currentEvent: { ...events[2], eventId: 'retirement-1' } }) }
    : { ok: true, json: async () => ({ status: 'RESOLVED', events, currentEvent: { ...events[0], eventId: 'baptism-1' } }) });
  global.fetch = mockFetch as unknown as typeof fetch;
});

it('offers every event of the account from the baptism page, without "soon" labels', async () => {
  render(<PrivateEventPreviewProvider enabled><BaptismEventNavigation /></PrivateEventPreviewProvider>);
  const select = await screen.findByRole('combobox');
  expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['choose', 'Battesimo di Leo', 'Matrimonio', 'Pensione di Anna']);
  expect(screen.getByRole('link', { name: 'I tuoi eventi' })).toHaveAttribute('href', '/it/anteprima/feste');
  fireEvent.change(select, { target: { value: 'retirement-1' } });
  fireEvent.click(await screen.findByRole('button', { name: 'confirm' }));
  await waitFor(() => expect(mockFetch).toHaveBeenCalledWith('/api/my/current-event', expect.objectContaining({ method: 'POST', body: JSON.stringify({ eventId: 'retirement-1' }) })));
});
it('shows nothing when the planners are not published', () => {
  const { container } = render(<BaptismEventNavigation />);
  expect(container).toBeEmptyDOMElement();
  expect(mockFetch).not.toHaveBeenCalled();
});
