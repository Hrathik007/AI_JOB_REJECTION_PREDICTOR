import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import ApplicationOutcome from '../models/ApplicationOutcome';

export const createApplication = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const application = await ApplicationOutcome.create({
      ...req.body,
      userId: req.user!.id,
    });

    res.status(201).json({ success: true, data: application });
  } catch (error) {
    next(error);
  }
};

export const getApplications = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const applications = await ApplicationOutcome.find({ userId: req.user!.id })
      .sort({ createdAt: -1 })
      .populate('resumeId', 'filename originalName')
      .populate('predictionId');

    res.json({ success: true, count: applications.length, data: applications });
  } catch (error) {
    next(error);
  }
};

export const getApplication = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const application = await ApplicationOutcome.findOne({
      _id: req.params.id,
      userId: req.user!.id,
    })
      .populate('resumeId')
      .populate('predictionId');

    if (!application) {
      res.status(404).json({ success: false, error: 'Application not found' });
      return;
    }

    res.json({ success: true, data: application });
  } catch (error) {
    next(error);
  }
};

export const updateApplication = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const application = await ApplicationOutcome.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!application) {
      res.status(404).json({ success: false, error: 'Application not found' });
      return;
    }

    res.json({ success: true, data: application });
  } catch (error) {
    next(error);
  }
};

export const deleteApplication = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const application = await ApplicationOutcome.findOne({
      _id: req.params.id,
      userId: req.user!.id,
    });

    if (!application) {
      res.status(404).json({ success: false, error: 'Application not found' });
      return;
    }

    await application.deleteOne();
    res.json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};
