import mongoose, { Document, Schema } from 'mongoose';

export interface IJob extends Document {
  title: string;
  company: string;
  description: string;
  normalizedSkills: string[];
  requiredYearsExperience?: number;
  keywords: string[];
  createdAt: Date;
  updatedAt: Date;
}

const jobSchema = new Schema<IJob>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    normalizedSkills: {
      type: [String],
      default: [],
    },
    requiredYearsExperience: {
      type: Number,
    },
    keywords: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Text index for search
jobSchema.index({ description: 'text', title: 'text' });
jobSchema.index({ normalizedSkills: 1 });

export default mongoose.model<IJob>('Job', jobSchema);
