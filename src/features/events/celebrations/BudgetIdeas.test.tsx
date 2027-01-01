import { fireEvent, render, screen } from '@testing-library/react';
import BudgetIdeas, { ideaAdded } from './BudgetIdeas';
import type { Expense } from './workspace';

const open = () => { const d = document.querySelector('details')!; d.open = true; fireEvent(d, new Event('toggle')); };
const expense = (category: string, subcategory: string): Expense => ({ id: crypto.randomUUID(), category, subcategory, description: subcategory, supplier: '', amount: 0, paid: 0, status: 'quote', share: 'common', savedSupplierId: null, installments: [] });

describe('BudgetIdeas', () => {
  it('opens a quote expense prefilled with the idea and its suggested amount', () => {
    const onAdd = jest.fn();
    render(<BudgetIdeas eventType="birthday" country="IT" locale="it" currency="EUR" expenses={[]} onAdd={onAdd} />);
    open();
    expect(screen.getByText(/quanto costano di solito in Italia/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Aggiungi al budget' })[0]);
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ kind: 'expense', category: 'photo', description: 'Photo booth con stampe', subcategory: 'Photo booth con stampe', amount: 430, stage: 'quote' }), expect.any(String));
  });
  it('marks ideas already in the budget and leaves the amount empty with another currency', () => {
    const onAdd = jest.fn();
    render(<BudgetIdeas eventType="birthday" country="US" locale="it" currency="EUR" expenses={[expense('photo', 'Photo booth con stampe')]} onAdd={onAdd} />);
    open();
    expect(screen.getByText(/Già nel budget/)).toBeInTheDocument();
    expect(screen.getByText(/un’altra moneta/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Aggiungi al budget' })[0]);
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ category: 'decor', amount: 0 }), expect.any(String));
  });
  it('is read-only without onAdd', () => {
    render(<BudgetIdeas eventType="wedding" country="IT" locale="en" />);
    open();
    expect(screen.getByText('Flower bar')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('matches added ideas by category and title, ignoring case', () => {
    expect(ideaAdded({ category: 'photo', title: 'Photo booth con stampe' }, [expense('photo', ' photo booth CON stampe ')])).toBe(true);
    expect(ideaAdded({ category: 'photo', title: 'Photo booth con stampe' }, [expense('decor', 'Photo booth con stampe')])).toBe(false);
  });
});
