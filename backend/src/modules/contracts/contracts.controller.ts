import { NextFunction, Request, Response } from 'express';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/errorHandler';
import { contractsService } from './contracts.service';
import { privateDocExists, resolvePrivateDocPath } from '../../integrations/storage/fileStorage';
import { recordAuditLog } from '../../utils/audit';

export const contractsController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await contractsService.list(req.user!, {
        expiryBucket: req.query.expiryBucket ? String(req.query.expiryBucket) : undefined,
        status: req.query.status ? String(req.query.status) : undefined,
        client: req.query.client ? String(req.query.client) : undefined,
        ownerId: req.query.ownerId ? String(req.query.ownerId) : undefined,
        hoardingId: req.query.hoardingId ? String(req.query.hoardingId) : undefined,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async calendar(req: Request, res: Response, next: NextFunction) {
    try {
      const events = await contractsService.getCalendarEvents(req.user!);
      res.json({ success: true, data: events });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await contractsService.getById(req.user!, String(req.params.id));
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await contractsService.create(req.user!.userId, req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async renew(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await contractsService.processRenewal(
        req.user!.userId,
        String(req.params.id),
        req.body
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async terminate(req: Request, res: Response, next: NextFunction) {
    try {
      const contract = await prisma.contract.update({
        where: { id: String(req.params.id) },
        data: { contractStatus: 'TERMINATED' },
      });
      await prisma.hoarding.update({
        where: { id: contract.hoardingId },
        data: { availabilityStatus: 'AVAILABLE' },
      });
      await recordAuditLog({
        actorId: req.user!.userId,
        action: 'CONTRACT_TERMINATED',
        entityType: 'Contract',
        entityId: contract.id,
      });
      res.json({ success: true, data: contract });
    } catch (err) {
      next(err);
    }
  },

  async uploadDocument(req: Request, res: Response, next: NextFunction) {
    try {
      const contract = await prisma.contract.findUnique({ where: { id: String(req.params.id) } });
      if (!contract) throw new AppError(404, 'Contract not found', 'NOT_FOUND');

      if (req.user!.role === 'OWNER' && contract.ownerId !== req.user!.userId) {
        throw new AppError(403, 'Access denied', 'FORBIDDEN');
      }
      if (!req.file) {
        throw new AppError(400, 'PDF document file is required', 'BAD_REQUEST');
      }

      const doc = await prisma.contractDocument.create({
        data: {
          contractId: contract.id,
          fileName: req.file.originalname,
          storageKey: req.file.filename,
          mimeType: req.file.mimetype,
          fileSize: req.file.size,
          uploadedById: req.user!.userId,
        },
      });

      await recordAuditLog({
        actorId: req.user!.userId,
        action: 'CONTRACT_DOCUMENT_UPLOADED',
        entityType: 'ContractDocument',
        entityId: doc.id,
        metadata: { contractId: contract.id, fileName: doc.fileName },
      });

      res.status(201).json({ success: true, data: doc });
    } catch (err) {
      next(err);
    }
  },

  async downloadDocument(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await prisma.contractDocument.findUnique({
        where: { id: String(req.params.docId) },
        include: { contract: true },
      });
      if (!doc || doc.contractId !== String(req.params.id)) {
        throw new AppError(404, 'Document not found', 'NOT_FOUND');
      }

      const { role, userId } = req.user!;
      if (role === 'OWNER' && doc.contract.ownerId !== userId) {
        throw new AppError(403, 'Access denied', 'FORBIDDEN');
      }
      if (role === 'ADVERTISER' && doc.contract.advertiserId !== userId) {
        throw new AppError(403, 'Access denied', 'FORBIDDEN');
      }

      if (!privateDocExists(doc.storageKey)) {
        throw new AppError(404, 'Stored file missing on disk', 'FILE_MISSING');
      }

      const filePath = resolvePrivateDocPath(doc.storageKey);
      res.setHeader('Content-Type', doc.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${doc.fileName}"`);
      res.sendFile(filePath);
    } catch (err) {
      next(err);
    }
  },
};
