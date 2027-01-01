import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import SelectEventPage from '@/app/[locale]/(routes)/select-event/page';
import { PrivateEventPreviewProvider } from '@/components/PrivateEventPreview';

const mockReplace = jest.fn(), mockRefresh = jest.fn(), mockSession = jest.fn();
const mockRouter = { replace: mockReplace, refresh: mockRefresh };
jest.mock('next/navigation', () => ({ useRouter: () => mockRouter }));
jest.mock('next-intl', () => ({ useLocale: () => 'fr', useTranslations: () => (key: string) => key }));
jest.mock('@/lib/supabaseBrowser', () => ({ getBrowserClient: () => ({ auth: { getSession: mockSession } }) }));

const events = ['wedding', 'baptism', 'eighteenth', 'birthday', 'fifty', 'bachelor-party', 'bachelorette-party'].map((eventType, i) => ({ id: `selected-${i}`, eventType, name: `Saved ${eventType}`, date: null }));
let mockFetch: jest.Mock;
beforeEach(() => {
  jest.clearAllMocks();
  mockSession.mockResolvedValue({ data: { session: { access_token: 'synthetic' } }, error: null });
  mockFetch = jest.fn().mockImplementation(async (_url, options) => {
    if (options?.method === 'POST') {
      const { eventId } = JSON.parse(options.body), e = events.find(e => e.id === eventId)!;
      return { ok: true, json: async () => ({ currentEvent: { eventId, eventType: e.eventType } }) };
    }
    return { ok: true, json: async () => ({ status: 'SELECTION_REQUIRED', events }) };
  });
  global.fetch = mockFetch;
});
afterEach(() => jest.restoreAllMocks());

it.each(events)('opens the server-selected $eventType in the private experience', async event => {
  render(<PrivateEventPreviewProvider enabled><SelectEventPage /></PrivateEventPreviewProvider>);
  fireEvent.click(await screen.findByRole('button', { name: event.name }));
  const expected = event.eventType === 'baptism' ? `/fr/battesimo?eventId=${event.id}`
    : ['birthday', 'fifty', 'eighteenth', 'bachelor-party', 'bachelorette-party'].includes(event.eventType) ? `/fr/anteprima/feste?eventId=${event.id}&type=${event.eventType}` : '/fr/dashboard';
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith(expected));
  expect(JSON.parse(mockFetch.mock.calls[1][1].body)).toEqual({ eventId: event.id });
});
it('does not navigate on an identity mismatch returned by selection', async () => {
  mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'SELECTION_REQUIRED', events }) });
  mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ currentEvent: { eventId: 'foreign', eventType: 'birthday' } }) });
  render(<PrivateEventPreviewProvider enabled><SelectEventPage /></PrivateEventPreviewProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'Saved birthday' }));
  await screen.findByRole('alert'); expect(mockReplace).not.toHaveBeenCalled();
});
it('still navigates after a confirmed server selection when browser storage is unavailable', async () => {
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage disabled'); });
  render(<PrivateEventPreviewProvider enabled><SelectEventPage /></PrivateEventPreviewProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'Saved fifty' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/fr/anteprima/feste?eventId=selected-4&type=fifty'));
});
it('retains the public destination when the private provider is absent', async () => {
  render(<SelectEventPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Saved birthday' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/fr/dashboard'));
});
