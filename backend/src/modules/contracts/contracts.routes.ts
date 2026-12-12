import { Router } from 'express';
import { contractCreateSchema, contractRenewSchema } from '@hoardspace/shared';
import { contractsController } from './contracts.controller';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { uploadPrivateDocument } from '../../middleware/upload';

const router = Router();

router.get('/', requireAuth, contractsController.list);
router.get('/calendar', requireAuth, requireRole('ADMIN', 'OWNER'), contractsController.calendar);
router.get('/:id', requireAuth, contractsController.getById);
router.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(contractCreateSchema),
  contractsController.create
);
router.post(
  '/:id/renew',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(contractRenewSchema),
  contractsController.renew
);
router.post('/:id/terminate', requireAuth, requireRole('ADMIN'), contractsController.terminate);
router.post(
  '/:id/documents',
  requireAuth,
  requireRole('ADMIN', 'OWNER'),
  uploadPrivateDocument.single('document'),
  contractsController.uploadDocument
);
router.get('/:id/documents/:docId/download', requireAuth, contractsController.downloadDocument);

export default router;
