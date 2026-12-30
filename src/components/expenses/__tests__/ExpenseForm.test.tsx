import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { ExpenseForm } from '../ExpenseForm';

jest.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
jest.mock('@/components/ToastProvider', () => ({ useToast: () => ({ showToast: jest.fn() }) }));
jest.mock('@/lib/supabaseBrowser', () => ({ getBrowserClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }) } }) }));

const categorySelect = () => screen.getByRole('combobox', { name: 'expensesPage.form.category' });

it('offers the guided categories of the eighteenth party instead of the wedding list', () => {
  render(<ExpenseForm eventType="eighteenth" />);
  expect(categorySelect()).toHaveValue('Location e Allestimento');
  expect(screen.getByRole('option', { name: 'Catering / Cibo e Bevande' })).toBeInTheDocument();
  expect(screen.queryByRole('option', { name: 'Wedding Bag' })).not.toBeInTheDocument();
});

it('keeps the wedding categories for weddings and unknown event types', () => {
  render(<ExpenseForm eventType="not-a-type" />);
  expect(screen.getByRole('option', { name: 'Wedding Bag' })).toBeInTheDocument();
});
