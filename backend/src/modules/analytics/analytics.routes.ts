import { NextFunction, Request, Response, Router } from 'express';
import { calculateContractExpiry } from '@hoardspace/shared';
import { prisma } from '../../config/prisma';
import { requireAuth, requireRole } from '../../middleware/auth';

const router = Router();

router.get('/admin', requireAuth, requireRole('ADMIN'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const startDate = req.query.startDate ? new Date(String(req.query.startDate)) : undefined;
    const endDate = req.query.endDate ? new Date(String(req.query.endDate)) : undefined;

    const [
      totalHoardings,
      availableHoardings,
      occupiedHoardings,
      totalOwners,
      totalAdvertisers,
      contracts,
      totalEnquiries,
      confirmedBookings,
      payments,
      pendingOwners,
      pendingHoardings,
      recentEnquiries,
      recentBookings,
      emailLogs,
      hoardingsByCity,
    ] = await Promise.all([
      prisma.hoarding.count({ where: { deletedAt: null } }),
      prisma.hoarding.count({ where: { deletedAt: null, availabilityStatus: 'AVAILABLE' } }),
      prisma.hoarding.count({ where: { deletedAt: null, availabilityStatus: 'OCCUPIED' } }),
      prisma.user.count({ where: { deletedAt: null, role: 'OWNER' } }),
      prisma.user.count({ where: { deletedAt: null, role: 'ADVERTISER' } }),
      prisma.contract.findMany({
        where: {
          deletedAt: null,
          ...(startDate || endDate
            ? {
                createdAt: {
                  ...(startDate ? { gte: startDate } : {}),
                  ...(endDate ? { lte: endDate } : {}),
                },
              }
            : {}),
        },
        include: {
          hoarding: { select: { hoardingCode: true, title: true, city: true } },
          owner: { select: { id: true, fullName: true } },
        },
      }),
      prisma.enquiry.count(),
      prisma.booking.count({ where: { status: 'CONFIRMED' } }),
      prisma.payment.findMany({
        where: { paymentStatus: { in: ['PAID', 'PARTIALLY_PAID'] } },
      }),
      prisma.ownerProfile.findMany({
        where: { verificationStatus: 'PENDING' },
        include: { user: { select: { id: true, fullName: true, email: true } } },
        take: 5,
      }),
      prisma.hoarding.findMany({
        where: { listingStatus: 'PENDING_APPROVAL', deletedAt: null },
        select: { id: true, hoardingCode: true, title: true, city: true, createdAt: true },
        take: 5,
      }),
      prisma.enquiry.findMany({
        include: { hoarding: { select: { hoardingCode: true, title: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.booking.findMany({
        include: {
          hoarding: { select: { hoardingCode: true, title: true } },
          advertiser: { select: { fullName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.emailLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
      prisma.hoarding.groupBy({
        by: ['city'],
        where: { deletedAt: null },
        _count: { id: true },
      }),
    ]);

    const activeContracts = contracts.filter(
      (c) => c.contractStatus === 'ACTIVE' || c.contractStatus === 'RENEWAL_IN_PROGRESS'
    );
    const expiringContracts = activeContracts.filter((c) => {
      const exp = calculateContractExpiry(c.endDate, { contractStatus: c.contractStatus });
      return !exp.isExpired && exp.totalDaysRemaining <= 90;
    });
    const expiredContracts = contracts.filter((c) => c.contractStatus === 'EXPIRED');
    const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amountReceived), 0);

    res.json({
      success: true,
      data: {
        kpis: {
          totalHoardings,
          availableHoardings,
          occupiedHoardings,
          totalOwners,
          totalAdvertisers,
          activeContracts: activeContracts.length,
          expiringContracts: expiringContracts.length,
          expiredContracts: expiredContracts.length,
          totalEnquiries,
          confirmedBookings,
          totalRevenue,
        },
        pendingOwners,
        pendingHoardings,
        recentEnquiries,
        recentBookings,
        upcomingExpirations: expiringContracts.slice(0, 6).map((c) => ({
          id: c.id,
          contractNumber: c.contractNumber,
          clientCompanyName: c.clientCompanyName,
          hoarding: c.hoarding,
          endDate: c.endDate,
          expiry: calculateContractExpiry(c.endDate, { contractStatus: c.contractStatus }),
        })),
        emailLogs,
        geographicInventory: hoardingsByCity.map((g) => ({ city: g.city, count: g._count.id })),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/owner', requireAuth, requireRole('OWNER'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ownerId = req.user!.userId;
    const [totalHoardings, availableHoardings, occupiedHoardings, contracts, pendingEnquiries, payments] =
      await Promise.all([
        prisma.hoarding.count({ where: { ownerId, deletedAt: null } }),
        prisma.hoarding.count({ where: { ownerId, deletedAt: null, availabilityStatus: 'AVAILABLE' } }),
        prisma.hoarding.count({ where: { ownerId, deletedAt: null, availabilityStatus: 'OCCUPIED' } }),
        prisma.contract.findMany({ where: { ownerId, deletedAt: null } }),
        prisma.enquiry.count({ where: { hoarding: { ownerId }, status: { in: ['NEW', 'CONTACTED'] } } }),
        prisma.payment.findMany({
          where: { contract: { ownerId }, paymentStatus: { in: ['PAID', 'PARTIALLY_PAID'] } },
        }),
      ]);

    const activeContracts = contracts.filter(
      (c) => c.contractStatus === 'ACTIVE' || c.contractStatus === 'RENEWAL_IN_PROGRESS'
    );
    const expiringContracts = activeContracts.filter(
      (c) => calculateContractExpiry(c.endDate).totalDaysRemaining <= 90
    );
    const monthlyRevenue = activeContracts.reduce(
      (sum, c) => sum + Number(c.monthlyRentalAmount),
      0
    );
    const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amountReceived), 0);

    res.json({
      success: true,
      data: {
        kpis: {
          totalHoardings,
          availableHoardings,
          occupiedHoardings,
          activeContracts: activeContracts.length,
          expiringContracts: expiringContracts.length,
          pendingEnquiries,
          monthlyRevenue,
          totalRevenue,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/advertiser', requireAuth, requireRole('ADVERTISER'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const advertiserId = req.user!.userId;
    const [enquiriesCount, bookingsCount, activeContractsCount, previousContractsCount, savedCount] =
      await Promise.all([
        prisma.enquiry.count({ where: { advertiserId } }),
        prisma.booking.count({ where: { advertiserId } }),
        prisma.contract.count({
          where: { advertiserId, contractStatus: { in: ['ACTIVE', 'RENEWAL_IN_PROGRESS'] } },
        }),
        prisma.contract.count({
          where: { advertiserId, contractStatus: { in: ['EXPIRED', 'RENEWED', 'TERMINATED'] } },
        }),
        prisma.savedHoarding.count({ where: { userId: advertiserId } }),
      ]);

    res.json({
      success: true,
      data: {
        kpis: {
          enquiriesCount,
          bookingsCount,
          activeContractsCount,
          previousContractsCount,
          savedCount,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', requireAuth, requireRole('ADMIN'), async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const logs = await prisma.auditLog.findMany({
      include: { actor: { select: { id: true, fullName: true, email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
});

export default router;
