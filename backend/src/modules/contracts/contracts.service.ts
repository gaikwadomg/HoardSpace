import { Prisma } from '@prisma/client';
import { calculateContractExpiry, hasDateConflict } from '@hoardspace/shared';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/errorHandler';
import { generateBusinessCode, recordAuditLog } from '../../utils/audit';

export class ContractsService {
  async list(
    user: { userId: string; role: string },
    filters: {
      expiryBucket?: string;
      status?: string;
      client?: string;
      ownerId?: string;
      hoardingId?: string;
    }
  ) {
    const where: Prisma.ContractWhereInput = {
      deletedAt: null,
      ...(user.role === 'OWNER' ? { ownerId: user.userId } : {}),
      ...(user.role === 'ADVERTISER' ? { advertiserId: user.userId } : {}),
      ...(user.role === 'ADMIN' && filters.ownerId ? { ownerId: filters.ownerId } : {}),
      ...(filters.hoardingId ? { hoardingId: filters.hoardingId } : {}),
      ...(filters.status ? { contractStatus: filters.status as never } : {}),
      ...(filters.client
        ? {
            OR: [
              { clientCompanyName: { contains: filters.client, mode: 'insensitive' } },
              { contactPerson: { contains: filters.client, mode: 'insensitive' } },
              { contractNumber: { contains: filters.client, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const contracts = await prisma.contract.findMany({
      where,
      include: {
        hoarding: {
          select: {
            id: true,
            hoardingCode: true,
            title: true,
            city: true,
            locality: true,
          },
        },
        owner: { select: { id: true, fullName: true, email: true } },
        advertiser: { select: { id: true, fullName: true, email: true } },
        documents: true,
        renewalsAsOld: { orderBy: { updatedAt: 'desc' }, take: 1 },
      },
      orderBy: { endDate: 'asc' },
    });

    const enriched = contracts.map((c) => {
      const expiry = calculateContractExpiry(c.endDate, {
        contractStatus: c.contractStatus,
      });
      return {
        ...c,
        monthlyRentalAmount: Number(c.monthlyRentalAmount),
        totalContractValue: Number(c.totalContractValue),
        securityDeposit: Number(c.securityDeposit),
        expiry,
      };
    });

    if (filters.expiryBucket && filters.expiryBucket !== 'ALL') {
      return enriched.filter((c) => c.expiry.bucket === filters.expiryBucket);
    }

    return enriched;
  }

  async getById(user: { userId: string; role: string }, id: string) {
    const contract = await prisma.contract.findFirst({
      where: { id, deletedAt: null },
      include: {
        hoarding: true,
        owner: { select: { id: true, fullName: true, email: true, phone: true } },
        advertiser: { select: { id: true, fullName: true, email: true, phone: true } },
        previousContract: {
          select: { id: true, contractNumber: true, startDate: true, endDate: true, contractStatus: true },
        },
        renewedContracts: {
          select: { id: true, contractNumber: true, startDate: true, endDate: true, contractStatus: true },
        },
        documents: true,
        renewalsAsOld: { orderBy: { initiatedAt: 'desc' } },
        payments: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!contract) throw new AppError(404, 'Contract not found', 'NOT_FOUND');

    if (user.role === 'OWNER' && contract.ownerId !== user.userId) {
      throw new AppError(403, 'Access denied to this contract', 'OWNER_ISOLATION_VIOLATION');
    }
    if (user.role === 'ADVERTISER' && contract.advertiserId !== user.userId) {
      throw new AppError(403, 'Access denied to this contract', 'FORBIDDEN');
    }

    return {
      ...contract,
      monthlyRentalAmount: Number(contract.monthlyRentalAmount),
      totalContractValue: Number(contract.totalContractValue),
      securityDeposit: Number(contract.securityDeposit),
      expiry: calculateContractExpiry(contract.endDate, { contractStatus: contract.contractStatus }),
    };
  }

  async create(
    adminId: string,
    data: {
      hoardingId: string;
      advertiserId: string;
      clientCompanyName: string;
      contactPerson: string;
      email: string;
      phone: string;
      startDate: string;
      endDate: string;
      signedDate?: string;
      monthlyRentalAmount: number;
      totalContractValue: number;
      securityDeposit: number;
      notes?: string;
    }
  ) {
    return prisma.$transaction(async (tx) => {
      const hoarding = await tx.hoarding.findUnique({ where: { id: data.hoardingId } });
      if (!hoarding) throw new AppError(404, 'Hoarding not found', 'NOT_FOUND');

      const activeContracts = await tx.contract.findMany({
        where: {
          hoardingId: data.hoardingId,
          deletedAt: null,
          contractStatus: { in: ['ACTIVE', 'RENEWAL_IN_PROGRESS'] },
        },
        select: { startDate: true, endDate: true },
      });

      if (hasDateConflict({ startDate: data.startDate, endDate: data.endDate }, activeContracts)) {
        throw new AppError(
          409,
          'Contract dates overlap with an existing active contract on this hoarding',
          'CONTRACT_DATE_CONFLICT'
        );
      }

      const contractNumber = generateBusinessCode('CNT');
      const created = await tx.contract.create({
        data: {
          contractNumber,
          hoardingId: data.hoardingId,
          ownerId: hoarding.ownerId,
          advertiserId: data.advertiserId,
          clientCompanyName: data.clientCompanyName,
          contactPerson: data.contactPerson,
          email: data.email,
          phone: data.phone,
          startDate: new Date(data.startDate),
          endDate: new Date(data.endDate),
          signedDate: data.signedDate ? new Date(data.signedDate) : new Date(),
          monthlyRentalAmount: data.monthlyRentalAmount,
          totalContractValue: data.totalContractValue,
          securityDeposit: data.securityDeposit,
          notes: data.notes,
          contractStatus: 'ACTIVE',
          paymentStatus: 'PENDING',
        },
      });

      const today = new Date();
      if (new Date(data.startDate) <= today && new Date(data.endDate) >= today) {
        await tx.hoarding.update({
          where: { id: hoarding.id },
          data: { availabilityStatus: 'OCCUPIED' },
        });
      }

      await recordAuditLog({
        actorId: adminId,
        action: 'CONTRACT_CREATED',
        entityType: 'Contract',
        entityId: created.id,
        metadata: { contractNumber, hoardingId: hoarding.id },
      });

      return created;
    });
  }

  /**
   * Handles renewal workflow without overwriting historical contracts.
   * When renewalStatus === 'RENEWED', creates a brand new linked Contract and marks old contract RENEWED.
   */
  async processRenewal(
    adminId: string,
    contractId: string,
    input: {
      renewalStatus:
        | 'NOT_STARTED'
        | 'CLIENT_CONTACTED'
        | 'NEGOTIATION'
        | 'RENEWAL_CONFIRMED'
        | 'RENEWAL_REJECTED'
        | 'RENEWED';
      newStartDate?: string;
      newEndDate?: string;
      newMonthlyRentalAmount?: number;
      newTotalContractValue?: number;
      securityDeposit?: number;
      notes?: string;
    }
  ) {
    return prisma.$transaction(async (tx) => {
      const oldContract = await tx.contract.findFirst({
        where: { id: contractId, deletedAt: null },
      });
      if (!oldContract) throw new AppError(404, 'Contract not found', 'NOT_FOUND');

      if (input.renewalStatus !== 'RENEWED') {
        const nextContractStatus =
          input.renewalStatus === 'RENEWAL_REJECTED' ? oldContract.contractStatus : 'RENEWAL_IN_PROGRESS';

        await tx.contract.update({
          where: { id: oldContract.id },
          data: { contractStatus: nextContractStatus },
        });

        const renewalRecord = await tx.contractRenewal.create({
          data: {
            oldContractId: oldContract.id,
            renewalStatus: input.renewalStatus,
            notes: input.notes,
          },
        });

        await recordAuditLog({
          actorId: adminId,
          action: 'CONTRACT_RENEWAL_UPDATED',
          entityType: 'Contract',
          entityId: oldContract.id,
          metadata: { renewalStatus: input.renewalStatus },
        });

        return { renewalRecord, newContract: null };
      }

      // Complete renewal: preserve old contract intact, create new linked contract
      const newStartDate = input.newStartDate!;
      const newEndDate = input.newEndDate!;
      const monthly = input.newMonthlyRentalAmount ?? Number(oldContract.monthlyRentalAmount);
      const total = input.newTotalContractValue ?? monthly * 12;

      const newContractNumber = generateBusinessCode('CNT');
      const newContract = await tx.contract.create({
        data: {
          contractNumber: newContractNumber,
          hoardingId: oldContract.hoardingId,
          ownerId: oldContract.ownerId,
          advertiserId: oldContract.advertiserId,
          previousContractId: oldContract.id,
          clientCompanyName: oldContract.clientCompanyName,
          contactPerson: oldContract.contactPerson,
          email: oldContract.email,
          phone: oldContract.phone,
          startDate: new Date(newStartDate),
          endDate: new Date(newEndDate),
          signedDate: new Date(),
          monthlyRentalAmount: monthly,
          totalContractValue: total,
          securityDeposit: input.securityDeposit ?? Number(oldContract.securityDeposit),
          contractStatus: 'ACTIVE',
          paymentStatus: 'PENDING',
          notes: input.notes || `Renewed from ${oldContract.contractNumber}`,
        },
      });

      await tx.contract.update({
        where: { id: oldContract.id },
        data: { contractStatus: 'RENEWED' },
      });

      const renewalRecord = await tx.contractRenewal.create({
        data: {
          oldContractId: oldContract.id,
          newContractId: newContract.id,
          renewalStatus: 'RENEWED',
          notes: input.notes,
          completedAt: new Date(),
        },
      });

      await tx.hoarding.update({
        where: { id: oldContract.hoardingId },
        data: { availabilityStatus: 'OCCUPIED' },
      });

      await recordAuditLog({
        actorId: adminId,
        action: 'CONTRACT_RENEWED',
        entityType: 'Contract',
        entityId: newContract.id,
        metadata: { previousContractId: oldContract.id, newContractNumber },
      });

      return { renewalRecord, newContract };
    });
  }

  async getCalendarEvents(user: { userId: string; role: string }) {
    const contracts = await this.list(user, {});
    return contracts.flatMap((c) => [
      {
        id: `${c.id}-start`,
        contractId: c.id,
        contractNumber: c.contractNumber,
        title: `Start: ${c.hoarding.hoardingCode} (${c.clientCompanyName})`,
        date: c.startDate.toISOString().slice(0, 10),
        type: 'START',
        bucket: c.expiry.bucket,
      },
      {
        id: `${c.id}-end`,
        contractId: c.id,
        contractNumber: c.contractNumber,
        title: `Expiry: ${c.hoarding.hoardingCode} (${c.clientCompanyName})`,
        date: c.endDate.toISOString().slice(0, 10),
        type: 'EXPIRY',
        bucket: c.expiry.bucket,
      },
    ]);
  }
}

export const contractsService = new ContractsService();
