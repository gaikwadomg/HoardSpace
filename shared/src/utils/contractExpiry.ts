import { APP_TIMEZONE } from '../constants';
import type { ContractExpiryBreakdown, ContractStatus, ExpiryBucket } from '../types';

export interface CalendarYMD {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

/**
 * Extract YYYY-MM-DD calendar components in Asia/Kolkata timezone (or UTC date string).
 */
export function toISTCalendarDate(dateInput: Date | string, timeZone: string = APP_TIMEZONE): CalendarYMD {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const [y, m, d] = dateInput.trim().split('-').map(Number);
    return { year: y, month: m, day: d };
  }

  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date value: ${String(dateInput)}`);
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  const day = Number(parts.find((p) => p.type === 'day')?.value);
  return { year, month, day };
}

export function formatYMD(ymd: CalendarYMD): string {
  const m = String(ymd.month).padStart(2, '0');
  const d = String(ymd.day).padStart(2, '0');
  return `${ymd.year}-${m}-${d}`;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month - 1];
}

function toUtcEpochDays(ymd: CalendarYMD): number {
  return Math.floor(Date.UTC(ymd.year, ymd.month - 1, ymd.day) / 86_400_000);
}

/**
 * Dynamically calculates remaining years, months, days, total days, and expiry bucket
 * between referenceDate (default: now in Asia/Kolkata) and endDate.
 * Safely handles leap years and month-end boundary dates.
 */
export function calculateContractExpiry(
  endDateInput: Date | string,
  options?: {
    referenceDate?: Date | string;
    contractStatus?: ContractStatus;
    timeZone?: string;
  }
): ContractExpiryBreakdown {
  const tz = options?.timeZone ?? APP_TIMEZONE;
  const start = toISTCalendarDate(options?.referenceDate ?? new Date(), tz);
  const end = toISTCalendarDate(endDateInput, tz);

  const totalDaysRemaining = toUtcEpochDays(end) - toUtcEpochDays(start);
  const exactExpiryDate = formatYMD(end);

  if (totalDaysRemaining < 0) {
    const overdueDays = Math.abs(totalDaysRemaining);
    return {
      yearsRemaining: 0,
      monthsRemaining: 0,
      daysRemaining: 0,
      totalDaysRemaining,
      exactExpiryDate,
      bucket:
        options?.contractStatus === 'RENEWAL_IN_PROGRESS' ? 'RENEWAL_IN_PROGRESS' : 'EXPIRED',
      isExpired: true,
      label: `Expired ${overdueDays} day${overdueDays === 1 ? '' : 's'} ago`,
    };
  }

  let years = end.year - start.year;
  let months = end.month - start.month;
  let days = end.day - start.day;

  if (days < 0) {
    const endMonthLength = daysInMonth(end.year, end.month);
    if (end.day === endMonthLength && start.day > endMonthLength) {
      // Month-end boundary (e.g., Jan 31 -> Feb 28, or Feb 29 -> Feb 28 non-leap year)
      days = 0;
    } else {
      months -= 1;
      const prevMonth = end.month === 1 ? 12 : end.month - 1;
      const prevMonthYear = end.month === 1 ? end.year - 1 : end.year;
      const prevDays = daysInMonth(prevMonthYear, prevMonth);
      const clampedStartDay = Math.min(start.day, prevDays);
      days = prevDays - clampedStartDay + end.day;
    }
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 0) {
    years = 0;
    months = 0;
    days = 0;
  }

  let bucket: ExpiryBucket = 'ACTIVE';
  if (options?.contractStatus === 'RENEWAL_IN_PROGRESS') {
    bucket = 'RENEWAL_IN_PROGRESS';
  } else if (totalDaysRemaining <= 7) {
    bucket = 'EXPIRING_7';
  } else if (totalDaysRemaining <= 30) {
    bucket = 'EXPIRING_30';
  } else if (totalDaysRemaining <= 60) {
    bucket = 'EXPIRING_60';
  } else if (totalDaysRemaining <= 90) {
    bucket = 'EXPIRING_90';
  }

  let label: string;
  if (totalDaysRemaining === 0) {
    label = 'Expires today';
  } else if (years > 0) {
    label = `${years}y ${months}m ${days}d remaining`;
  } else if (months > 0) {
    label = `${months}m ${days}d remaining`;
  } else {
    label = `${days} day${days === 1 ? '' : 's'} remaining`;
  }

  return {
    yearsRemaining: years,
    monthsRemaining: months,
    daysRemaining: days,
    totalDaysRemaining,
    exactExpiryDate,
    bucket,
    isExpired: false,
    label,
  };
}
