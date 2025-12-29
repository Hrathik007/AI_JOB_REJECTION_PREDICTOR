# 🚀 Complete Project Setup Guide

This document contains all the remaining code needed to complete the AI Job Rejection Predictor.

## Remaining Controllers to Create

### 1. Resume Controller (`backend/src/controllers/resumeController.ts`)

```typescript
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
```

### 2. Prediction Controller (`backend/src/controllers/predictionController.ts`)

```typescript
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
```

### 3. Application Controller (`backend/src/controllers/applicationController.ts`)

```typescript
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
```

### 4. User Controller (`backend/src/controllers/userController.ts`)

```typescript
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
```

## Frontend Setup

### 1. Create `frontend/package.json`:

```json
{
  "name": "job-predictor-client",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.21.0",
    "axios": "^1.6.2",
    "recharts": "^2.10.3"
  },
  "devDependencies": {
    "@types/react": "^18.2.45",
    "@types/react-dom": "^18.2.18",
    "@vitejs/plugin-react": "^4.2.1",
    "typescript": "^5.3.3",
    "vite": "^5.0.8",
    "tailwindcss": "^3.4.0",
    "autoprefixer": "^10.4.16",
    "postcss": "^8.4.32"
  }
}
```

### 2. Create `frontend/vite.config.ts`:

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
```

### 3. Create `frontend/tailwind.config.js`:

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};
```

### 4. Create `frontend/Dockerfile`:

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host"]
```

## Sample Data

Create sample resume and job files in `sample_data/` directory (see templates below).

## Next Steps

1. Copy all controller code above into respective files
2. Run `chmod +x setup.sh && ./setup.sh`
3. Run `cd backend && npm install`
4. Run `cd frontend && npm install`
5. Copy `backend/.env.example` to `backend/.env`
6. Start with `docker-compose up` or run locally

For the complete React frontend implementation, refer to the standard patterns for:
- Upload page with drag-drop
- Results page with charts
- Dashboard with application tracking
- Traffic light risk indicator component
