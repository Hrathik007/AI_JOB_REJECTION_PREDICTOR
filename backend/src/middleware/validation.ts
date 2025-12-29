/**
 * Validation Middleware
 * 
 * Request validation using Joi schemas.
 */

import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

export const validateRequest = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errorMessage = error.details.map(detail => detail.message).join(', ');
      res.status(400).json({
        success: false,
        error: errorMessage,
      });
      return;
    }

    next();
  };
};

// Common validation schemas
export const authSchemas = {
  register: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    consentForTraining: Joi.boolean().default(false),
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),
};

export const predictionSchemas = {
  predict: Joi.object({
    resumeId: Joi.string().required(),
    jobDescription: Joi.string().min(50).required(),
    jobTitle: Joi.string().optional(),
    jobCompany: Joi.string().optional(),
  }),

  rewrite: Joi.object({
    resumeId: Joi.string().required(),
    jobDescription: Joi.string().min(50).required(),
  }),
};

export const applicationSchemas = {
  create: Joi.object({
    predictionId: Joi.string().optional(),
    resumeId: Joi.string().required(),
    jobTitle: Joi.string().required(),
    jobCompany: Joi.string().required(),
    jobDescription: Joi.string().optional(),
    actualOutcome: Joi.string()
      .valid('applied', 'rejected', 'interviewed', 'offered', 'hired', 'withdrawn')
      .required(),
    outcomeDate: Joi.date().optional(),
    notes: Joi.string().max(1000).optional(),
  }),

  update: Joi.object({
    actualOutcome: Joi.string()
      .valid('applied', 'rejected', 'interviewed', 'offered', 'hired', 'withdrawn')
      .optional(),
    outcomeDate: Joi.date().optional(),
    notes: Joi.string().max(1000).optional(),
    feedbackOnPrediction: Joi.string().max(500).optional(),
    wasAccurate: Joi.boolean().optional(),
  }),
};
