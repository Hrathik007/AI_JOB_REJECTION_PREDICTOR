/**
 * Resume Routes
 * Handle resume upload, parsing, and retrieval
 */

import { Router } from 'express';
import { protect } from '../middleware/auth';
import { upload } from '../middleware/upload';
import * as resumeController from '../controllers/resumeController';

const router = Router();

// All routes are protected (require authentication)
router.use(protect);

// @route   POST /api/resumes
// @desc    Upload and parse resume
// @access  Private
router.post('/', upload.single('resume'), resumeController.uploadResume);

// @route   GET /api/resumes
// @desc    Get all resumes for current user
// @access  Private
router.get('/', resumeController.getResumes);

// @route   GET /api/resumes/:id
// @desc    Get single resume
// @access  Private
router.get('/:id', resumeController.getResume);

// @route   DELETE /api/resumes/:id
// @desc    Delete resume
// @access  Private
router.delete('/:id', resumeController.deleteResume);

export default router;
