/**
 * Predictor Service
 * 
 * Ensemble predictor combining:
 * 1. Heuristic scoring (skill overlap, keyword matching, experience)
 * 2. LLM-based judgment (explainable JSON)
 * 3. Optional ML classifier (trained on labeled outcomes)
 * 
 * Returns calibrated probability of rejection with attribution.
 */

import aiClient, { AttributionItem, ExplainabilityResponse } from './aiClient';
import { IResume } from '../models/Resume';

export interface PredictionResult {
  rejectionProbability: number;
  confidence: number;
  riskLevel: 'green' | 'yellow' | 'red';
  attribution: AttributionItem[];
  suggestions: string[];
  heuristicScore: number;
  llmScore?: number;
  mlScore?: number;
}

export interface JobAnalysis {
  requiredSkills: string[];
  keywords: string[];
  estimatedYearsRequired: number;
}

class Predictor {
  /**
   * Main prediction method - orchestrates ensemble scoring
   */
  async predict(
    resume: IResume,
    jobDescription: string,
    userConsent: boolean = false
  ): Promise<PredictionResult> {
    // Step 1: Analyze job description
    const jobAnalysis = this.analyzeJob(jobDescription);

    // Step 2: Calculate heuristic score
    const heuristicResult = this.calculateHeuristicScore(
      resume.extractedSkills,
      resume.experienceYears,
      jobAnalysis
    );

    // Step 3: Get LLM judgment (if available)
    let llmResult: ExplainabilityResponse | null = null;
    try {
      llmResult = await aiClient.getExplainability(
        resume.text,
        jobDescription,
        userConsent
      );
    } catch (error) {
      console.error('LLM prediction failed:', error);
    }

    // Step 4: Combine scores (ensemble)
    const finalResult = this.ensembleScores(heuristicResult, llmResult);

    return finalResult;
  }

  /**
   * Analyze job description to extract requirements
   */
  private analyzeJob(jobDescription: string): JobAnalysis {
    const skills = this.extractJobSkills(jobDescription);
    const keywords = this.extractKeywords(jobDescription);
    const yearsRequired = this.extractRequiredYears(jobDescription);

    return {
      requiredSkills: skills,
      keywords,
      estimatedYearsRequired: yearsRequired,
    };
  }

