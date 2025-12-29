import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import Prediction from '../models/Prediction';
import Resume from '../models/Resume';
import predictor from '../services/predictor';
import rewriteService from '../services/rewriteService';
import explainabilityService from '../services/explainability';

export const predictRejection = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { resumeId, jobDescription, jobTitle, jobCompany } = req.body;

    const resume = await Resume.findOne({ _id: resumeId, userId: req.user!.id });
    if (!resume) {
      res.status(404).json({ success: false, error: 'Resume not found' });
      return;
    }

    const result = await predictor.predict(resume, jobDescription, req.user!.consentForTraining);

    const prediction = await Prediction.create({
      userId: req.user!.id,
      resumeId: resume._id,
      jobDescription,
      jobTitle,
      jobCompany,
      ...result,
    });

    const explainability = explainabilityService.generateSummary(
      result.attribution,
      result.rejectionProbability,
      result.riskLevel
    );

    res.json({
      success: true,
      data: {
        prediction,
        explainability,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const rewriteResume = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { resumeId, jobDescription } = req.body;

    const resume = await Resume.findOne({ _id: resumeId, userId: req.user!.id });
    if (!resume) {
      res.status(404).json({ success: false, error: 'Resume not found' });
      return;
    }

    const rewrites = await rewriteService.rewriteForJob(
      resume.text,
      jobDescription,
      req.user!.consentForTraining
    );

    res.json({ success: true, data: rewrites });
  } catch (error) {
    next(error);
  }
};

export const getPredictionHistory = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const predictions = await Prediction.find({ userId: req.user!.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('resumeId', 'filename originalName');

    res.json({ success: true, count: predictions.length, data: predictions });
  } catch (error) {
    next(error);
  }
};

export const getPrediction = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const prediction = await Prediction.findOne({ _id: req.params.id, userId: req.user!.id })
      .populate('resumeId', 'filename originalName extractedSkills');

    if (!prediction) {
      res.status(404).json({ success: false, error: 'Prediction not found' });
      return;
    }

    res.json({ success: true, data: prediction });
  } catch (error) {
    next(error);
  }
};
