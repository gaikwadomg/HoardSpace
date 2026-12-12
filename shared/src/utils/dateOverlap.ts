import type { DateRange } from '../types';
import { toISTCalendarDate } from './contractExpiry';

function toUtcMidnightMs(input: Date | string): number {
  const ymd = toISTCalendarDate(input);
  return Date.UTC(ymd.year, ymd.month - 1, ymd.day);
}

/**
 * Inclusive calendar date overlap check:
 * [a.startDate, a.endDate] overlaps [b.startDate, b.endDate] iff aStart <= bEnd && bStart <= aEnd.
 */
export function doDateRangesOverlap(a: DateRange, b: DateRange): boolean {
  const aStart = toUtcMidnightMs(a.startDate);
  const aEnd = toUtcMidnightMs(a.endDate);
  const bStart = toUtcMidnightMs(b.startDate);
  const bEnd = toUtcMidnightMs(b.endDate);

  if (aEnd < aStart || bEnd < bStart) {
    throw new Error('End date cannot be earlier than start date');
  }

  return aStart <= bEnd && bStart <= aEnd;
}

/**
 * Checks if a candidate date range conflicts with any existing occupied/reserved ranges.
 */
export function hasDateConflict(
  candidate: DateRange,
  occupiedRanges: DateRange[]
): boolean {
  return occupiedRanges.some((existing) => doDateRangesOverlap(candidate, existing));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateIST(dateInput: Date | string): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
