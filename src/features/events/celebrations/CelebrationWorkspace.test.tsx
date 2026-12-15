import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import CelebrationWorkspace from './CelebrationWorkspace';
const id = '99160000-0000-4000-8000-000000000001';
const state = { eventId: id, eventType: 'birthday', revision: 1, totalBudget: 0, currency: 'EUR', expenses: [], guests: [], contacts: [] };
const mockSession = jest.fn();
jest.mock('@/lib/supabaseBrowser', () => ({ getBrowserClient: () => ({ auth: { getSession: mockSession } }) }));
const response = (data: unknown, status = 200) => ({ ok: status === 200, status, json: async () => data });
let fetcher: jest.Mock;
beforeEach(() => { mockSession.mockResolvedValue({ data: { session: { access_token: 'synthetic' } }, error: null }); fetcher = jest.fn().mockResolvedValue(response(state)); global.fetch = fetcher; });
async function show() { render(<CelebrationWorkspace eventId={id} eventType="birthday" locale="it" onDirty={() => {}} refreshKey={0} />); fireEvent.click(await screen.findByRole('button', { name: 'Modifica · Budget totale' })); fireEvent.change(screen.getByLabelText('Budget totale', { selector: 'input' }), { target: { value: '1000' } }); }
it('freezes an uncertain operation and retries the identical request without a second logical write', async () => {
  await show(); fetcher.mockRejectedValueOnce(new Error('response lost'));
  fireEvent.click(screen.getByRole('button', { name: 'Salva' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Esito incerto');
  expect(screen.getByLabelText('Budget totale', { selector: 'input' })).toBeDisabled();
  const first = fetcher.mock.calls.find(([, options]) => options?.method === 'POST'); const body = JSON.parse(first![1].body);
  fetcher.mockResolvedValueOnce(response({ eventId: id, requestId: body.requestId, revision: 2 })).mockResolvedValueOnce(response({ ...state, revision: 2, totalBudget: 1000 }));
  fireEvent.click(screen.getByRole('button', { name: 'Riprova richiesta' }));
  await waitFor(() => expect(screen.queryByRole('form', { name: 'Modifica' })).not.toBeInTheDocument());
  const writes = fetcher.mock.calls.filter(([, options]) => options?.method === 'POST'); expect(writes).toHaveLength(2); expect(writes[0][1].body).toBe(writes[1][1].body);
});
it('retains the draft and reports a stale event without retrying an overwrite', async () => {
  await show(); fetcher.mockResolvedValueOnce(response({}, 409)); fireEvent.click(screen.getByRole('button', { name: 'Salva' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('dati sono cambiati'); expect(screen.getByLabelText('Budget totale', { selector: 'input' })).toHaveValue(1000);
  expect(fetcher.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(1);
});
it('never offers an empty writable budget after a failed private read', async () => {
  fetcher.mockResolvedValue(response({}, 503)); render(<CelebrationWorkspace eventId={id} eventType="birthday" locale="it" onDirty={() => {}} refreshKey={0} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Caricamento non riuscito'); expect(screen.queryByRole('button', { name: 'Modifica · Budget totale' })).not.toBeInTheDocument();
});
