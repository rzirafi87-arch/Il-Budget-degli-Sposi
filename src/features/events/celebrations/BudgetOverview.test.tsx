import { render, screen } from '@testing-library/react';
import BudgetOverview, { monthlyPaid } from './BudgetOverview';


it('adds up payments month by month, filling the months without payments', () => {
  expect(monthlyPaid([{ date: '2026-11-03', amount: 100 }, { date: '2027-01-20', amount: 50.5 }, { date: '2026-11-28', amount: 0.1 }])).toEqual([
    { month: '2026-11', total: 100.1 }, { month: '2026-12', total: 100.1 }, { month: '2027-01', total: 150.6 },
  ]);
  expect(monthlyPaid([])).toEqual([]);
});

it('writes every figure of the bar and flags an overrun', () => {
  render(<BudgetOverview locale="it" currency="EUR" data={{ budget: 1000, approved: 1200, paid: 300, quoted: 150, payments: [], categories: [{ key: 'cake', label: 'Torta', approved: 1200, paid: 300, quoted: 150 }] }} />);
  expect(screen.getByText(/Oltre il budget di/)).toHaveTextContent('200 €');
  expect(screen.getByText('Da pagare').nextSibling).toHaveTextContent('900 €');
  expect(screen.getByText('Disponibile').nextSibling).toHaveTextContent('0 €');
  expect(screen.getByText(/Preventivi in attesa/)).toHaveTextContent('150 €');
  expect(screen.getByText(/Quando registri un acconto/)).toBeInTheDocument();
});

it('keeps cents only when there are some', () => {
  const { overviewMoney } = jest.requireActual('./BudgetOverview') as typeof import('./BudgetOverview');
  expect(overviewMoney('it', 'EUR')(1850).replace(/\s/g, ' ')).toBe('1.850 €');
  expect(overviewMoney('it', 'EUR')(12.5).replace(/\s/g, ' ')).toBe('12,50 €');
});
