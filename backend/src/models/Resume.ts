import mongoose, { Document, Schema } from 'mongoose';

export interface IResume extends Document {
  userId: mongoose.Types.ObjectId;
  filename: string;
  originalName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  text: string;
  extractedSkills: string[];
  experienceYears: number;
  education?: string;
  certifications?: string[];
  parsedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const resumeSchema = new Schema<IResume>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    filename: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    extractedSkills: {
      type: [String],
      default: [],
    },
    experienceYears: {
      type: Number,
      default: 0,
    },
    education: {
      type: String,
    },
    certifications: {
      type: [String],
      default: [],
    },
    parsedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
resumeSchema.index({ userId: 1, createdAt: -1 });
resumeSchema.index({ extractedSkills: 1 });

export default mongoose.model<IResume>('Resume', resumeSchema);
