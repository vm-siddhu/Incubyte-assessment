import { BookingItem } from '../types/api';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function isEventStarted(dateTime: string): boolean {
  return new Date(dateTime).getTime() <= Date.now();
}

export function canCancelBooking(booking: BookingItem): boolean {
  return booking.status === 'confirmed' && !isEventStarted(booking.eventDateTime);
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
  conference: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

export function getCategoryStyle(category: string): string {
  return (
    CATEGORY_STYLES[category.toLowerCase()] ??
    'bg-slate-500/15 text-slate-300 border-slate-500/30'
  );
}
