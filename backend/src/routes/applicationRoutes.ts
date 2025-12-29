/**
 * Application Routes
 * Handle application outcome tracking
 */

import { Router } from 'express';
import { protect } from '../middleware/auth';
import { validateRequest, applicationSchemas } from '../middleware/validation';
import * as applicationController from '../controllers/applicationController';

const router = Router();

// All routes are protected
router.use(protect);

// @route   POST /api/applications
// @desc    Create application outcome
// @access  Private
router.post('/', validateRequest(applicationSchemas.create), applicationController.createApplication);

// @route   GET /api/applications
// @desc    Get all applications
// @access  Private
router.get('/', applicationController.getApplications);

// @route   GET /api/applications/:id
// @desc    Get single application
// @access  Private
router.get('/:id', applicationController.getApplication);

// @route   PATCH /api/applications/:id
// @desc    Update application
// @access  Private
router.patch('/:id', validateRequest(applicationSchemas.update), applicationController.updateApplication);

// @route   DELETE /api/applications/:id
// @desc    Delete application
// @access  Private
router.delete('/:id', applicationController.deleteApplication);

export default router;
