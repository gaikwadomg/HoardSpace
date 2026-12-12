import { Prisma } from '@prisma/client';
import { hasDateConflict, HoardingType, LightingStatus } from '@hoardspace/shared';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/errorHandler';
import { generateBusinessCode, recordAuditLog } from '../../utils/audit';

export interface HoardingSearchFilters {
  query?: string;
  city?: string;
  locality?: string;
  pinCode?: string;
  hoardingType?: HoardingType;
  lightingStatus?: LightingStatus;
  minPrice?: number;
  maxPrice?: number;
  minWidth?: number;
  minHeight?: number;
  minRating?: number;
  availabilityStatus?: string;
  startDate?: string;
  endDate?: string;
  // Spatial search
  lat?: number;
  lng?: number;
  radiusKm?: number;
  // Bounding box: west,south,east,north
  north?: number;
  south?: number;
  east?: number;
  west?: number;
  featuredOnly?: boolean;
  page?: number;
  limit?: number;
}

export class HoardingsService {
  /**
   * Public marketplace search combining PostGIS spatial filters + dynamic date-overlap availability.
   */
  async searchMarketplace(filters: HoardingSearchFilters, currentUserId?: string) {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(50, Math.max(1, filters.limit || 20));

    let spatialIds: string[] | null = null;

    // PostGIS bounding-box or radius query when coordinates are supplied
    if (
      filters.north !== undefined &&
      filters.south !== undefined &&
      filters.east !== undefined &&
      filters.west !== undefined
    ) {
      const rows = await prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM hoardings
        WHERE deleted_at IS NULL
          AND listing_status = 'APPROVED'
          AND (
            (location_geog IS NOT NULL AND ST_Intersects(
              location_geog,
              ST_MakeEnvelope(${filters.west}, ${filters.south}, ${filters.east}, ${filters.north}, 4326)::geography
            ))
            OR (latitude BETWEEN ${filters.south} AND ${filters.north} AND longitude BETWEEN ${filters.west} AND ${filters.east})
          )
      `;
      spatialIds = rows.map((r) => r.id);
    } else if (
      filters.lat !== undefined &&
      filters.lng !== undefined &&
      filters.radiusKm !== undefined
    ) {
      const radiusMeters = filters.radiusKm * 1000;
      const rows = await prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM hoardings
        WHERE deleted_at IS NULL
          AND listing_status = 'APPROVED'
          AND location_geog IS NOT NULL
          AND ST_DWithin(
            location_geog,
            ST_SetSRID(ST_MakePoint(${filters.lng}, ${filters.lat}), 4326)::geography,
            ${radiusMeters}
          )
      `;
      spatialIds = rows.map((r) => r.id);
    }

    if (spatialIds && spatialIds.length === 0) {
      return { items: [], total: 0, page, limit, totalPages: 0 };
    }

    const where: Prisma.HoardingWhereInput = {
      deletedAt: null,
      listingStatus: 'APPROVED',
      availabilityStatus: { notIn: ['UNDER_MAINTENANCE', 'INACTIVE'] },
      ...(spatialIds ? { id: { in: spatialIds } } : {}),
      ...(filters.city ? { city: { contains: filters.city, mode: 'insensitive' } } : {}),
      ...(filters.locality ? { locality: { contains: filters.locality, mode: 'insensitive' } } : {}),
      ...(filters.pinCode ? { pinCode: filters.pinCode } : {}),
      ...(filters.hoardingType ? { hoardingType: filters.hoardingType } : {}),
      ...(filters.lightingStatus ? { lightingStatus: filters.lightingStatus } : {}),
      ...(filters.minWidth ? { widthFt: { gte: filters.minWidth } } : {}),
      ...(filters.minHeight ? { heightFt: { gte: filters.minHeight } } : {}),
      ...(filters.minRating ? { averageRating: { gte: filters.minRating } } : {}),
      ...(filters.featuredOnly ? { isFeatured: true } : {}),
      ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
        ? {
            monthlyPrice: {
              ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
              ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
            },
          }
        : {}),
      ...(filters.query
        ? {
            OR: [
              { title: { contains: filters.query, mode: 'insensitive' } },
              { city: { contains: filters.query, mode: 'insensitive' } },
              { locality: { contains: filters.query, mode: 'insensitive' } },
              { pinCode: { contains: filters.query, mode: 'insensitive' } },
              { nearbyLandmarks: { contains: filters.query, mode: 'insensitive' } },
              { fullAddress: { contains: filters.query, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const candidates = await prisma.hoarding.findMany({
      where,
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        owner: {
          select: {
            id: true,
            fullName: true,
            ownerProfile: {
              select: {
                companyName: true,
                verificationStatus: true,
                averageRating: true,
                totalReviews: true,
              },
            },
          },
        },
        contracts: {
          where: {
            deletedAt: null,
            contractStatus: { in: ['ACTIVE', 'RENEWAL_IN_PROGRESS'] },
          },
          select: { startDate: true, endDate: true },
        },
        bookings: {
          where: { status: 'CONFIRMED' },
          select: { startDate: true, endDate: true },
        },
        reservations: {
          where: { status: 'ACTIVE', expiresAt: { gt: new Date() } },
          select: { startDate: true, endDate: true },
        },
        ...(currentUserId
          ? {
              savedBy: {
                where: { userId: currentUserId },
                select: { id: true },
              },
            }
          : {}),
      },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });

    const checkRange =
      filters.startDate && filters.endDate
        ? { startDate: filters.startDate, endDate: filters.endDate }
        : null;

    const nowDate = new Date().toISOString().slice(0, 10);

    const evaluated = candidates.map((h) => {
      const occupiedRanges = [
        ...h.contracts.map((c) => ({ startDate: c.startDate, endDate: c.endDate })),
        ...h.bookings.map((b) => ({ startDate: b.startDate, endDate: b.endDate })),
        ...h.reservations.map((r) => ({ startDate: r.startDate, endDate: r.endDate })),
      ];

      const isAvailableForSelectedDates = checkRange
        ? !hasDateConflict(checkRange, occupiedRanges)
        : !hasDateConflict({ startDate: nowDate, endDate: nowDate }, occupiedRanges);

      const { contracts: _c, bookings: _b, reservations: _r, ...rest } = h;
      return {
        ...rest,
        monthlyPrice: Number(h.monthlyPrice),
        yearlyPrice: Number(h.yearlyPrice),
        isAvailableForSelectedDates,
        isSaved: Array.isArray((h as { savedBy?: unknown[] }).savedBy)
          ? ((h as { savedBy?: unknown[] }).savedBy?.length ?? 0) > 0
          : false,
      };
    });

    const filtered = evaluated.filter((item) => {
      if (filters.availabilityStatus === 'AVAILABLE') {
        return item.isAvailableForSelectedDates;
      }
      if (filters.availabilityStatus === 'OCCUPIED') {
        return !item.isAvailableForSelectedDates;
      }
      if (checkRange) {
        return item.isAvailableForSelectedDates;
      }
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const items = filtered.slice((page - 1) * limit, page * limit);

    return { items, total, page, limit, totalPages };
  }

  async getById(id: string, currentUserId?: string) {
    const hoarding = await prisma.hoarding.findFirst({
      where: { id, deletedAt: null },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        owner: {
          select: {
            id: true,
            fullName: true,
            ownerProfile: true,
          },
        },
        reviews: {
          where: { isApproved: true },
          include: {
            advertiser: { select: { id: true, fullName: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        contracts: {
          where: {
            deletedAt: null,
            contractStatus: { in: ['ACTIVE', 'RENEWAL_IN_PROGRESS'] },
          },
          select: { startDate: true, endDate: true },
        },
        bookings: {
          where: { status: 'CONFIRMED' },
          select: { startDate: true, endDate: true },
        },
        reservations: {
          where: { status: 'ACTIVE', expiresAt: { gt: new Date() } },
          select: { startDate: true, endDate: true },
        },
        ...(currentUserId
          ? {
              savedBy: {
                where: { userId: currentUserId },
                select: { id: true },
              },
            }
          : {}),
      },
    });

    if (!hoarding) {
      throw new AppError(404, 'Hoarding not found', 'NOT_FOUND');
    }

    const bookedRanges = [
      ...hoarding.contracts.map((c) => ({ startDate: c.startDate, endDate: c.endDate, source: 'CONTRACT' })),
      ...hoarding.bookings.map((b) => ({ startDate: b.startDate, endDate: b.endDate, source: 'BOOKING' })),
      ...hoarding.reservations.map((r) => ({ startDate: r.startDate, endDate: r.endDate, source: 'RESERVATION' })),
    ];

    const similar = await prisma.hoarding.findMany({
      where: {
        id: { not: hoarding.id },
        city: hoarding.city,
        listingStatus: 'APPROVED',
        deletedAt: null,
      },
      include: { images: { orderBy: { sortOrder: 'asc' } } },
      take: 3,
    });

    return {
      ...hoarding,
      monthlyPrice: Number(hoarding.monthlyPrice),
      yearlyPrice: Number(hoarding.yearlyPrice),
      bookedRanges,
      similar: similar.map((s) => ({
        ...s,
        monthlyPrice: Number(s.monthlyPrice),
        yearlyPrice: Number(s.yearlyPrice),
      })),
    };
  }

  async listForManagement(user: { userId: string; role: string }, query: { search?: string; status?: string }) {
    const where: Prisma.HoardingWhereInput = {
      deletedAt: null,
      // Strict owner-level data isolation
      ...(user.role === 'OWNER' ? { ownerId: user.userId } : {}),
      ...(query.status ? { listingStatus: query.status as never } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              { hoardingCode: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
              { locality: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const items = await prisma.hoarding.findMany({
      where,
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        owner: {
          select: { id: true, fullName: true, email: true, ownerProfile: { select: { companyName: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return items.map((h) => ({
      ...h,
      monthlyPrice: Number(h.monthlyPrice),
      yearlyPrice: Number(h.yearlyPrice),
    }));
  }

  async create(
    actor: { userId: string; role: string },
    data: {
      ownerId?: string;
      title: string;
      description: string;
      city: string;
      state: string;
      locality: string;
      fullAddress: string;
      pinCode: string;
      latitude: number;
      longitude: number;
      widthFt: number;
      heightFt: number;
      hoardingType: HoardingType;
      monthlyPrice: number;
      yearlyPrice: number;
      lightingStatus: LightingStatus;
      trafficVisibility: string;
      nearbyLandmarks: string;
      advertisingPermissions: string;
      imageUrls?: string[];
    }
  ) {
    const effectiveOwnerId =
      actor.role === 'ADMIN' && data.ownerId ? data.ownerId : actor.userId;

    const hoardingCode = generateBusinessCode('HS');
    const images = (data.imageUrls && data.imageUrls.length > 0
      ? data.imageUrls
      : ['/images/hoardings/unipole-highway.jpg']
    ).map((url, idx) => ({
      url,
      isPrimary: idx === 0,
      sortOrder: idx,
    }));

    const created = await prisma.hoarding.create({
      data: {
        hoardingCode,
        ownerId: effectiveOwnerId,
        title: data.title,
        description: data.description,
        city: data.city,
        state: data.state,
        locality: data.locality,
        fullAddress: data.fullAddress,
        pinCode: data.pinCode,
        latitude: data.latitude,
        longitude: data.longitude,
        widthFt: data.widthFt,
        heightFt: data.heightFt,
        hoardingType: data.hoardingType,
        monthlyPrice: data.monthlyPrice,
        yearlyPrice: data.yearlyPrice,
        lightingStatus: data.lightingStatus,
        trafficVisibility: data.trafficVisibility,
        nearbyLandmarks: data.nearbyLandmarks,
        advertisingPermissions: data.advertisingPermissions,
        listingStatus: actor.role === 'ADMIN' ? 'APPROVED' : 'PENDING_APPROVAL',
        availabilityStatus: 'AVAILABLE',
        images: { create: images },
      },
      include: { images: true },
    });

    await recordAuditLog({
      actorId: actor.userId,
      action: 'HOARDING_CREATED',
      entityType: 'Hoarding',
      entityId: created.id,
      metadata: { hoardingCode: created.hoardingCode, ownerId: effectiveOwnerId },
    });

    return created;
  }

  async update(
    actor: { userId: string; role: string },
    hoardingId: string,
    data: Record<string, unknown>
  ) {
    const existing = await prisma.hoarding.findFirst({ where: { id: hoardingId, deletedAt: null } });
    if (!existing) throw new AppError(404, 'Hoarding not found', 'NOT_FOUND');

    if (actor.role === 'OWNER' && existing.ownerId !== actor.userId) {
      throw new AppError(403, 'You can only modify your own hoardings', 'OWNER_ISOLATION_VIOLATION');
    }

    const updated = await prisma.hoarding.update({
      where: { id: hoardingId },
      data: data as Prisma.HoardingUpdateInput,
      include: { images: true },
    });

    await recordAuditLog({
      actorId: actor.userId,
      action: 'HOARDING_UPDATED',
      entityType: 'Hoarding',
      entityId: hoardingId,
    });

    return updated;
  }

  async softDelete(actor: { userId: string; role: string }, hoardingId: string) {
    const existing = await prisma.hoarding.findFirst({ where: { id: hoardingId, deletedAt: null } });
    if (!existing) throw new AppError(404, 'Hoarding not found', 'NOT_FOUND');

    if (actor.role === 'OWNER' && existing.ownerId !== actor.userId) {
      throw new AppError(403, 'You can only delete your own hoardings', 'OWNER_ISOLATION_VIOLATION');
    }

    await prisma.hoarding.update({
      where: { id: hoardingId },
      data: { deletedAt: new Date(), listingStatus: 'INACTIVE', availabilityStatus: 'INACTIVE' },
    });

    await recordAuditLog({
      actorId: actor.userId,
      action: 'HOARDING_DELETED',
      entityType: 'Hoarding',
      entityId: hoardingId,
    });
  }

  async approveOrReject(
    adminId: string,
    hoardingId: string,
    decision: 'APPROVED' | 'REJECTED',
    reason?: string
  ) {
    const updated = await prisma.hoarding.update({
      where: { id: hoardingId },
      data: {
        listingStatus: decision,
        rejectionReason: decision === 'REJECTED' ? reason || 'Does not meet listing criteria' : null,
      },
    });

    await recordAuditLog({
      actorId: adminId,
      action: `HOARDING_${decision}`,
      entityType: 'Hoarding',
      entityId: hoardingId,
      metadata: { reason },
    });

    return updated;
  }

  async bulkAction(
    adminId: string,
    ids: string[],
    action: 'APPROVE' | 'REJECT' | 'DEACTIVATE'
  ) {
    const statusMap = {
      APPROVE: 'APPROVED',
      REJECT: 'REJECTED',
      DEACTIVATE: 'INACTIVE',
    } as const;

    const result = await prisma.hoarding.updateMany({
      where: { id: { in: ids }, deletedAt: null },
      data: { listingStatus: statusMap[action] },
    });

    await recordAuditLog({
      actorId: adminId,
      action: `HOARDING_BULK_${action}`,
      entityType: 'Hoarding',
      entityId: ids.join(','),
      metadata: { count: result.count },
    });

    return result;
  }

  async toggleSaved(userId: string, hoardingId: string) {
    const existing = await prisma.savedHoarding.findUnique({
      where: { userId_hoardingId: { userId, hoardingId } },
    });

    if (existing) {
      await prisma.savedHoarding.delete({ where: { id: existing.id } });
      return { saved: false };
    }
    await prisma.savedHoarding.create({ data: { userId, hoardingId } });
    return { saved: true };
  }
}

export const hoardingsService = new HoardingsService();
