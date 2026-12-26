import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ProgrammeTemplates from './ProgrammeTemplates';
import BudgetTemplates from './BudgetTemplates';
import { emptyCelebrationPlan } from './model';
import { editorialCopy } from './editorialCopy';
import type { Expense } from './workspace';

describe('ProgrammeTemplates', () => {
  it('previews the template of the chosen scenario and copies it only after the date is set', () => {
    const onApply = jest.fn();
    const plan = { ...emptyCelebrationPlan('graduation'), scenario: 'dinner' as const };
    const { rerender } = render(<ProgrammeTemplates plan={plan} eventType="graduation" locale="en" disabled={false} onApply={onApply} />);
    const t = editorialCopy('en');
    expect(screen.getByRole('button', { name: 'Dinner with family and friends', pressed: true })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.useProgramme }));
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toBe(t.needDate);
    rerender(<ProgrammeTemplates plan={{ ...plan, eventDate: '2030-07-01', startTime: '19:00' }} eventType="graduation" locale="en" disabled={false} onApply={onApply} />);
    fireEvent.click(screen.getByRole('button', { name: t.useProgramme }));
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply.mock.calls[0][0][0]).toMatchObject({ at: expect.stringMatching(/^2030-07-01T/) });
  });
  it('asks before replacing a programme that already has items', () => {
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false), onApply = jest.fn();
    const plan = { ...emptyCelebrationPlan('communion'), eventDate: '2030-05-12', programme: [{ id: 'mine', title: 'Mine', at: '2030-05-12T12:00' }] };
    render(<ProgrammeTemplates plan={plan} eventType="communion" locale="it" disabled={false} onApply={onApply} />);
    fireEvent.click(screen.getByRole('button', { name: editorialCopy('it').useProgramme }));
    expect(confirm).toHaveBeenCalled(); expect(onApply).not.toHaveBeenCalled();
    confirm.mockRestore();
  });
  it('renders nothing for events without an editorial package', () => {
    const { container } = render(<ProgrammeTemplates plan={emptyCelebrationPlan('birthday')} eventType="birthday" locale="it" disabled={false} onApply={jest.fn()} />);
    expect(container.innerHTML).toBe('');
  });
});

describe('BudgetTemplates', () => {
  it('adds the missing items as quotes without amounts after confirmation', async () => {
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(true), onApply = jest.fn(async (_commands: unknown[]) => undefined);
    const existing = [{ category: 'food' }] as Expense[];
    render(<BudgetTemplates eventType="retirement" locale="it" expenses={existing} disabled={false} onApply={onApply} />);
    const t = editorialCopy('it');
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.addRows.replace('({count})', '')) }));
    await waitFor(() => expect(onApply).toHaveBeenCalledTimes(1));
    const commands = onApply.mock.calls[0][0] as unknown as { category: string; amount: number; stage: string }[];
    expect(commands.length).toBeGreaterThan(0);
    expect(commands.some(c => c.category === 'food')).toBe(false);
    expect(commands.every(c => c.amount === 0 && c.stage === 'quote')).toBe(true);
    confirm.mockRestore();
  });
});
