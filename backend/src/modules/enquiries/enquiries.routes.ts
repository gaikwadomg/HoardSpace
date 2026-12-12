import { NextFunction, Request, Response, Router } from 'express';
import { enquiryCreateSchema } from '@hoardspace/shared';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/errorHandler';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { generateBusinessCode, recordAuditLog } from '../../utils/audit';

const router = Router();

router.post(
  '/',
  optionalAuth,
  validateBody(enquiryCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const hoarding = await prisma.hoarding.findUnique({ where: { id: req.body.hoardingId } });
      if (!hoarding) throw new AppError(404, 'Hoarding not found', 'NOT_FOUND');

      const enquiryNumber = generateBusinessCode('ENQ');
      const enquiry = await prisma.enquiry.create({
        data: {
          enquiryNumber,
          hoardingId: hoarding.id,
          advertiserId: req.user?.userId ?? null,
          name: req.body.name,
          company: req.body.company,
          email: req.body.email,
          phone: req.body.phone,
          campaignStartDate: new Date(req.body.campaignStartDate),
          campaignEndDate: new Date(req.body.campaignEndDate),
          budget: req.body.budget,
          requirements: req.body.requirements,
          status: 'NEW',
        },
        include: {
          hoarding: { select: { id: true, hoardingCode: true, title: true, ownerId: true } },
        },
      });

      // Notify owner & admins in-app
      const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
      const recipients = [hoarding.ownerId, ...admins.map((a) => a.id)];
      await prisma.notification.createMany({
        data: recipients.map((userId) => ({
          userId,
          type: 'ENQUIRY_CREATED',
          title: `New Enquiry ${enquiryNumber}`,
          message: `${req.body.company} enquired about ${hoarding.title}`,
          linkUrl: `/dashboard/owner/enquiries`,
        })),
      });

      res.status(201).json({ success: true, data: enquiry });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { role, userId } = req.user!;
    const enquiries = await prisma.enquiry.findMany({
      where: {
        ...(role === 'OWNER' ? { hoarding: { ownerId: userId } } : {}),
        ...(role === 'ADVERTISER' ? { advertiserId: userId } : {}),
      },
      include: {
        hoarding: {
          select: { id: true, hoardingCode: true, title: true, city: true, locality: true, ownerId: true },
        },
        assignedTo: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: enquiries.map((e) => ({ ...e, budget: Number(e.budget) })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/status',
  requireAuth,
  requireRole('ADMIN', 'OWNER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = await prisma.enquiry.findUnique({
        where: { id: String(req.params.id) },
        include: { hoarding: true },
      });
      if (!existing) throw new AppError(404, 'Enquiry not found', 'NOT_FOUND');
      if (req.user!.role === 'OWNER' && existing.hoarding.ownerId !== req.user!.userId) {
        throw new AppError(403, 'Access denied', 'OWNER_ISOLATION_VIOLATION');
      }

      const { status, assignedToId, internalNotes } = req.body;
      const updated = await prisma.enquiry.update({
        where: { id: existing.id },
        data: {
          ...(status ? { status } : {}),
          ...(assignedToId !== undefined ? { assignedToId } : {}),
          ...(internalNotes !== undefined ? { internalNotes } : {}),
        },
      });

      await recordAuditLog({
        actorId: req.user!.userId,
        action: 'ENQUIRY_STATUS_UPDATED',
        entityType: 'Enquiry',
        entityId: updated.id,
        metadata: { status: updated.status },
      });

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
