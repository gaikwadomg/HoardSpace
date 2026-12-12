import { NextFunction, Request, Response, Router } from 'express';
import { platformSettingsSchema } from '@hoardspace/shared';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { runDailyContractExpirySweep } from '../../jobs/contractExpiryJob';
import { emailProvider, renderContractExpiryTemplate } from '../../integrations/email/resendProvider';

const router = Router();

router.get('/in-app', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.notification.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

router.patch('/in-app/:id/read', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.notification.updateMany({
      where: { id: String(req.params.id), userId: req.user!.userId },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/emails', requireAuth, requireRole('ADMIN'), async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const logs = await prisma.emailLog.findMany({
      include: {
        contract: { select: { id: true, contractNumber: true, clientCompanyName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
});

router.post('/emails/:id/retry', requireAuth, requireRole('ADMIN'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const log = await prisma.emailLog.findUnique({
      where: { id: String(req.params.id) },
      include: { contract: { include: { hoarding: true } } },
    });
    if (!log) throw new AppError(404, 'Email log not found', 'NOT_FOUND');

    let html = `<p>${log.subject}</p>`;
    if (log.contract) {
      html = renderContractExpiryTemplate({
        recipientName: log.recipientRole,
        recipientRole: log.recipientRole as 'ADVERTISER' | 'OWNER' | 'ADMIN',
        clientName: log.contract.clientCompanyName,
        contractNumber: log.contract.contractNumber,
        hoardingCode: log.contract.hoarding.hoardingCode,
        hoardingTitle: log.contract.hoarding.title,
        location: `${log.contract.hoarding.locality}, ${log.contract.hoarding.city}`,
        startDate: log.contract.startDate,
        expiryDate: log.contract.endDate,
        remainingDays: 0,
        contractAmount: Number(log.contract.totalContractValue),
        supportEmail: 'support@hoardspace.in',
        supportPhone: '+91 22 4890 1200',
      }).html;
    }

    const result = await emailProvider.send({
      to: log.recipientEmail,
      subject: log.subject,
      html,
    });

    const updated = await prisma.emailLog.update({
      where: { id: log.id },
      data: {
        deliveryStatus: result.success ? 'SENT' : 'FAILED',
        providerMessageId: result.providerMessageId,
        failureReason: result.success ? null : result.error,
        retryCount: { increment: 1 },
        lastAttemptAt: new Date(),
      },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/run-expiry-check',
  requireAuth,
  requireRole('ADMIN'),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const summary = await runDailyContractExpirySweep();
      res.json({ success: true, data: summary });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/settings', requireAuth, requireRole('ADMIN'), async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await prisma.platformSetting.upsert({
      where: { id: 'global' },
      update: {},
      create: { id: 'global' },
    });
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/settings',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(platformSettingsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await prisma.platformSetting.upsert({
        where: { id: 'global' },
        update: req.body,
        create: { id: 'global', ...req.body },
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
