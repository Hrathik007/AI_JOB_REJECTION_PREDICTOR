import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import Resume from '../models/Resume';
import resumeParser from '../services/resumeParser';
import fs from 'fs/promises';

export const uploadResume = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, error: 'No file uploaded' });
      return;
    }

    const parsed = await resumeParser.parseFile(req.file.path, req.file.mimetype);

    const resume = await Resume.create({
      userId: req.user!.id,
      filename: req.file.filename,
      originalName: req.file.originalname,
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      text: parsed.text,
      extractedSkills: parsed.extractedSkills,
      experienceYears: parsed.experienceYears,
      education: parsed.education,
      certifications: parsed.certifications,
    });

    res.status(201).json({ success: true, data: resume });
  } catch (error) {
    next(error);
  }
};

export const getResumes = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const resumes = await Resume.find({ userId: req.user!.id }).sort({ createdAt: -1 });
    res.json({ success: true, count: resumes.length, data: resumes });
  } catch (error) {
    next(error);
  }
};

export const getResume = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!resume) {
      res.status(404).json({ success: false, error: 'Resume not found' });
      return;
    }
    res.json({ success: true, data: resume });
  } catch (error) {
    next(error);
  }
};

export const deleteResume = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!resume) {
      res.status(404).json({ success: false, error: 'Resume not found' });
      return;
    }

    await fs.unlink(resume.filePath);
    await resume.deleteOne();

    res.json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};
