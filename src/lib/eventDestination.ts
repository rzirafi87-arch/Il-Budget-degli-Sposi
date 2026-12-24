import { isCelebrationType } from '@/features/events/celebrations/model';

// Only route after the server has authorized selection. Private planners are
// opt-in; callers outside the isolated Preview retain the public destinations.
export type EventDestinationOptions = { celebrationPreview?: boolean };
export function privateCreationDestination(locale: string, type: string) {
  if (type === 'baptism') return `/${locale}/battesimo`;
  if (type === 'wedding' || type === 'eighteenth') return `/${locale}/select-event-type?new=1&event=${type}`;
  return null;
}
export function eventDestination(locale: string, event: { eventType: string; eventId: string }, options: EventDestinationOptions = {}) {
  const prefix = locale ? `/${locale}` : '';
  if (options.celebrationPreview && isCelebrationType(event.eventType)) {
    return `${prefix}/anteprima/feste?eventId=${encodeURIComponent(event.eventId)}&type=${event.eventType}`;
  }
  return event.eventType === 'baptism'
    ? `${prefix}/battesimo?eventId=${encodeURIComponent(event.eventId)}`
    : `${prefix}/dashboard`;
}
