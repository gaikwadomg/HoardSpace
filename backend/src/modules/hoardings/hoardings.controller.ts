import { NextFunction, Request, Response } from 'express';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/errorHandler';
import { hoardingsService } from './hoardings.service';
import { getPublicUploadUrl } from '../../integrations/storage/fileStorage';

export const hoardingsController = {
  async listPublic(req: Request, res: Response, next: NextFunction) {
    try {
      const q = req.query;
      const result = await hoardingsService.searchMarketplace(
        {
          query: q.query ? String(q.query) : undefined,
          city: q.city ? String(q.city) : undefined,
          locality: q.locality ? String(q.locality) : undefined,
          pinCode: q.pinCode ? String(q.pinCode) : undefined,
          hoardingType: q.hoardingType ? (String(q.hoardingType) as never) : undefined,
          lightingStatus: q.lightingStatus ? (String(q.lightingStatus) as never) : undefined,
          minPrice: q.minPrice ? Number(q.minPrice) : undefined,
          maxPrice: q.maxPrice ? Number(q.maxPrice) : undefined,
          minWidth: q.minWidth ? Number(q.minWidth) : undefined,
          minHeight: q.minHeight ? Number(q.minHeight) : undefined,
          minRating: q.minRating ? Number(q.minRating) : undefined,
          availabilityStatus: q.availabilityStatus ? String(q.availabilityStatus) : undefined,
          startDate: q.startDate ? String(q.startDate) : undefined,
          endDate: q.endDate ? String(q.endDate) : undefined,
          lat: q.lat ? Number(q.lat) : undefined,
          lng: q.lng ? Number(q.lng) : undefined,
          radiusKm: q.radiusKm ? Number(q.radiusKm) : undefined,
          north: q.north ? Number(q.north) : undefined,
          south: q.south ? Number(q.south) : undefined,
          east: q.east ? Number(q.east) : undefined,
          west: q.west ? Number(q.west) : undefined,
          featuredOnly: q.featuredOnly === 'true',
          page: q.page ? Number(q.page) : 1,
          limit: q.limit ? Number(q.limit) : 20,
        },
        req.user?.userId
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async listManage(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await hoardingsService.listForManagement(req.user!, {
        search: req.query.search ? String(req.query.search) : undefined,
        status: req.query.status ? String(req.query.status) : undefined,
      });
      res.json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const item = await hoardingsService.getById(String(req.params.id), req.user?.userId);
      res.json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const item = await hoardingsService.create(req.user!, req.body);
      res.status(201).json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const item = await hoardingsService.update(req.user!, String(req.params.id), req.body);
      res.json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await hoardingsService.softDelete(req.user!, String(req.params.id));
      res.json({ success: true, message: 'Hoarding deleted successfully' });
    } catch (err) {
      next(err);
    }
  },

  async approveOrReject(req: Request, res: Response, next: NextFunction) {
    try {
      const { decision, reason } = req.body;
      if (!['APPROVED', 'REJECTED'].includes(decision)) {
        throw new AppError(400, 'decision must be APPROVED or REJECTED', 'BAD_REQUEST');
      }
      const item = await hoardingsService.approveOrReject(
        req.user!.userId,
        String(req.params.id),
        decision,
        reason
      );
      res.json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  },

  async updateAvailability(req: Request, res: Response, next: NextFunction) {
    try {
      const { availabilityStatus } = req.body;
      const item = await hoardingsService.update(req.user!, String(req.params.id), { availabilityStatus });
      res.json({ success: true, data: item });
    } catch (err) {
      next(err);
    }
  },

  async bulkAction(req: Request, res: Response, next: NextFunction) {
    try {
      const { ids, action } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new AppError(400, 'ids array is required', 'BAD_REQUEST');
      }
      const result = await hoardingsService.bulkAction(req.user!.userId, ids, action);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async uploadImages(req: Request, res: Response, next: NextFunction) {
    try {
      const hoarding = await prisma.hoarding.findUnique({ where: { id: String(req.params.id) } });
      if (!hoarding) throw new AppError(404, 'Hoarding not found', 'NOT_FOUND');
      if (req.user!.role === 'OWNER' && hoarding.ownerId !== req.user!.userId) {
        throw new AppError(403, 'Access denied', 'FORBIDDEN');
      }

      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        throw new AppError(400, 'No image files uploaded', 'BAD_REQUEST');
      }

      const existingCount = await prisma.hoardingImage.count({ where: { hoardingId: hoarding.id } });
      const created = await prisma.$transaction(
        files.map((file, idx) =>
          prisma.hoardingImage.create({
            data: {
              hoardingId: hoarding.id,
              url: getPublicUploadUrl(file.filename, 'hoardings'),
              isPrimary: existingCount === 0 && idx === 0,
              sortOrder: existingCount + idx,
            },
          })
        )
      );

      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  },

  async toggleSave(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await hoardingsService.toggleSaved(req.user!.userId, String(req.params.id));
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async listSaved(req: Request, res: Response, next: NextFunction) {
    try {
      const saved = await prisma.savedHoarding.findMany({
        where: { userId: req.user!.userId },
        include: {
          hoarding: {
            include: { images: { orderBy: { sortOrder: 'asc' } } },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      res.json({ success: true, data: saved.map((s) => s.hoarding) });
    } catch (err) {
      next(err);
    }
  },
};
