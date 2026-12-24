import { eventDestination, privateCreationDestination } from '../eventDestination';
it('opens the selected baptism by identity and preserves the locale',()=>{
 expect(eventDestination('fr',{eventType:'baptism',eventId:'event-b'})).toBe('/fr/battesimo?eventId=event-b');
});
it('keeps wedding on the shared dashboard',()=>{
 expect(eventDestination('it',{eventType:'wedding',eventId:'event-w'})).toBe('/it/dashboard');
});
it.each(['birthday', 'fifty', 'bachelor-party', 'bachelorette-party'])('opens %s by its selected identity only in the private experience', eventType => {
 const event = { eventType, eventId: 'selected & other=value' };
 expect(eventDestination('de', event, { celebrationPreview: true })).toBe(`/de/anteprima/feste?eventId=selected%20%26%20other%3Dvalue&type=${eventType}`);
 expect(eventDestination('de', event)).toBe('/de/dashboard');
});
it.each(['wedding', 'baptism', 'eighteenth'])('preserves the reviewed %s destination in private mode', eventType => {
 const event = { eventType, eventId: 'selected' };
 expect(eventDestination('es', event, { celebrationPreview: true })).toBe(eventDestination('es', event));
});
it('reuses the existing creation flows without activating another event type', () => {
 expect(privateCreationDestination('fr', 'wedding')).toBe('/fr/select-event-type?new=1&event=wedding');
 expect(privateCreationDestination('fr', 'eighteenth')).toBe('/fr/select-event-type?new=1&event=eighteenth');
 expect(privateCreationDestination('fr', 'baptism')).toBe('/fr/battesimo');
 expect(privateCreationDestination('fr', 'graduation')).toBeNull();
});
