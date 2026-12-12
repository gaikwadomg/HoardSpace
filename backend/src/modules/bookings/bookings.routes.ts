import { NextFunction, Request, Response, Router } from 'express';
import { bookingCreateSchema, hasDateConflict } from '@hoardspace/shared';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { generateBusinessCode, recordAuditLog } from '../../utils/audit';

const router = Router();

async function verifyNoDateConflictsTx(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  hoardingId: string,
  startDate: string | Date,
  endDate: string | Date,
  excludeBookingId?: string
) {
  const [contracts, bookings, reservations] = await Promise.all([
    tx.contract.findMany({
      where: {
        hoardingId,
        deletedAt: null,
        contractStatus: { in: ['ACTIVE', 'RENEWAL_IN_PROGRESS'] },
      },
      select: { startDate: true, endDate: true },
    }),
    tx.booking.findMany({
      where: {
        hoardingId,
        status: 'CONFIRMED',
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
      },
      select: { startDate: true, endDate: true },
    }),
    tx.reservation.findMany({
      where: {
        hoardingId,
        status: 'ACTIVE',
        expiresAt: { gt: new Date() },
      },
      select: { startDate: true, endDate: true },
    }),
  ]);

  const occupied = [...contracts, ...bookings, ...reservations];
  if (hasDateConflict({ startDate, endDate }, occupied)) {
    throw new AppError(
      409,
      'Selected campaign dates conflict with an existing booking, reservation, or active contract.',
      'BOOKING_DATE_CONFLICT'
    );
  }
}

router.post(
  '/reserve',
  requireAuth,
  requireRole('ADVERTISER', 'ADMIN'),
  validateBody(bookingCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM hoardings WHERE id = ${req.body.hoardingId} FOR UPDATE`;
        const hoarding = await tx.hoarding.findUnique({ where: { id: req.body.hoardingId } });
        if (!hoarding) throw new AppError(404, 'Hoarding not found', 'NOT_FOUND');

        await verifyNoDateConflictsTx(tx, hoarding.id, req.body.startDate, req.body.endDate);

        const settings = await tx.platformSetting.findUnique({ where: { id: 'global' } });
        const holdHours = settings?.reservationHoldHours ?? 48;
        const expiresAt = new Date(Date.now() + holdHours * 3600 * 1000);

        return tx.reservation.create({
          data: {
            hoardingId: hoarding.id,
            advertiserId: req.user!.userId,
            startDate: new Date(req.body.startDate),
            endDate: new Date(req.body.endDate),
            status: 'ACTIVE',
            expiresAt,
          },
        });
      });

      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/',
  requireAuth,
  requireRole('ADVERTISER', 'ADMIN'),
  validateBody(bookingCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const booking = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM hoardings WHERE id = ${req.body.hoardingId} FOR UPDATE`;
        const hoarding = await tx.hoarding.findUnique({ where: { id: req.body.hoardingId } });
        if (!hoarding) throw new AppError(404, 'Hoarding not found', 'NOT_FOUND');

        await verifyNoDateConflictsTx(tx, hoarding.id, req.body.startDate, req.body.endDate);

        return tx.booking.create({
          data: {
            bookingNumber: generateBusinessCode('BKG'),
            hoardingId: hoarding.id,
            advertiserId: req.user!.userId,
            startDate: new Date(req.body.startDate),
            endDate: new Date(req.body.endDate),
            agreedMonthlyPrice: req.body.agreedMonthlyPrice ?? Number(hoarding.monthlyPrice),
            status: 'REQUESTED',
            notes: req.body.notes,
          },
        });
      });

      res.status(201).json({ success: true, data: booking });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { role, userId } = req.user!;
    const [bookings, reservations] = await Promise.all([
      prisma.booking.findMany({
        where: {
          ...(role === 'OWNER' ? { hoarding: { ownerId: userId } } : {}),
          ...(role === 'ADVERTISER' ? { advertiserId: userId } : {}),
        },
        include: {
          hoarding: {
            select: { id: true, hoardingCode: true, title: true, city: true, ownerId: true },
          },
          advertiser: { select: { id: true, fullName: true, email: true } },
          review: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.reservation.findMany({
        where: {
          ...(role === 'OWNER' ? { hoarding: { ownerId: userId } } : {}),
          ...(role === 'ADVERTISER' ? { advertiserId: userId } : {}),
        },
        include: {
          hoarding: { select: { id: true, hoardingCode: true, title: true, city: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    res.json({
      success: true,
      data: {
        bookings: bookings.map((b) => ({ ...b, agreedMonthlyPrice: Number(b.agreedMonthlyPrice) })),
        reservations,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/confirm',
  requireAuth,
  requireRole('ADMIN', 'OWNER'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const confirmed = await prisma.$transaction(async (tx) => {
        const existing = await tx.booking.findUnique({
          where: { id: String(req.params.id) },
          include: { hoarding: true },
        });
        if (!existing) throw new AppError(404, 'Booking not found', 'NOT_FOUND');

        if (req.user!.role === 'OWNER' && existing.hoarding.ownerId !== req.user!.userId) {
          throw new AppError(403, 'Access denied', 'OWNER_ISOLATION_VIOLATION');
        }

        await tx.$queryRaw`SELECT id FROM hoardings WHERE id = ${existing.hoardingId} FOR UPDATE`;
        await verifyNoDateConflictsTx(
          tx,
          existing.hoardingId,
          existing.startDate,
          existing.endDate,
          existing.id
        );

        const updated = await tx.booking.update({
          where: { id: existing.id },
          data: { status: 'CONFIRMED' },
        });

        await recordAuditLog({
          actorId: req.user!.userId,
          action: 'BOOKING_CONFIRMED',
          entityType: 'Booking',
          entityId: updated.id,
        });

        return updated;
      });

      res.json({ success: true, data: confirmed });
    } catch (err) {
      next(err);
    }
  }
);

router.patch('/:id/cancel', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.booking.findUnique({
      where: { id: String(req.params.id) },
      include: { hoarding: true },
    });
    if (!existing) throw new AppError(404, 'Booking not found', 'NOT_FOUND');

    const { role, userId } = req.user!;
    if (role === 'ADVERTISER' && existing.advertiserId !== userId) {
      throw new AppError(403, 'Access denied', 'FORBIDDEN');
    }
    if (role === 'OWNER' && existing.hoarding.ownerId !== userId) {
      throw new AppError(403, 'Access denied', 'OWNER_ISOLATION_VIOLATION');
    }

    const updated = await prisma.booking.update({
      where: { id: existing.id },
      data: { status: 'CANCELLED' },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
