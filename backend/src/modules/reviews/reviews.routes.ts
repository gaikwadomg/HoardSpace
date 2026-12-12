import { NextFunction, Request, Response, Router } from 'express';
import { reviewCreateSchema } from '@hoardspace/shared';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';

const router = Router();

router.get('/hoarding/:hoardingId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { hoardingId: String(req.params.hoardingId), isApproved: true },
      include: { advertiser: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, requireRole('ADMIN', 'OWNER'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { role, userId } = req.user!;
    const reviews = await prisma.review.findMany({
      where: role === 'OWNER' ? { hoarding: { ownerId: userId } } : undefined,
      include: {
        hoarding: { select: { id: true, hoardingCode: true, title: true } },
        advertiser: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('ADVERTISER', 'ADMIN'),
  validateBody(reviewCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const booking = await prisma.booking.findUnique({ where: { id: req.body.bookingId } });
      if (!booking || booking.hoardingId !== req.body.hoardingId) {
        throw new AppError(404, 'Verified booking not found for this hoarding', 'BOOKING_NOT_FOUND');
      }
      if (req.user!.role === 'ADVERTISER' && booking.advertiserId !== req.user!.userId) {
        throw new AppError(403, 'You can only review your own bookings', 'FORBIDDEN');
      }
      if (booking.status !== 'COMPLETED') {
        throw new AppError(
          400,
          'Only completed bookings are eligible to submit a verified review',
          'BOOKING_NOT_COMPLETED'
        );
      }

      const review = await prisma.review.create({
        data: {
          hoardingId: req.body.hoardingId,
          bookingId: booking.id,
          advertiserId: req.user!.userId,
          rating: req.body.rating,
          title: req.body.title,
          comment: req.body.comment,
          isApproved: true,
        },
      });

      const stats = await prisma.review.aggregate({
        where: { hoardingId: req.body.hoardingId, isApproved: true },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await prisma.hoarding.update({
        where: { id: req.body.hoardingId },
        data: {
          averageRating: Number((stats._avg.rating ?? 0).toFixed(2)),
          reviewCount: stats._count.rating,
        },
      });

      res.status(201).json({ success: true, data: review });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id/reply',
  requireAuth,
  requireRole('OWNER', 'ADMIN'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const review = await prisma.review.findUnique({
        where: { id: String(req.params.id) },
        include: { hoarding: true },
      });
      if (!review) throw new AppError(404, 'Review not found', 'NOT_FOUND');
      if (req.user!.role === 'OWNER' && review.hoarding.ownerId !== req.user!.userId) {
        throw new AppError(403, 'Access denied', 'FORBIDDEN');
      }

      const updated = await prisma.review.update({
        where: { id: review.id },
        data: { ownerReply: req.body.ownerReply, repliedAt: new Date() },
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id/moderate',
  requireAuth,
  requireRole('ADMIN'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await prisma.review.update({
        where: { id: String(req.params.id) },
        data: { isApproved: Boolean(req.body.isApproved) },
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
