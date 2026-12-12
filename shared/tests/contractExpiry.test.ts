import { describe, expect, it } from 'vitest';
import { calculateContractExpiry } from '../src/utils/contractExpiry';
import { doDateRangesOverlap, hasDateConflict } from '../src/utils/dateOverlap';

describe('Contract Expiry Calculation & Edge Cases', () => {
  it('calculates exact 90-day reminder bucket in Asia/Kolkata', () => {
    const result = calculateContractExpiry('2026-06-29', {
      referenceDate: '2026-03-31',
    });
    expect(result.totalDaysRemaining).toBe(90);
    expect(result.bucket).toBe('EXPIRING_90');
    expect(result.isExpired).toBe(false);
  });

  it('handles leap year Feb 29 expiry accurately', () => {
    const result = calculateContractExpiry('2028-02-29', {
      referenceDate: '2028-02-22',
    });
    expect(result.totalDaysRemaining).toBe(7);
    expect(result.bucket).toBe('EXPIRING_7');

    const oneYearOut = calculateContractExpiry('2029-02-28', {
      referenceDate: '2028-02-29',
    });
    expect(oneYearOut.yearsRemaining).toBe(1);
    expect(oneYearOut.monthsRemaining).toBe(0);
    expect(oneYearOut.daysRemaining).toBe(0);
  });

  it('handles month-end expiry dates (Jan 31 -> Feb 28)', () => {
    const result = calculateContractExpiry('2026-02-28', {
      referenceDate: '2026-01-31',
    });
    expect(result.totalDaysRemaining).toBe(28);
    expect(result.monthsRemaining).toBe(1);
    expect(result.daysRemaining).toBe(0);
    expect(result.bucket).toBe('EXPIRING_30');
  });

  it('marks past expiry dates as EXPIRED with negative days', () => {
    const result = calculateContractExpiry('2026-01-10', {
      referenceDate: '2026-01-15',
    });
    expect(result.isExpired).toBe(true);
    expect(result.totalDaysRemaining).toBe(-5);
    expect(result.bucket).toBe('EXPIRED');
    expect(result.label).toBe('Expired 5 days ago');
  });

  it('respects RENEWAL_IN_PROGRESS status override', () => {
    const result = calculateContractExpiry('2026-02-15', {
      referenceDate: '2026-02-01',
      contractStatus: 'RENEWAL_IN_PROGRESS',
    });
    expect(result.bucket).toBe('RENEWAL_IN_PROGRESS');
  });
});

describe('Date Overlap & Booking Conflict Detection', () => {
  it('detects overlapping campaign dates and permits adjacent non-overlapping ranges', () => {
    expect(
      doDateRangesOverlap(
        { startDate: '2026-05-01', endDate: '2026-05-31' },
        { startDate: '2026-05-15', endDate: '2026-06-15' }
      )
    ).toBe(true);

    expect(
      doDateRangesOverlap(
        { startDate: '2026-05-01', endDate: '2026-05-31' },
        { startDate: '2026-06-01', endDate: '2026-06-30' }
      )
    ).toBe(false);
  });

  it('rejects candidate range conflicting with existing occupied ranges', () => {
    const occupied = [
      { startDate: '2026-03-01', endDate: '2026-03-31' },
      { startDate: '2026-05-01', endDate: '2026-05-31' },
    ];
    expect(
      hasDateConflict({ startDate: '2026-04-01', endDate: '2026-04-30' }, occupied)
    ).toBe(false);
    expect(
      hasDateConflict({ startDate: '2026-04-15', endDate: '2026-05-05' }, occupied)
    ).toBe(true);
  });
});
