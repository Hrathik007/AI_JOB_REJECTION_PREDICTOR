/**
 * Prediction Routes
 * Handle prediction and rewrite endpoints
 */

import { Router } from 'express';
import { protect } from '../middleware/auth';
import { validateRequest, predictionSchemas } from '../middleware/validation';
import * as predictionController from '../controllers/predictionController';

const router = Router();

// All routes are protected
router.use(protect);

// @route   POST /api/predict
// @desc    Predict rejection probability
// @access  Private
router.post('/', validateRequest(predictionSchemas.predict), predictionController.predictRejection);

// @route   POST /api/rewrite
// @desc    Rewrite resume bullets
// @access  Private
router.post('/rewrite', validateRequest(predictionSchemas.rewrite), predictionController.rewriteResume);

// @route   GET /api/predict/history
// @desc    Get prediction history
// @access  Private
router.get('/history', predictionController.getPredictionHistory);

// @route   GET /api/predict/:id
// @desc    Get single prediction
// @access  Private
router.get('/:id', predictionController.getPrediction);

export default router;
