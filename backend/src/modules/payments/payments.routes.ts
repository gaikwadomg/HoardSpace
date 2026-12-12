import { NextFunction, Request, Response, Router } from 'express';
import { paymentCreateSchema } from '@hoardspace/shared';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middleware/errorHandler';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { uploadPrivateDocument } from '../../middleware/upload';
import { recordAuditLog } from '../../utils/audit';
import { razorpayProvider } from '../../integrations/payments/razorpayProvider';

const router = Router();

router.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { role, userId } = req.user!;
    const payments = await prisma.payment.findMany({
      where: {
        ...(role === 'OWNER' ? { contract: { ownerId: userId } } : {}),
        ...(role === 'ADVERTISER' ? { contract: { advertiserId: userId } } : {}),
      },
      include: {
        contract: {
          select: {
            id: true,
            contractNumber: true,
            clientCompanyName: true,
            totalContractValue: true,
            hoarding: { select: { hoardingCode: true, title: true } },
            owner: { select: { fullName: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: payments.map((p) => ({
        ...p,
        amountDue: Number(p.amountDue),
        amountReceived: Number(p.amountReceived),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  uploadPrivateDocument.single('receipt'),
  validateBody(paymentCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const contract = await prisma.contract.findUnique({ where: { id: req.body.contractId } });
      if (!contract) throw new AppError(404, 'Contract not found', 'NOT_FOUND');

      const payment = await prisma.payment.create({
        data: {
          contractId: contract.id,
          amountDue: req.body.amountDue,
          amountReceived: req.body.amountReceived,
          paymentDate: req.body.paymentDate ? new Date(req.body.paymentDate) : new Date(),
          paymentMethod: req.body.paymentMethod,
          transactionReference: req.body.transactionReference,
          receiptUrl: req.file ? `/private-docs/${req.file.filename}` : null,
          paymentStatus: req.body.paymentStatus,
          notes: req.body.notes,
        },
      });

      // Recompute overall contract payment status
      const allPayments = await prisma.payment.findMany({ where: { contractId: contract.id } });
      const totalReceived = allPayments.reduce((sum, p) => sum + Number(p.amountReceived), 0);
      const contractTotal = Number(contract.totalContractValue);

      let nextStatus: 'PENDING' | 'PARTIALLY_PAID' | 'PAID' = 'PENDING';
      if (totalReceived >= contractTotal) nextStatus = 'PAID';
      else if (totalReceived > 0) nextStatus = 'PARTIALLY_PAID';

      await prisma.contract.update({
        where: { id: contract.id },
        data: { paymentStatus: nextStatus },
      });

      await recordAuditLog({
        actorId: req.user!.userId,
        action: 'PAYMENT_RECORDED',
        entityType: 'Payment',
        entityId: payment.id,
        metadata: { contractId: contract.id, amountReceived: req.body.amountReceived },
      });

      res.status(201).json({ success: true, data: payment });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/razorpay/order',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { amountInRupees, contractId } = req.body;
      const order = await razorpayProvider.createOrder({
        amountInRupees: Number(amountInRupees),
        receipt: `rcpt_${contractId}`,
      });
      res.json({ success: true, data: order });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
