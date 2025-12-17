/**
 * Auth Routes
 */

import { Router } from 'express';
import { register, login, getMe } from '../controllers/authController';
import { protect } from '../middleware/auth';
import { validateRequest, authSchemas } from '../middleware/validation';

const router = Router();

router.post('/register', validateRequest(authSchemas.register), register);
router.post('/login', validateRequest(authSchemas.login), login);
router.get('/me', protect, getMe);

export default router;
