/**
 * Rewrite Service
 * 
 * Rewrites resume bullets to better match job descriptions.
 * CRITICAL: Never fabricates information. Adds confidence and source attribution.
 */

import aiClient from './aiClient';

export interface BulletRewrite {
  original: string;
  rewritten: string;
  confidence: number;
  source: string;
  improvements: string[];
}

class RewriteService {
  /**
   * Rewrite resume bullets for a specific job
   */
  async rewriteForJob(
    resumeText: string,
    jobDescription: string,
    userConsent: boolean = false
  ): Promise<BulletRewrite[]> {
    // Extract bullet points from resume
    const bullets = this.extractBullets(resumeText);

    if (bullets.length === 0) {
      return [];
    }

    // Call AI service to rewrite
    const aiRewrites = await aiClient.rewriteBullets(bullets, jobDescription, userConsent);

    // Add improvements analysis
    const results: BulletRewrite[] = aiRewrites.rewrites.map((rewrite, index) => ({
      original: rewrite.original,
      rewritten: rewrite.rewritten,
      confidence: rewrite.confidence,
      source: rewrite.source || `Original resume bullet ${index + 1}`,
      improvements: this.analyzeImprovements(rewrite.original, rewrite.rewritten),
    }));

    return results;
  }

  /**
   * Extract bullet points from resume text
   */
  private extractBullets(text: string): string[] {
    const bullets: string[] = [];

    // Split by common bullet point markers
    const lines = text.split('\n');
    const bulletPattern = /^[\s]*[•●○◦▪▫–—-]\s*(.+)$/;
    const dashPattern = /^[\s]*[-–—]\s*(.+)$/;

    lines.forEach(line => {
      const trimmed = line.trim();
      
      // Check for bullet points
      let match = trimmed.match(bulletPattern);
      if (match && match[1].length > 20) {
        bullets.push(match[1].trim());
        return;
      }

      // Check for dash bullets
      match = trimmed.match(dashPattern);
      if (match && match[1].length > 20) {
        bullets.push(match[1].trim());
        return;
      }

      // Check for numbered lists
      if (/^\d+[\.\)]\s+/.test(trimmed) && trimmed.length > 20) {
        bullets.push(trimmed.replace(/^\d+[\.\)]\s+/, '').trim());
      }
    });

    // Also extract sentences that look like accomplishments
    const accomplishmentPattern = /([A-Z][^.!?]*(?:achieved|improved|increased|reduced|developed|implemented|led|managed|designed|built|created|launched)[^.!?]*[.!?])/g;
    const accomplishments = text.match(accomplishmentPattern);
    
    if (accomplishments) {
      accomplishments.forEach(acc => {
        if (acc.length > 30 && acc.length < 300) {
          bullets.push(acc.trim());
        }
      });
    }

    // Remove duplicates and limit
    return Array.from(new Set(bullets)).slice(0, 15);
  }

  /**
   * Analyze improvements made in rewrite
   */
  private analyzeImprovements(original: string, rewritten: string): string[] {
    const improvements: string[] = [];

    // Check if metrics were added
    if (!this.hasMetrics(original) && this.hasMetrics(rewritten)) {
      improvements.push('Added quantifiable metrics');
    }

    // Check if action verbs were strengthened
    if (this.getActionVerbStrength(rewritten) > this.getActionVerbStrength(original)) {
      improvements.push('Strengthened action verbs');
    }

    // Check if more specific
    if (rewritten.length > original.length * 1.1) {
      improvements.push('Added more detail and context');
    }

    // Check if passive voice was removed
    if (this.hasPassiveVoice(original) && !this.hasPassiveVoice(rewritten)) {
      improvements.push('Converted to active voice');
    }

    // Check if keywords were added
    if (this.countTechnicalTerms(rewritten) > this.countTechnicalTerms(original)) {
      improvements.push('Incorporated relevant keywords');
    }

    return improvements;
  }

  /**
   * Check if text contains metrics
   */
  private hasMetrics(text: string): boolean {
    return /\d+\s*%|\d+x|\d+\+|increased by|reduced by|improved by/i.test(text);
  }

  /**
   * Get action verb strength score
   */
  private getActionVerbStrength(text: string): number {
    const strongVerbs = [
      'achieved', 'implemented', 'developed', 'designed', 'led', 'managed',
      'optimized', 'increased', 'reduced', 'improved', 'launched', 'delivered',
      'architected', 'engineered', 'pioneered', 'spearheaded', 'orchestrated'
    ];

    const weakVerbs = [
      'worked', 'did', 'made', 'helped', 'was', 'were', 'responsible for'
    ];

    let score = 0;
    const lowerText = text.toLowerCase();

    strongVerbs.forEach(verb => {
      if (lowerText.includes(verb)) score += 2;
    });

    weakVerbs.forEach(verb => {
      if (lowerText.includes(verb)) score -= 1;
    });

    return score;
  }

  /**
   * Check if text uses passive voice
   */
  private hasPassiveVoice(text: string): boolean {
    const passivePatterns = [
      /\bwas\s+\w+ed\b/i,
      /\bwere\s+\w+ed\b/i,
      /\bbeen\s+\w+ed\b/i,
      /\bresponsible for\b/i,
    ];

    return passivePatterns.some(pattern => pattern.test(text));
  }

  /**
   * Count technical terms in text
   */
  private countTechnicalTerms(text: string): number {
    const technicalTerms = [
      'api', 'database', 'framework', 'algorithm', 'architecture', 'deployment',
      'integration', 'optimization', 'scalability', 'performance', 'security',
      'testing', 'debugging', 'refactoring', 'documentation', 'ci/cd', 'agile'
    ];

    const lowerText = text.toLowerCase();
    return technicalTerms.filter(term => lowerText.includes(term)).length;
  }

  /**
   * Generate rewrite suggestions without AI
   */
  generateManualSuggestions(bullet: string): string[] {
    const suggestions: string[] = [];

    if (!this.hasMetrics(bullet)) {
      suggestions.push('Add quantifiable results (e.g., "increased by 30%", "reduced by 2 hours")');
    }

    if (this.hasPassiveVoice(bullet)) {
      suggestions.push('Use active voice instead of passive voice');
    }

    if (!/^[A-Z]/.test(bullet)) {
      suggestions.push('Start with a strong action verb');
    }

    if (bullet.length < 50) {
      suggestions.push('Expand with more context about impact and scope');
    }

    return suggestions;
  }
}

export default new RewriteService();
