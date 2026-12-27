import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PrivateEventPreviewProvider } from '@/components/PrivateEventPreview';
const mockSignUp = jest.fn(), mockFetch = jest.fn();
jest.mock('@/lib/supabaseBrowser', () => ({ getBrowserClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }), signUp: (...args: unknown[]) => mockSignUp(...args) } }) }));
jest.mock('next-intl', () => ({ useLocale: () => 'it', useTranslations: () => (key: string) => key }));
import AuthPage from '../[locale]/(routes)/auth/page';
beforeEach(() => { window.history.replaceState({}, '', '/it/auth'); mockSignUp.mockReset(); mockFetch.mockReset(); global.fetch = mockFetch as unknown as typeof fetch; });
afterEach(() => window.history.replaceState({}, '', '/'));

function open(published: boolean) {
  render(<PrivateEventPreviewProvider enabled={published}><AuthPage /></PrivateEventPreviewProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'register' }));
}
const option = (slug: string) => screen.getByRole('option', { name: new RegExp(`^events\\.${slug}`) }) as HTMLOptionElement;

it('lets a published celebration be chosen at sign-up and lands on its planner', async () => {
  mockFetch.mockResolvedValue({ ok: true, json: async () => ({ ok: true, confirmationRequired: true }) });
  open(true);
  expect(option('communion')).not.toBeDisabled();
  expect(option('communion').textContent).not.toMatch(/comingSoon/);
  expect(option('baptism')).not.toBeDisabled();
  expect(option('gender-reveal')).not.toBeDisabled();
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'communion' } });
  fireEvent.change(screen.getByLabelText('email'), { target: { value: 'qa@example.invalid' } });
  fireEvent.change(screen.getByLabelText('label'), { target: { value: 'example-password' } });
  fireEvent.submit(screen.getByRole('button', { name: 'register' }).closest('form')!);
  await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(1));
  expect(mockFetch.mock.calls[0][0]).toBe('/api/auth/register');
  expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({ primaryEmail: 'qa@example.invalid', password: 'example-password', eventType: 'communion', next: '/it/anteprima/feste?type=communion' });
  expect(mockSignUp).not.toHaveBeenCalled();
});

it('keeps them coming soon when the celebrations are not published', () => {
  open(false);
  expect(option('communion')).toBeDisabled();
  expect(option('communion').textContent).toMatch(/comingSoon/);
});
