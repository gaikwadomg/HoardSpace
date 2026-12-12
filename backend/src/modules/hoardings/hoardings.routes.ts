import { Router } from 'express';
import { hoardingCreateSchema, hoardingUpdateSchema } from '@hoardspace/shared';
import { hoardingsController } from './hoardings.controller';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { uploadHoardingImages } from '../../middleware/upload';

const router = Router();

router.get('/', optionalAuth, hoardingsController.listPublic);
router.get('/saved', requireAuth, hoardingsController.listSaved);
router.get('/manage', requireAuth, requireRole('ADMIN', 'OWNER'), hoardingsController.listManage);
router.get('/:id', optionalAuth, hoardingsController.getById);

router.post(
  '/',
  requireAuth,
  requireRole('ADMIN', 'OWNER'),
  validateBody(hoardingCreateSchema),
  hoardingsController.create
);
router.patch(
  '/:id',
  requireAuth,
  requireRole('ADMIN', 'OWNER'),
  validateBody(hoardingUpdateSchema),
  hoardingsController.update
);
router.delete('/:id', requireAuth, requireRole('ADMIN', 'OWNER'), hoardingsController.remove);

router.patch(
  '/:id/approval',
  requireAuth,
  requireRole('ADMIN'),
  hoardingsController.approveOrReject
);
router.patch(
  '/:id/availability',
  requireAuth,
  requireRole('ADMIN', 'OWNER'),
  hoardingsController.updateAvailability
);
router.post('/bulk', requireAuth, requireRole('ADMIN'), hoardingsController.bulkAction);
router.post(
  '/:id/images',
  requireAuth,
  requireRole('ADMIN', 'OWNER'),
  uploadHoardingImages.array('images', 10),
  hoardingsController.uploadImages
);
router.post('/:id/save', requireAuth, hoardingsController.toggleSave);

export default router;
