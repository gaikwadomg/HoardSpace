import { Queue, Worker } from 'bullmq';
import { calculateContractExpiry, DEFAULT_REMINDER_DAYS, toISTCalendarDate, formatYMD } from '@hoardspace/shared';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { getRedisConnection } from '../config/redis';
import { emailProvider, renderContractExpiryTemplate } from '../integrations/email/resendProvider';

export const CONTRACT_EXPIRY_QUEUE = 'contract-expiry-monitor';

export interface ExpiryDispatchSummary {
  checkedContracts: number;
  emailsAttempted: number;
  emailsSent: number;
  duplicatesSkipped: number;
  failures: number;
}

/**
 * Evaluates all active contracts against configurable reminder days (e.g., 90, 60, 30, 7, 0, -1)
 * in Asia/Kolkata timezone and dispatches idempotent emails to Advertiser, Owner, and Admin.
 */
export async function runDailyContractExpirySweep(referenceDate?: Date): Promise<ExpiryDispatchSummary> {
  const settings = await prisma.platformSetting.findUnique({ where: { id: 'global' } });
  const reminderDays = settings?.reminderDays?.length
    ? settings.reminderDays
    : [...DEFAULT_REMINDER_DAYS];
  const tz = settings?.timezone || env.timezone;
  const now = referenceDate ?? new Date();
  const todayIST = formatYMD(toISTCalendarDate(now, tz));

  const contracts = await prisma.contract.findMany({
    where: {
      deletedAt: null,
      contractStatus: { in: ['ACTIVE', 'RENEWAL_IN_PROGRESS'] },
    },
    include: {
      hoarding: true,
      owner: true,
      advertiser: true,
    },
  });

  const adminUsers = await prisma.user.findMany({
    where: { role: 'ADMIN', status: 'ACTIVE', deletedAt: null },
    select: { id: true, fullName: true, email: true },
  });

  const primaryAdmin = adminUsers[0] ?? {
    id: null,
    fullName: 'HoardSpace Operations',
    email: env.adminAlertEmail,
  };

  let emailsAttempted = 0;
  let emailsSent = 0;
  let duplicatesSkipped = 0;
  let failures = 0;

  for (const contract of contracts) {
    const expiry = calculateContractExpiry(contract.endDate, {
      referenceDate: now,
      contractStatus: contract.contractStatus,
      timeZone: tz,
    });

    // Transition overdue contracts automatically if still marked ACTIVE
    if (expiry.totalDaysRemaining < 0 && contract.contractStatus === 'ACTIVE') {
      await prisma.contract.update({
        where: { id: contract.id },
        data: { contractStatus: 'EXPIRED' },
      });
    }

    // Match exact threshold OR overdue unresolved (-1 threshold catches expired unresolved contracts)
    const matchedThreshold = reminderDays.find((d) =>
      d === -1 ? expiry.totalDaysRemaining < 0 : expiry.totalDaysRemaining === d
    );

    if (matchedThreshold === undefined) {
      continue;
    }

    const recipients: Array<{
      role: 'ADVERTISER' | 'OWNER' | 'ADMIN';
      name: string;
      email: string;
      userId: string | null;
    }> = [
      {
        role: 'ADVERTISER',
        name: contract.contactPerson || contract.advertiser.fullName,
        email: contract.email || contract.advertiser.email,
        userId: contract.advertiserId,
      },
      {
        role: 'OWNER',
        name: contract.owner.fullName,
        email: contract.owner.email,
        userId: contract.ownerId,
      },
      {
        role: 'ADMIN',
        name: primaryAdmin.fullName,
        email: primaryAdmin.email,
        userId: primaryAdmin.id,
      },
    ];

    for (const recipient of recipients) {
      const notificationKey = `${contract.id}:T${matchedThreshold}:${recipient.role}:${recipient.email}:${todayIST}`;

      // Database-level idempotency check prevents duplicate emails
      const existingLog = await prisma.emailLog.findUnique({ where: { notificationKey } });
      if (existingLog) {
        duplicatesSkipped += 1;
        continue;
      }

      const { subject, html } = renderContractExpiryTemplate({
        recipientName: recipient.name,
        recipientRole: recipient.role,
        clientName: contract.clientCompanyName,
        contractNumber: contract.contractNumber,
        hoardingCode: contract.hoarding.hoardingCode,
        hoardingTitle: contract.hoarding.title,
        location: `${contract.hoarding.locality}, ${contract.hoarding.city}`,
        startDate: contract.startDate,
        expiryDate: contract.endDate,
        remainingDays: expiry.totalDaysRemaining,
        contractAmount: Number(contract.totalContractValue),
        supportEmail: settings?.supportEmail || 'support@hoardspace.in',
        supportPhone: settings?.supportPhone || '+91 22 4890 1200',
      });

      const logRow = await prisma.emailLog.create({
        data: {
          notificationKey,
          emailType:
            matchedThreshold < 0
              ? 'CONTRACT_OVERDUE'
              : `CONTRACT_EXPIRY_${matchedThreshold}D`,
          recipientEmail: recipient.email,
          recipientRole: recipient.role,
          contractId: contract.id,
          subject,
          triggerDate: now,
          deliveryStatus: 'QUEUED',
        },
      });

      emailsAttempted += 1;
      const sendRes = await emailProvider.send({
        to: recipient.email,
        subject,
        html,
      });

      if (sendRes.success) {
        emailsSent += 1;
        await prisma.emailLog.update({
          where: { id: logRow.id },
          data: {
            deliveryStatus: 'SENT',
            providerMessageId: sendRes.providerMessageId,
            lastAttemptAt: new Date(),
          },
        });
      } else {
        failures += 1;
        await prisma.emailLog.update({
          where: { id: logRow.id },
          data: {
            deliveryStatus: 'FAILED',
            failureReason: sendRes.error || 'Delivery error',
            retryCount: { increment: 1 },
            lastAttemptAt: new Date(),
          },
        });
      }

      if (recipient.userId) {
        await prisma.notification.create({
          data: {
            userId: recipient.userId,
            type: 'CONTRACT_EXPIRY',
            title: `Contract ${contract.contractNumber} Expiry Alert`,
            message: `${contract.hoarding.hoardingCode} (${contract.clientCompanyName}): ${expiry.label}`,
          },
        });
      }
    }
  }

  return {
    checkedContracts: contracts.length,
    emailsAttempted,
    emailsSent,
    duplicatesSkipped,
    failures,
  };
}

export async function expireStaleReservations(): Promise<number> {
  const res = await prisma.reservation.updateMany({
    where: {
      status: 'ACTIVE',
      expiresAt: { lt: new Date() },
    },
    data: { status: 'EXPIRED' },
  });
  return res.count;
}

export function createExpiryQueue() {
  return new Queue(CONTRACT_EXPIRY_QUEUE, {
    connection: getRedisConnection() as never,
  });
}

export function startExpiryWorker() {
  const worker = new Worker(
    CONTRACT_EXPIRY_QUEUE,
    async (job) => {
      if (job.name === 'daily-expiry-sweep') {
        await expireStaleReservations();
        return runDailyContractExpirySweep();
      }
      return null;
    },
    { connection: getRedisConnection() as never }
  );

  worker.on('completed', (job, result) => {
    console.log(`[BullMQ] Job ${job.name} completed:`, result);
  });
  worker.on('failed', (job, err) => {
    console.error(`[BullMQ] Job ${job?.name} failed:`, err);
  });

  return worker;
}
