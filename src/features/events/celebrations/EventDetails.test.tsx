import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import EventDetails from './EventDetails';
import { emptyCelebrationPlan, type CelebrationPlan } from './model';

jest.mock('./CelebrationWorkspace', () => ({ celebrationHeaders: async () => ({}) }));

const plan = (type: CelebrationPlan['eventType'], details?: CelebrationPlan['details']) => ({ ...emptyCelebrationPlan(type), role: 'celebrant' as const, ...(details ? { details } : {}) }) as CelebrationPlan;

describe('gift list and collection in the event details', () => {
  it('shows both on a birthday and adds a gift and a share', () => {
    const onChange = jest.fn();
    render(<EventDetails plan={plan('birthday')} eventId="e1" eventType="birthday" locale="it" disabled={false} onChange={onChange} />);
    expect(screen.getByRole('group', { name: 'Lista regali' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Colletta per un regalo' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Aggiungi regalo' }));
    expect(onChange.mock.calls[0][0].gifts).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Aggiungi partecipante' }));
    expect(onChange.mock.calls[1][0].contributions).toHaveLength(1);
  });

  it('keeps them off a fair unless the plan already has them', () => {
    const { rerender } = render(<EventDetails plan={plan('fair')} eventId="e1" eventType="fair" locale="it" disabled={false} onChange={jest.fn()} />);
    expect(screen.queryByRole('group', { name: 'Lista regali' })).not.toBeInTheDocument();
    rerender(<EventDetails plan={plan('fair', { gifts: [{ id: 'g', item: 'Targa', giver: '', status: 'wanted' }] })} eventId="e1" eventType="fair" locale="it" disabled={false} onChange={jest.fn()} />);
    expect(screen.getByRole('group', { name: 'Lista regali' })).toBeInTheDocument();
  });
});
