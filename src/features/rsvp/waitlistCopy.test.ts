import { getWaitlistCopy } from './waitlistCopy';
import { rsvpTotals } from './EventRsvp';

describe('waiting list copy', () => {
  it('has every text in the five languages', () => {
    const keys = Object.keys(getWaitlistCopy('it')).sort();
    for (const locale of ['en', 'fr', 'es', 'de']) {
      const copy = getWaitlistCopy(locale);
      expect(Object.keys(copy).sort()).toEqual(keys);
      for (const value of Object.values(copy)) expect(value.trim()).not.toBe('');
    }
  });
});

describe('reply totals', () => {
  const base = { ceremonyAttending: null, dietary: '', message: '', updatedAt: '' };
  it('counts people on the waiting list apart from the confirmed ones', () => {
    const totals = rsvpTotals([
      { ...base, id: '1', name: 'Ada', attending: true, adults: 2, children: 1 },
      { ...base, id: '2', name: 'Bea', attending: true, adults: 1, children: 0, waitlisted: true, position: 1 },
      { ...base, id: '3', name: 'Ciro', attending: false, adults: 0, children: 0 },
    ]);
    expect(totals).toEqual({ yes: 1, no: 1, people: 3, children: 1, waiting: 1, waitingPeople: 1 });
  });
});
