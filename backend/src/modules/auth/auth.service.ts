import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { signAccessToken, signRefreshToken, AuthPayload } from '../../middleware/auth';
import { recordAuditLog } from '../../utils/audit';

export class AuthService {
  async register(input: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    role: 'OWNER' | 'ADVERTISER';
    companyName: string;
    gstNumber?: string;
    city?: string;
    state?: string;
    address?: string;
  }) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new AppError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    const user = await prisma.user.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: input.role,
        status: 'ACTIVE',
        ...(input.role === 'OWNER'
          ? {
              ownerProfile: {
                create: {
                  companyName: input.companyName,
                  gstNumber: input.gstNumber || null,
                  city: input.city || null,
                  state: input.state || null,
                  address: input.address || null,
                  verificationStatus: 'PENDING',
                },
              },
            }
          : {
              advertiserProfile: {
                create: {
                  companyName: input.companyName,
                  gstNumber: input.gstNumber || null,
                  city: input.city || null,
                  state: input.state || null,
                  address: input.address || null,
                },
              },
            }),
      },
      include: {
        ownerProfile: true,
        advertiserProfile: true,
      },
    });

    const payload: AuthPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    };

    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    await recordAuditLog({
      actorId: user.id,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      metadata: { role: user.role },
    });

    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        ownerProfile: user.ownerProfile,
        advertiserProfile: user.advertiserProfile,
      },
      accessToken,
      refreshToken,
    };
  }

  async login(email: string, password: string) {
    const user = await prisma.user.findFirst({
      where: { email, deletedAt: null },
      include: { ownerProfile: true, advertiserProfile: true },
    });

    if (!user) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    if (user.status === 'SUSPENDED') {
      throw new AppError(403, 'Account has been suspended. Contact support.', 'ACCOUNT_SUSPENDED');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const payload: AuthPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    };

    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        ownerProfile: user.ownerProfile,
        advertiserProfile: user.advertiserProfile,
      },
      accessToken,
      refreshToken,
    };
  }

  async refresh(token: string) {
    try {
      const decoded = jwt.verify(token, env.jwtRefreshSecret) as AuthPayload;
      const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
      if (!user || user.refreshToken !== token) {
        throw new AppError(401, 'Invalid refresh token', 'REFRESH_INVALID');
      }

      const payload: AuthPayload = {
        userId: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
      };
      const accessToken = signAccessToken(payload);
      const refreshToken = signRefreshToken(payload);
      await prisma.user.update({ where: { id: user.id }, data: { refreshToken } });
      return { accessToken, refreshToken };
    } catch {
      throw new AppError(401, 'Invalid or expired refresh token', 'REFRESH_INVALID');
    }
  }

  async logout(userId: string) {
    await prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });
  }

  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        ownerProfile: true,
        advertiserProfile: true,
      },
    });
    if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');
    return user;
  }

  async listUsers(role?: string) {
    return prisma.user.findMany({
      where: {
        deletedAt: null,
        ...(role ? { role: role as 'ADMIN' | 'OWNER' | 'ADVERTISER' } : {}),
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        ownerProfile: true,
        advertiserProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async approveOrRejectOwner(
    adminId: string,
    userId: string,
    decision: 'APPROVED' | 'REJECTED',
    reason?: string
  ) {
    const profile = await prisma.ownerProfile.findUnique({ where: { userId } });
    if (!profile) {
      throw new AppError(404, 'Owner profile not found', 'OWNER_PROFILE_NOT_FOUND');
    }

    const updated = await prisma.ownerProfile.update({
      where: { userId },
      data: {
        verificationStatus: decision,
        rejectionReason: decision === 'REJECTED' ? reason || 'Verification failed' : null,
        verifiedAt: decision === 'APPROVED' ? new Date() : null,
      },
    });

    await recordAuditLog({
      actorId: adminId,
      action: `OWNER_${decision}`,
      entityType: 'OwnerProfile',
      entityId: updated.id,
      metadata: { userId, reason },
    });

    return updated;
  }
}

export const authService = new AuthService();
