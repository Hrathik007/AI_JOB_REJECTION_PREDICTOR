import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import User from '../models/User';
import Resume from '../models/Resume';
import Prediction from '../models/Prediction';
import ApplicationOutcome from '../models/ApplicationOutcome';
import fs from 'fs/promises';

export const updateConsent = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { consentForTraining } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user!.id,
      { consentForTraining },
      { new: true }
    );

    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

export const deleteUserData = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Delete all resumes (and their files)
    const resumes = await Resume.find({ userId: req.user!.id });
    for (const resume of resumes) {
      try {
        await fs.unlink(resume.filePath);
      } catch (err) {
        console.error(`Failed to delete file: ${resume.filePath}`);
      }
    }
    await Resume.deleteMany({ userId: req.user!.id });

    // Delete predictions
    await Prediction.deleteMany({ userId: req.user!.id });

    // Delete applications
    await ApplicationOutcome.deleteMany({ userId: req.user!.id });

    // Delete user
    await User.findByIdAndDelete(req.user!.id);

    res.json({
      success: true,
      message: 'All user data has been permanently deleted',
    });
  } catch (error) {
    next(error);
  }
};

export const getUserStats = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [resumeCount, predictionCount, applicationCount, applications] = await Promise.all([
      Resume.countDocuments({ userId: req.user!.id }),
      Prediction.countDocuments({ userId: req.user!.id }),
      ApplicationOutcome.countDocuments({ userId: req.user!.id }),
      ApplicationOutcome.find({ userId: req.user!.id }),
    ]);

    const outcomes = applications.reduce((acc: any, app) => {
      acc[app.actualOutcome] = (acc[app.actualOutcome] || 0) + 1;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        resumeCount,
        predictionCount,
        applicationCount,
        outcomes,
      },
    });
  } catch (error) {
    next(error);
  }
};
