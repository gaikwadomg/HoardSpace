import { NextFunction, Request, Response } from 'express';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/errorHandler';
import { authService } from './auth.service';
import { recordAuditLog } from '../../utils/audit';
import bcrypt from 'bcryptjs';

export const authController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.register(req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.login(req.body.email, req.body.password);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) throw new AppError(400, 'refreshToken is required', 'BAD_REQUEST');
      const result = await authService.refresh(refreshToken);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.user) {
        await authService.logout(req.user.userId);
      }
      res.json({ success: true, message: 'Logged out successfully' });
    } catch (err) {
      next(err);
    }
  },

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await authService.getProfile(req.user!.userId);
      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { fullName, phone, companyName, gstNumber, panNumber, city, state, address } = req.body;
      const kycDocumentUrl = req.file ? `/private-docs/${req.file.filename}` : undefined;

      const updated = await prisma.user.update({
        where: { id: userId },
        data: {
          ...(fullName ? { fullName } : {}),
          ...(phone ? { phone } : {}),
        },
        include: { ownerProfile: true, advertiserProfile: true },
      });

      if (updated.role === 'OWNER') {
        await prisma.ownerProfile.upsert({
          where: { userId },
          update: {
            ...(companyName ? { companyName } : {}),
            ...(gstNumber !== undefined ? { gstNumber } : {}),
            ...(panNumber !== undefined ? { panNumber } : {}),
            ...(city !== undefined ? { city } : {}),
            ...(state !== undefined ? { state } : {}),
            ...(address !== undefined ? { address } : {}),
            ...(kycDocumentUrl ? { kycDocumentUrl } : {}),
          },
          create: {
            userId,
            companyName: companyName || updated.fullName,
            gstNumber,
            panNumber,
            city,
            state,
            address,
            kycDocumentUrl,
          },
        });
      } else if (updated.role === 'ADVERTISER') {
        await prisma.advertiserProfile.upsert({
          where: { userId },
          update: {
            ...(companyName ? { companyName } : {}),
            ...(gstNumber !== undefined ? { gstNumber } : {}),
            ...(city !== undefined ? { city } : {}),
            ...(state !== undefined ? { state } : {}),
            ...(address !== undefined ? { address } : {}),
          },
          create: {
            userId,
            companyName: companyName || updated.fullName,
            gstNumber,
            city,
            state,
            address,
          },
        });
      }

      const fresh = await authService.getProfile(userId);
      res.json({ success: true, data: fresh });
    } catch (err) {
      next(err);
    }
  },

  async listUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const role = req.query.role ? String(req.query.role) : undefined;
      const users = await authService.listUsers(role);
      res.json({ success: true, data: users });
    } catch (err) {
      next(err);
    }
  },

  async createOwnerByAdmin(req: Request, res: Response, next: NextFunction) {
    try {
      const { fullName, email, phone, password, companyName, gstNumber, city, state, address } =
        req.body;
      const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
      if (existing) throw new AppError(409, 'Email already exists', 'EMAIL_EXISTS');

      const passwordHash = await bcrypt.hash(password || 'Owner@1234', 10);
      const owner = await prisma.user.create({
        data: {
          fullName,
          email: email.toLowerCase(),
          phone,
          passwordHash,
          role: 'OWNER',
          status: 'ACTIVE',
          ownerProfile: {
            create: {
              companyName,
              gstNumber,
              city,
              state,
              address,
              verificationStatus: 'APPROVED',
              verifiedAt: new Date(),
            },
          },
        },
        include: { ownerProfile: true },
      });

      await recordAuditLog({
        actorId: req.user!.userId,
        action: 'ADMIN_CREATED_OWNER',
        entityType: 'User',
        entityId: owner.id,
      });

      res.status(201).json({ success: true, data: owner });
    } catch (err) {
      next(err);
    }
  },

  async approveOwner(req: Request, res: Response, next: NextFunction) {
    try {
      const { decision, reason } = req.body;
      if (!['APPROVED', 'REJECTED'].includes(decision)) {
        throw new AppError(400, 'decision must be APPROVED or REJECTED', 'BAD_REQUEST');
      }
      const result = await authService.approveOrRejectOwner(
        req.user!.userId,
        String(req.params.id),
        decision,
        reason
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },
};
