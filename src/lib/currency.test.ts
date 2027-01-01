import { eventCurrency } from './currency';

describe('eventCurrency', () => {
  it('keeps the currency saved on the event', () => {
    expect(eventCurrency('GBP', 'it')).toBe('GBP');
    expect(eventCurrency('brl', 'it')).toBe('BRL');
  });
  it('falls back to the currency of the event country, then to euro', () => {
    expect(eventCurrency(null, 'ae')).toBe('AED');
    expect(eventCurrency('', 'BR')).toBe('BRL');
    expect(eventCurrency('not a code', null)).toBe('EUR');
  });
});
