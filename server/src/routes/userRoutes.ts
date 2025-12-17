/**
 * User Routes  
 * Handle user data and consent management
 */

import { Router } from 'express';
import { protect } from '../middleware/auth';
import * as userController from '../controllers/userController';

const router = Router();

// All routes are protected
router.use(protect);

// @route   PATCH /api/user/consent
// @desc    Update training consent
// @access  Private
router.patch('/consent', userController.updateConsent);

// @route   DELETE /api/user/data
// @desc    Delete all user data (GDPR compliance)
// @access  Private
router.delete('/data', userController.deleteUserData);

// @route   GET /api/user/stats
// @desc    Get user statistics
// @access  Private
router.get('/stats', userController.getUserStats);

export default router;
