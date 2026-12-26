import { render, screen, waitFor } from '@testing-library/react';
import EventModuleGuard from '../EventModuleGuard';
import { PrivateEventPreviewProvider } from '../PrivateEventPreview';
const mockReplace = jest.fn(), mockStatus = jest.fn();
const mockRouter = { replace: mockReplace };
jest.mock('next/navigation', () => ({ useRouter: () => mockRouter, usePathname: () => '/it/dashboard' }));
jest.mock('next-intl', () => ({ useLocale: () => 'it', useTranslations: () => (key: string) => key }));
jest.mock('@/lib/onboardingClient', () => ({ getOnboardingStatus: () => mockStatus() }));
beforeEach(() => jest.clearAllMocks());

it.each(['birthday', 'fifty', 'bachelor-party', 'bachelorette-party'])('returns the authenticated %s to its own private planner', async eventType => {
  mockStatus.mockResolvedValue({ kind: 'complete', event: { id: 'server-selected', event_type: eventType } });
  render(<PrivateEventPreviewProvider enabled><EventModuleGuard><p>Shared dashboard</p></EventModuleGuard></PrivateEventPreviewProvider>);
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith(`/it/anteprima/feste?eventId=server-selected&type=${eventType}`));
  expect(screen.queryByText('Shared dashboard')).not.toBeInTheDocument();
});
it.each(['birthday', 'fifty', 'bachelor-party', 'bachelorette-party'])('retains the public coming-soon guard for %s outside the private experience', async eventType => {
  mockStatus.mockResolvedValue({ kind: 'complete', event: { id: 'selected', event_type: eventType } });
  render(<EventModuleGuard><p>Shared dashboard</p></EventModuleGuard>);
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/it/coming-soon?legacy=1'));
  expect(screen.queryByText('Shared dashboard')).not.toBeInTheDocument();
});
it('still requires authentication in the private experience', async () => {
  mockStatus.mockResolvedValue({ kind: 'anonymous' });
  render(<PrivateEventPreviewProvider enabled><EventModuleGuard><p>Private data</p></EventModuleGuard></PrivateEventPreviewProvider>);
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/it/auth'));
  expect(screen.queryByText('Private data')).not.toBeInTheDocument();
});
