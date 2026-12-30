import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import CelebrationStart from './CelebrationStart';
import { getCelebrationCopy } from './copy';
import type { CelebrationType } from './model';
const pick = (type: CelebrationType, scenario: string) => fireEvent.click(screen.getByRole('checkbox', { name: (getCelebrationCopy('it', type) as unknown as Record<string, string>)[scenario] }));
const mockSession = jest.fn(), mockReplace = jest.fn(), mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ replace: mockReplace, refresh: mockRefresh }) }));
jest.mock('@/lib/supabaseBrowser', () => ({ getBrowserClient: () => ({ auth: { getSession: mockSession } }) }));
let mockFetch: jest.Mock;
beforeEach(() => {
  jest.clearAllMocks(); localStorage.clear();
  mockSession.mockResolvedValue({ data: { session: { access_token: 'synthetic' } }, error: null });
  mockFetch = jest.fn().mockImplementation(async (_url, options) => {
    const body = JSON.parse(options.body); return { ok: true, status: 200, json: async () => ({ eventId: body.eventId, eventType: body.plan.eventType }) };
  });
  global.fetch = mockFetch;
});
it('creates an undecided-date fiftieth celebration before selecting it locally', async () => {
  render(<CelebrationStart locale="it" initialType="fifty" />);
  fireEvent.change(screen.getByLabelText('Chi organizza?'), { target: { value: 'organizer' } });
  fireEvent.change(screen.getByLabelText('Nome di chi festeggia'), { target: { value: 'Persona' } });
  fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalled());
  const body = JSON.parse(mockFetch.mock.calls[0][1].body);
  expect(body).toMatchObject({ country: 'IT', locale: 'it', plan: { eventType: 'fifty', age: 50, eventDate: null, role: 'organizer', celebrantName: 'Persona' } });
  expect(mockReplace).toHaveBeenCalledWith(`/it/anteprima/feste?eventId=${body.eventId}&type=fifty`);
  expect(localStorage.getItem('eventType')).toBe('fifty');
});
it('asks for login without creating or changing the current event', async () => {
  mockSession.mockResolvedValue({ data: { session: null } });
  localStorage.setItem('eventType', 'wedding');
  render(<CelebrationStart locale="it" />); fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Accedi'); expect(mockFetch).not.toHaveBeenCalled();
  expect(screen.getByRole('link', { name: 'Accedi' })).toHaveAttribute('href', '/it/auth');
  expect(localStorage.getItem('eventType')).toBe('wedding'); expect(mockReplace).not.toHaveBeenCalled();
});
it('retries the same failed request with the same id and preserves the old selection until success', async () => {
  mockFetch.mockRejectedValueOnce(new Error('lost response'));
  localStorage.setItem('eventType', 'wedding');
  render(<CelebrationStart locale="it" />); fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  await screen.findByRole('alert'); expect(localStorage.getItem('eventType')).toBe('wedding');
  fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalled());
  expect(mockFetch.mock.calls[0][1].body).toBe(mockFetch.mock.calls[1][1].body);
});
it('blocks edits after an uncertain creation and retries only the restored original request', async () => {
  mockFetch.mockRejectedValueOnce(new Error('offline'));
  render(<CelebrationStart locale="it" />); fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  await screen.findByRole('alert');
  fireEvent.change(screen.getByLabelText('Nome di chi festeggia'), { target: { value: 'Nuovo nome' } });
  fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('esito incerto'));
  expect(mockFetch).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Ripristina richiesta precedente' }));
  expect(screen.getByLabelText('Nome di chi festeggia')).toHaveValue('');
  fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalled());
  expect(mockFetch.mock.calls[0][1].body).toBe(mockFetch.mock.calls[1][1].body);
});
it('rejects a response for another event without changing the selection', async () => {
  mockFetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ eventId: 'foreign', eventType: 'birthday' }) });
  render(<CelebrationStart locale="it" />); fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  await screen.findByRole('alert'); expect(mockReplace).not.toHaveBeenCalled(); expect(localStorage.getItem('eventType')).toBeNull();
});
it.each(['en', 'fr', 'es', 'de'])('offers creation in %s without Italian action text', locale => {
  render(<CelebrationStart locale={locale} />); expect(screen.queryByText('Crea la festa')).not.toBeInTheDocument(); expect(screen.getAllByRole('button').find(b => b.getAttribute('type') === 'submit')).toBeEnabled();
});
it.each(['bachelor-party', 'bachelorette-party'] as const)('creates %s for friends/witnesses with a weekend scenario', async initialType => {
  render(<CelebrationStart locale="it" initialType={initialType} />);
  expect(screen.getByRole('option', { name: 'Organizzo come amico, testimone o futuro coniuge' })).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'Sono uno dei futuri sposi e festeggio' })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Chi organizza?'), { target: { value: 'organizer' } });
  pick(initialType, 'weekend');
  fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalled());
  expect(JSON.parse(mockFetch.mock.calls[0][1].body).plan).toMatchObject({ eventType: initialType, role: 'organizer', scenario: 'weekend', age: null });
});
it.each([['graduation', 'dinner'], ['communion', 'restaurant'], ['confirmation', 'aperitif']] as const)('creates %s with its own scenario and no age', async (initialType, scenario) => {
  render(<CelebrationStart locale="it" initialType={initialType} />);
  if (initialType === 'communion') expect(screen.getByLabelText('Chi organizza?')).toHaveValue('organizer');
  fireEvent.change(screen.getByLabelText('Chi organizza?'), { target: { value: 'organizer' } });
  pick(initialType, scenario);
  fireEvent.change(screen.getByRole('textbox', { name: /Nome di chi/ }), { target: { value: 'Sofia' } });
  fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalled());
  expect(JSON.parse(mockFetch.mock.calls[0][1].body).plan).toMatchObject({ eventType: initialType, role: 'organizer', scenario, age: null, celebrantName: 'Sofia' });
});
it('creates a graduation with several ways of celebrating', async () => {
  render(<CelebrationStart locale="it" initialType="graduation" />);
  pick('graduation', 'toast'); pick('graduation', 'dinner'); pick('graduation', 'hall');
  fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalled());
  expect(JSON.parse(mockFetch.mock.calls[0][1].body).plan).toMatchObject({ scenario: 'toast', moreScenarios: ['dinner', 'hall'] });
});
it('leaves the extra ways out when only one is chosen', async () => {
  render(<CelebrationStart locale="it" initialType="graduation" />);
  pick('graduation', 'dinner');
  fireEvent.click(screen.getByRole('button', { name: 'Crea la festa' }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalled());
  const plan = JSON.parse(mockFetch.mock.calls[0][1].body).plan;
  expect(plan.scenario).toBe('dinner'); expect(plan).not.toHaveProperty('moreScenarios');
});
