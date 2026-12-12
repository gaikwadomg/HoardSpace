import { Router } from 'express';
import { loginSchema, registerSchema } from '@hoardspace/shared';
import { authController } from './auth.controller';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { authRateLimiter } from '../../middleware/rateLimiter';
import { uploadPrivateDocument } from '../../middleware/upload';

const router = Router();

router.post('/register', authRateLimiter, validateBody(registerSchema), authController.register);
router.post('/login', authRateLimiter, validateBody(loginSchema), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.me);
router.patch(
  '/profile',
  requireAuth,
  uploadPrivateDocument.single('kycDocument'),
  authController.updateProfile
);

// Admin user & owner management
router.get('/users', requireAuth, requireRole('ADMIN'), authController.listUsers);
router.post('/owners', requireAuth, requireRole('ADMIN'), authController.createOwnerByAdmin);
router.patch('/users/:id/approval', requireAuth, requireRole('ADMIN'), authController.approveOwner);

export default router;
