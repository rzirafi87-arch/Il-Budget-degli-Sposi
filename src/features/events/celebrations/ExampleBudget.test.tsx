import { fireEvent, render, screen } from '@testing-library/react';
import ExampleBudget from './ExampleBudget';

describe('ExampleBudget', () => {
  it('shows the example of the event country and opens the budget form with it', () => {
    const onUse = jest.fn();
    render(<ExampleBudget eventType="birthday" country="MX" locale="it" currency={null} expenses={[]} disabled={false} onUse={onUse} />);
    expect(screen.queryByRole('button')).toBeNull();
    const summary = screen.getByText(/Budget di esempio in Messico/);
    summary.closest('details')!.open = true; fireEvent(summary.closest('details')!, new Event('toggle'));
    fireEvent.click(screen.getByRole('button', { name: 'Usa questo totale come budget' }));
    expect(onUse).toHaveBeenCalledWith({ kind: 'budget', totalBudget: 11000, currency: 'MXN' });
  });
  it('keeps the example read-only when the currency cannot be stored or expenses use another one', () => {
    const open = () => { const d = document.querySelector('details')!; d.open = true; fireEvent(d, new Event('toggle')); };
    const { rerender } = render(<ExampleBudget eventType="birthday" country="BR" locale="it" currency={null} expenses={[]} disabled={false} onUse={jest.fn()} />);
    open();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(/non si può ancora scegliere/)).toBeInTheDocument();
    rerender(<ExampleBudget eventType="birthday" country="GB" locale="it" currency="EUR" expenses={[{ id: 'x' }]} disabled={false} onUse={jest.fn()} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(/altra moneta/)).toBeInTheDocument();
  });
});
