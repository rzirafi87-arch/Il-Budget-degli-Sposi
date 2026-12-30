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
it('guides new expenses with event categories and fills the item from the description', async () => {
  render(<CelebrationWorkspace eventId={id} eventType="birthday" locale="it" onDirty={() => {}} refreshKey={0} />);
  expect(await screen.findByText(/Nessuna spesa ancora/)).toBeInTheDocument();
  expect(screen.getByText(/Imposta il budget totale/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi spesa o preventivo' }));
  const category = screen.getByRole('combobox', { name: 'Categoria' });
  expect(category).toHaveValue(''); expect(screen.getByRole('option', { name: 'Torta e dolci' })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Descrizione'), { target: { value: 'Torta a tre piani' } });
  fireEvent.change(category, { target: { value: 'cake' } });
  fireEvent.change(screen.getByLabelText('Importo'), { target: { value: '120' } });
  fetcher.mockResolvedValueOnce(response({ eventId: id, requestId: 'pending', revision: 2 }));
  fireEvent.click(screen.getByRole('button', { name: 'Salva' }));
  await waitFor(() => expect(fetcher.mock.calls.some(([, options]) => options?.method === 'POST')).toBe(true));
  const command = JSON.parse(fetcher.mock.calls.find(([, options]) => options?.method === 'POST')![1].body).command;
  expect(command).toMatchObject({ kind: 'expense', category: 'cake', subcategory: 'Torta a tre piani', description: 'Torta a tre piani', amount: 120 });
});
it('lets the user type a custom category and shows saved spending by category', async () => {
  fetcher.mockResolvedValue(response({ ...state, totalBudget: 100, expenses: [
    { id: '99160000-0000-4000-8000-000000000002', category: 'cake', subcategory: 'Torta', description: 'Torta', supplier: '', amount: 150, paid: 20, status: 'committed', savedSupplierId: null, installments: [] },
    { id: '99160000-0000-4000-8000-000000000003', category: 'Animazione bimbi', subcategory: 'Mago', description: 'Spettacolo', supplier: 'Mago Zeta', amount: 80, paid: 0, status: 'quote', savedSupplierId: null, installments: [] },
  ] }));
  render(<CelebrationWorkspace eventId={id} eventType="birthday" locale="it" onDirty={() => {}} refreshKey={0} />);
  expect(await screen.findByText('Spese per categoria')).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Spese oltre il budget: 50,00');
  expect(screen.getByText('Torta e dolci', { selector: 'span' })).toBeInTheDocument();
  expect(screen.getByText('Animazione bimbi', { selector: 'span' })).toBeInTheDocument();
  expect(screen.getByText('Animazione bimbi · Mago · Mago Zeta')).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole('button', { name: 'Modifica' })[1]);
  expect(screen.getByRole('combobox', { name: 'Categoria' })).toHaveValue('other');
  expect(screen.getByLabelText('Nome della categoria')).toHaveValue('Animazione bimbi');
});
it('opens the editor next to the item whose button was pressed', async () => {
  const expense = { id: '99160000-0000-4000-8000-000000000101', category: 'cake', subcategory: 'Torta', description: 'Torta', supplier: '', amount: 100, paid: 0, status: 'pending', savedSupplierId: null, installments: [] };
  const guest = { id: '99160000-0000-4000-8000-000000000201', name: 'Anna', rsvp: 'pending', notes: '' };
  fetcher.mockResolvedValue(response({ ...state, expenses: [expense], guests: [guest] }));
  render(<CelebrationWorkspace eventId={id} eventType="birthday" locale="it" onDirty={() => {}} refreshKey={0} />);
  const guestCard = (await screen.findByRole('heading', { name: 'Anna' })).closest('article')!;
  fireEvent.click(guestCard.querySelector('button')!);
  const form = screen.getByRole('form', { name: 'Modifica' });
  expect(guestCard).toContainElement(form); expect(form).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: 'Annulla' }));
  const expenseCard = screen.getByRole('heading', { name: 'Torta' }).closest('article')!;
  fireEvent.click(screen.getByRole('button', { name: /acconto o saldo/i }));
  expect(expenseCard).toContainElement(screen.getByRole('form', { name: 'Modifica' }));
});
it('records ceremony replies, meals and the paying family for a First Communion', async () => {
  const guest = { id: '99160000-0000-4000-8000-000000000301', name: 'Nonna Lia', rsvp: 'yes', notes: '' };
  fetcher.mockResolvedValue(response({ ...state, eventType: 'communion', guests: [guest] }));
  render(<CelebrationWorkspace eventId={id} eventType="communion" locale="it" onDirty={() => {}} refreshKey={0} />);
  expect(await screen.findByText('Celebrazione in chiesa: In attesa · Pranzo o festa: Partecipa · Pasto: Da definire')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Presenze e pasti' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Quote delle due famiglie' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('heading', { name: 'Nonna Lia' }).closest('article')!.querySelector('button')!);
  fireEvent.change(screen.getByRole('combobox', { name: 'Risposta per: Celebrazione in chiesa' }), { target: { value: 'yes' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Pasto' }), { target: { value: 'adult' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salva' }));
  await waitFor(() => expect(fetcher.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(true));
  const post = fetcher.mock.calls.find(([, o]) => o?.method === 'POST')!;
  expect(JSON.parse(post[1].body).command).toEqual({ kind: 'guest', ...guest, ceremonyRsvp: 'yes', menu: 'adult' });
});
it('asks which family pays a First Communion expense and keeps other events unchanged', async () => {
  fetcher.mockResolvedValue(response({ ...state, eventType: 'communion' }));
  const { unmount } = render(<CelebrationWorkspace eventId={id} eventType="communion" locale="it" onDirty={() => {}} refreshKey={0} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Aggiungi spesa o preventivo' }));
  expect(screen.getByRole('combobox', { name: 'Chi paga' })).toHaveValue('common');
  unmount(); fetcher.mockResolvedValue(response(state));
  render(<CelebrationWorkspace eventId={id} eventType="birthday" locale="it" onDirty={() => {}} refreshKey={0} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Aggiungi spesa o preventivo' }));
  expect(screen.queryByRole('combobox', { name: 'Chi paga' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Presenze e pasti' })).not.toBeInTheDocument();
});
it('asks to set the budget instead of warning about overspending while the budget is still 0', async () => {
  fetcher.mockResolvedValue(response({ ...state, expenses: [{ id: '99160000-0000-4000-8000-000000000004', category: 'venue', subcategory: '', description: 'Sala', supplier: '', amount: 500, paid: 0, status: 'committed', savedSupplierId: null, installments: [] }] }));
  render(<CelebrationWorkspace eventId={id} eventType="birthday" locale="it" onDirty={() => {}} refreshKey={0} />);
  expect(await screen.findByText('Imposta il budget totale per vedere quanto ti resta da spendere.')).toBeInTheDocument();
  expect(screen.queryByText(/Spese oltre il budget/)).not.toBeInTheDocument();
});
