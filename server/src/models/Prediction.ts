import mongoose, { Document, Schema } from 'mongoose';

export interface IAttribution {
  feature: string;
  weight: number;
  explanation: string;
}

export type RiskLevel = 'green' | 'yellow' | 'red';

export interface IPrediction extends Document {
  userId: mongoose.Types.ObjectId;
  resumeId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  jobDescription: string;
  jobTitle?: string;
  jobCompany?: string;
  rejectionProbability: number;
  confidence: number;
  riskLevel: RiskLevel;
  attribution: IAttribution[];
  suggestions: string[];
  heuristicScore?: number;
  llmScore?: number;
  mlScore?: number;
  createdAt: Date;
  updatedAt: Date;
}

const attributionSchema = new Schema<IAttribution>(
  {
    feature: {
      type: String,
      required: true,
    },
    weight: {
      type: Number,
      required: true,
    },
    explanation: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const predictionSchema = new Schema<IPrediction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resumeId: {
      type: Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
    },
    jobId: {
      type: Schema.Types.ObjectId,
      ref: 'Job',
    },
    jobDescription: {
      type: String,
      required: true,
    },
    jobTitle: {
      type: String,
    },
    jobCompany: {
      type: String,
    },
    rejectionProbability: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    riskLevel: {
      type: String,
      enum: ['green', 'yellow', 'red'],
      required: true,
    },
    attribution: {
      type: [attributionSchema],
      default: [],
    },
    suggestions: {
      type: [String],
      default: [],
    },
    heuristicScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    llmScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    mlScore: {
      type: Number,
      min: 0,
      max: 100,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for analytics and queries
predictionSchema.index({ userId: 1, createdAt: -1 });
predictionSchema.index({ resumeId: 1 });
predictionSchema.index({ riskLevel: 1 });
predictionSchema.index({ rejectionProbability: 1 });

export default mongoose.model<IPrediction>('Prediction', predictionSchema);
