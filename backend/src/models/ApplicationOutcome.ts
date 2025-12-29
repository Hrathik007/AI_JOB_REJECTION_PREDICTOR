import mongoose, { Document, Schema } from 'mongoose';

export type ApplicationOutcome = 'applied' | 'rejected' | 'interviewed' | 'offered' | 'hired' | 'withdrawn';

export interface IApplicationOutcome extends Document {
  userId: mongoose.Types.ObjectId;
  predictionId?: mongoose.Types.ObjectId;
  resumeId: mongoose.Types.ObjectId;
  jobTitle: string;
  jobCompany: string;
  jobDescription?: string;
  actualOutcome: ApplicationOutcome;
  outcomeDate?: Date;
  notes?: string;
  feedbackOnPrediction?: string;
  wasAccurate?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const applicationOutcomeSchema = new Schema<IApplicationOutcome>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    predictionId: {
      type: Schema.Types.ObjectId,
      ref: 'Prediction',
    },
    resumeId: {
      type: Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
    },
    jobTitle: {
      type: String,
      required: true,
    },
    jobCompany: {
      type: String,
      required: true,
    },
    jobDescription: {
      type: String,
    },
    actualOutcome: {
      type: String,
      enum: ['applied', 'rejected', 'interviewed', 'offered', 'hired', 'withdrawn'],
      required: true,
    },
    outcomeDate: {
      type: Date,
    },
    notes: {
      type: String,
      maxlength: 1000,
    },
    feedbackOnPrediction: {
      type: String,
      maxlength: 500,
    },
    wasAccurate: {
      type: Boolean,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for tracking and analytics
applicationOutcomeSchema.index({ userId: 1, createdAt: -1 });
applicationOutcomeSchema.index({ actualOutcome: 1 });
applicationOutcomeSchema.index({ predictionId: 1 });

export default mongoose.model<IApplicationOutcome>('ApplicationOutcome', applicationOutcomeSchema);
