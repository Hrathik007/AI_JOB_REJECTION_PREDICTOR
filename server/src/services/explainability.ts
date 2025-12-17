/**
 * Explainability Service
 * 
 * Provides human-readable explanations for predictions.
 * Generates visual-friendly data for attribution charts.
 */

import { IAttribution } from '../models/Prediction';

export interface ExplainabilitySummary {
  topPositiveFactors: Array<{ feature: string; explanation: string; impact: string }>;
  topNegativeFactors: Array<{ feature: string; explanation: string; impact: string }>;
  overallAssessment: string;
  chartData: Array<{ feature: string; weight: number; category: 'positive' | 'negative' }>;
}

class ExplainabilityService {
  /**
   * Generate human-readable summary from attribution data
   */
  generateSummary(
    attribution: IAttribution[],
    rejectionProbability: number,
    riskLevel: string
  ): ExplainabilitySummary {
    // Sort attributions by absolute weight
    const sortedAttribution = [...attribution].sort((a, b) =>
      Math.abs(b.weight) - Math.abs(a.weight)
    );

    // Separate positive and negative factors
    const positiveFactors = sortedAttribution
      .filter(attr => attr.weight > 0)
      .slice(0, 3)
      .map(attr => ({
        feature: this.formatFeatureName(attr.feature),
        explanation: attr.explanation,
        impact: this.formatImpact(attr.weight),
      }));

    const negativeFactors = sortedAttribution
      .filter(attr => attr.weight < 0)
      .slice(0, 3)
      .map(attr => ({
        feature: this.formatFeatureName(attr.feature),
        explanation: attr.explanation,
        impact: this.formatImpact(attr.weight),
      }));

    // Generate overall assessment
    const overallAssessment = this.generateOverallAssessment(
      rejectionProbability,
      riskLevel,
      positiveFactors.length,
      negativeFactors.length
    );

    // Prepare chart data
    const chartData = sortedAttribution.slice(0, 8).map(attr => ({
      feature: this.formatFeatureName(attr.feature),
      weight: Math.round(attr.weight * 100) / 100,
      category: (attr.weight > 0 ? 'positive' : 'negative') as 'positive' | 'negative',
    }));

    return {
      topPositiveFactors: positiveFactors,
      topNegativeFactors: negativeFactors,
      overallAssessment,
      chartData,
    };
  }

  /**
   * Format feature name for display
   */
  private formatFeatureName(feature: string): string {
    return feature
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  /**
   * Format impact as percentage
   */
  private formatImpact(weight: number): string {
    const percentage = Math.round(Math.abs(weight) * 100);
    return weight > 0 ? `+${percentage}%` : `-${percentage}%`;
  }

  /**
   * Generate overall assessment text
   */
  private generateOverallAssessment(
    probability: number,
    riskLevel: string,
    positiveCount: number,
    negativeCount: number
  ): string {
    if (riskLevel === 'green') {
      return `Strong match! Your resume aligns well with the job requirements (${probability}% rejection risk). You have ${positiveCount} strong factors working in your favor.`;
    } else if (riskLevel === 'yellow') {
      return `Moderate match. Your resume has potential but could be improved (${probability}% rejection risk). Address the ${negativeCount} key gaps to strengthen your application.`;
    } else {
      return `Challenging match. Significant gaps exist between your resume and the job requirements (${probability}% rejection risk). Focus on the ${negativeCount} major concerns before applying.`;
    }
  }

  /**
   * Calculate feature importance (SHAP-like)
   */
  calculateFeatureImportance(attribution: IAttribution[]): Array<{ feature: string; importance: number }> {
    return attribution
      .map(attr => ({
        feature: attr.feature,
        importance: Math.abs(attr.weight),
      }))
      .sort((a, b) => b.importance - a.importance);
  }

  /**
   * Generate actionable insights from attribution
   */
  generateActionableInsights(attribution: IAttribution[]): string[] {
    const insights: string[] = [];

    attribution.forEach(attr => {
      if (attr.weight < -0.1) {
        if (attr.feature.includes('missing_skill')) {
          insights.push(`🎯 ${attr.explanation}. Consider adding relevant projects or coursework.`);
        } else if (attr.feature.includes('experience')) {
          insights.push(`💼 ${attr.explanation}. Emphasize transferable skills and accomplishments.`);
        } else if (attr.feature.includes('keyword')) {
          insights.push(`📝 ${attr.explanation}. Incorporate more relevant terminology.`);
        } else {
          insights.push(`⚠️ ${attr.explanation}`);
        }
      }
    });

    return insights.slice(0, 5);
  }
}

export default new ExplainabilityService();