  /**
   * Extract required skills from job description
   */
  private extractJobSkills(text: string): string[] {
    const skills = new Set<string>();
    const lowerText = text.toLowerCase();

    // Common tech skills (matches resume parser)
    const techSkills = [
      'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'ruby', 'go', 'rust',
      'php', 'swift', 'kotlin', 'scala', 'r', 'sql',
      'react', 'angular', 'vue', 'next.js', 'node.js', 'express', 'django', 'flask',
      'spring', '.net', 'rails', 'tensorflow', 'pytorch', 'keras',
      'mongodb', 'postgresql', 'mysql', 'redis', 'elasticsearch',
      'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'terraform',
      'git', 'graphql', 'rest', 'api', 'microservices', 'agile', 'scrum',
      'machine learning', 'deep learning', 'data science',
    ];

    for (const skill of techSkills) {
      // Escape special regex characters
      const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escapedSkill}\\b`, 'i');
      if (regex.test(lowerText)) {
        skills.add(skill);
      }
    }

    // Look for "required" or "must have" sections
    const requiredMatch = text.match(/(?:required|must have|qualifications)[\s:]+([^\n]+(?:\n[^\n]+){0,10})/i);
    if (requiredMatch) {
      const section = requiredMatch[1].toLowerCase();
      for (const skill of techSkills) {
        if (section.includes(skill)) {
          skills.add(skill);
        }
      }
    }

    return Array.from(skills);
  }

  /**
   * Extract important keywords from job description
   */
  private extractKeywords(text: string): string[] {
    // Simple keyword extraction - in production, use TF-IDF or similar
    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3);

    // Count frequency
    const frequency: Record<string, number> = {};
    words.forEach(word => {
      frequency[word] = (frequency[word] || 0) + 1;
    });

    // Sort by frequency and return top keywords
    return Object.entries(frequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word]) => word);
  }

  /**
   * Extract required years of experience from job description
   */
  private extractRequiredYears(text: string): number {
    const patterns = [
      /(\d+)\+?\s*years?\s+(?:of\s+)?experience/i,
      /(\d+)-(\d+)\s*years/i,
      /minimum\s+(?:of\s+)?(\d+)\s*years/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return parseInt(match[1]);
      }
    }

    return 0;
  }

  /**
   * Calculate heuristic score based on rules
   */
  private calculateHeuristicScore(
    resumeSkills: string[],
    experienceYears: number,
    jobAnalysis: JobAnalysis
  ): { score: number; attribution: AttributionItem[] } {
    const attribution: AttributionItem[] = [];
    let totalScore = 50; // Start neutral

    // 1. Skill overlap (max ±30 points)
    const matchedSkills = jobAnalysis.requiredSkills.filter(jobSkill =>
      resumeSkills.some(resumeSkill =>
        resumeSkill.toLowerCase().includes(jobSkill.toLowerCase()) ||
        jobSkill.toLowerCase().includes(resumeSkill.toLowerCase())
      )
    );

    const skillOverlapRatio = jobAnalysis.requiredSkills.length > 0
      ? matchedSkills.length / jobAnalysis.requiredSkills.length
      : 0.5;

    const skillScore = (skillOverlapRatio - 0.5) * 60; // -30 to +30
    totalScore += skillScore;

    if (skillScore < -10) {
      const missingSkills = jobAnalysis.requiredSkills.filter(
        skill => !matchedSkills.includes(skill)
      );
      attribution.push({
        feature: 'missing_critical_skills',
        weight: skillScore / 100,
        explanation: `Missing ${missingSkills.length} key skills: ${missingSkills.slice(0, 3).join(', ')}`,
      });
    } else if (skillScore > 10) {
      attribution.push({
        feature: 'strong_skill_match',
        weight: skillScore / 100,
        explanation: `Matched ${matchedSkills.length}/${jobAnalysis.requiredSkills.length} required skills`,
      });
    }

    // 2. Experience match (max ±20 points)
    if (jobAnalysis.estimatedYearsRequired > 0) {
      const experienceRatio = experienceYears / jobAnalysis.estimatedYearsRequired;
      let experienceScore = 0;

      if (experienceRatio < 0.7) {
        experienceScore = -20;
        attribution.push({
          feature: 'insufficient_experience',
          weight: -0.2,
          explanation: `${experienceYears} years experience vs ${jobAnalysis.estimatedYearsRequired} years required`,
        });
      } else if (experienceRatio >= 0.7 && experienceRatio <= 1.5) {
        experienceScore = 10;
        attribution.push({
          feature: 'appropriate_experience',
          weight: 0.1,
          explanation: `Experience level matches requirements (${experienceYears} years)`,
        });
      } else {
        experienceScore = 0;
        attribution.push({
          feature: 'overqualified_experience',
          weight: 0,
          explanation: `Significantly more experience than required (${experienceYears} vs ${jobAnalysis.estimatedYearsRequired} years)`,
        });
      }

      totalScore += experienceScore;
    }

    // 3. Keyword density (max ±10 points)
    const resumeText = resumeSkills.join(' ').toLowerCase();
    const matchedKeywords = jobAnalysis.keywords.filter(keyword =>
      resumeText.includes(keyword)
    );
    const keywordRatio = jobAnalysis.keywords.length > 0
      ? matchedKeywords.length / jobAnalysis.keywords.length
      : 0.5;

    const keywordScore = (keywordRatio - 0.5) * 20; // -10 to +10
    totalScore += keywordScore;

    if (keywordScore < -5) {
      attribution.push({
        feature: 'low_keyword_match',
        weight: keywordScore / 100,
        explanation: 'Resume lacks key terminology from job description',
      });
    }

    // Clamp score to 0-100
    totalScore = Math.max(0, Math.min(100, totalScore));

    return {
      score: Math.round(totalScore),
      attribution,
    };
  }

  /**
   * Combine heuristic and LLM scores into final prediction
   */
  private ensembleScores(
    heuristicResult: { score: number; attribution: AttributionItem[] },
    llmResult: ExplainabilityResponse | null
  ): PredictionResult {
    let finalScore: number;
    let confidence: number;
    let combinedAttribution: AttributionItem[];
    let suggestions: string[] = [];

    if (llmResult) {
      // Weighted average: 40% heuristic, 60% LLM
      finalScore = Math.round(
        heuristicResult.score * 0.4 + llmResult.rejection_probability * 0.6
      );
      
      // Confidence is average of LLM confidence and heuristic confidence (assumed 0.7)
      confidence = (llmResult.confidence + 0.7) / 2;

      // Merge attributions
      combinedAttribution = [
        ...heuristicResult.attribution,
        ...llmResult.attribution,
      ];

      suggestions = llmResult.suggestions;
    } else {
      // Fall back to heuristic only
      finalScore = heuristicResult.score;
      confidence = 0.65; // Lower confidence without LLM
      combinedAttribution = heuristicResult.attribution;
      
      // Generate simple suggestions
      suggestions = this.generateFallbackSuggestions(heuristicResult.attribution);
    }

    // Determine risk level
    const riskLevel: 'green' | 'yellow' | 'red' =
      finalScore < 40 ? 'green' : finalScore < 70 ? 'yellow' : 'red';

    return {
      rejectionProbability: finalScore,
      confidence: Math.round(confidence * 100) / 100,
      riskLevel,
      attribution: combinedAttribution,
      suggestions,
      heuristicScore: heuristicResult.score,
      llmScore: llmResult?.rejection_probability,
    };
  }

  /**
   * Generate suggestions when LLM is unavailable
   */
  private generateFallbackSuggestions(attribution: AttributionItem[]): string[] {
    const suggestions: string[] = [];

    attribution.forEach(attr => {
      if (attr.feature.includes('missing') && attr.weight < 0) {
        suggestions.push(`Address skill gaps mentioned: ${attr.explanation}`);
      } else if (attr.feature.includes('experience') && attr.weight < 0) {
        suggestions.push('Emphasize relevant projects and achievements to demonstrate experience');
      } else if (attr.feature.includes('keyword') && attr.weight < 0) {
        suggestions.push('Incorporate more keywords from the job description into your resume');
      }
    });

    if (suggestions.length === 0) {
      suggestions.push('Review the job description and tailor your resume to match key requirements');
    }

    return suggestions.slice(0, 5);
  }
}

export default new Predictor();
