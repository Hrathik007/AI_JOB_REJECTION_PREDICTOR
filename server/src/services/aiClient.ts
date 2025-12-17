/**
 * AI Client Service
 * 
 * Wrapper for LLM API calls with built-in prompt templates.
 * Supports multiple providers (OpenAI, Anthropic, or mock for development).
 * 
 * IMPORTANT: This service sanitizes PII before sending to external APIs
 * unless the user has explicitly opted in via consentForTraining.
 */

import axios, { AxiosInstance } from 'axios';

export interface AttributionItem {
  feature: string;
  weight: number;
  explanation: string;
}

export interface ExplainabilityResponse {
  rejection_probability: number;
  confidence: number;
  attribution: AttributionItem[];
  suggestions: string[];
}

export interface RewriteItem {
  original: string;
  rewritten: string;
  confidence: number;
  source?: string;
}

export interface RewriteResponse {
  rewrites: RewriteItem[];
}

export interface QuickScoreResponse {
  skill_overlap_ratio: number;
  keyword_match: number;
  experience_score: number;
  final_score: number;
}

class AIClient {
  private provider: string;
  private apiKey?: string;
  private client?: AxiosInstance;
  private mockMode: boolean;

  constructor() {
    this.provider = process.env.AI_PROVIDER || 'mock';
    this.apiKey = process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY;
    this.mockMode = !this.apiKey || this.provider === 'mock';

    if (!this.mockMode && this.provider === 'openai') {
      this.client = axios.create({
        baseURL: 'https://api.openai.com/v1',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      });
    }
  }

  /**
   * Prompt Template 1: Explainability / Attribution (LLM-assisted)
   */
  async getExplainability(
    resumeText: string,
    jobDescription: string,
    userConsent: boolean = false
  ): Promise<ExplainabilityResponse> {
    // Sanitize PII if user has not consented
    const sanitizedResume = userConsent ? resumeText : this.sanitizePII(resumeText);

    const systemPrompt = 'You are an objective hiring-assistant that explains predictions.';
    const userPrompt = `Given a resume text and a job description, return JSON:
{
  "rejection_probability": 0-100,
  "confidence": 0-1,
  "attribution": [
    {"feature":"missing_skill_kubernetes","weight":-0.15,"explanation":"Kubernetes mentioned in JD but not in resume"},
    {"feature":"years_experience_mismatch","weight":-0.12,"explanation":"JD requires 3+ yrs; resume shows 1.5 yrs"}
  ],
  "suggestions": ["Add project mentioning Kubernetes", "Highlight relevant coursework"]
}
Resume: ${sanitizedResume}
Job: ${jobDescription}
Constraints: Do NOT infer or mention protected attributes (age/gender/race/religion). Be concise.`;

    if (this.mockMode) {
      return this.mockExplainability(sanitizedResume, jobDescription);
    }

    try {
      const response = await this.callLLM(systemPrompt, userPrompt);
      return this.parseJSON<ExplainabilityResponse>(response);
    } catch (error) {
      console.error('LLM call failed, falling back to mock:', error);
      return this.mockExplainability(sanitizedResume, jobDescription);
    }
  }

  /**
   * Prompt Template 2: Rewrite bullets
   */
  async rewriteBullets(
    resumeBullets: string[],
    jobDescription: string,
    userConsent: boolean = false
  ): Promise<RewriteResponse> {
    const sanitizedBullets = userConsent
      ? resumeBullets
      : resumeBullets.map(b => this.sanitizePII(b));

    const systemPrompt = 'You are a resume writer that must NOT invent new facts.';
    const userPrompt = `Rewrite the following bullets to better match the job description. Keep truthfulness; do not introduce claims not supported by the resume text. Output JSON:
{ "rewrites": [ {"original":"...","rewritten":"...","confidence":0-1} ] }
Resume bullets: ${JSON.stringify(sanitizedBullets)}
Job: ${jobDescription}`;

    if (this.mockMode) {
      return this.mockRewrite(sanitizedBullets);
    }

    try {
      const response = await this.callLLM(systemPrompt, userPrompt);
      return this.parseJSON<RewriteResponse>(response);
    } catch (error) {
      console.error('LLM call failed, falling back to mock:', error);
      return this.mockRewrite(sanitizedBullets);
    }
  }

  /**
   * Prompt Template 3: Quick score (fallback heuristic)
   */
  async getQuickScore(
    resumeSkills: string[],
    jobSkills: string[],
    yearsExperienceResume: number,
    yearsRequiredEstimate: number
  ): Promise<QuickScoreResponse> {
    const systemPrompt = 'You are a scoring function.';
    const userPrompt = `Given extracted skills and JD skills, return JSON:
{ "skill_overlap_ratio": 0-1, "keyword_match":0-1, "experience_score":0-1, "final_score":0-100 }
Resume skills: ${JSON.stringify(resumeSkills)} 
JD skills: ${JSON.stringify(jobSkills)} 
years_experience_resume: ${yearsExperienceResume}, 
years_required_estimate: ${yearsRequiredEstimate}`;

    if (this.mockMode) {
      return this.mockQuickScore(resumeSkills, jobSkills, yearsExperienceResume, yearsRequiredEstimate);
    }

    try {
      const response = await this.callLLM(systemPrompt, userPrompt);
      return this.parseJSON<QuickScoreResponse>(response);
    } catch (error) {
      console.error('LLM call failed, falling back to mock:', error);
      return this.mockQuickScore(resumeSkills, jobSkills, yearsExperienceResume, yearsRequiredEstimate);
    }
  }

  /**
   * Generic LLM call with retry and exponential backoff
   */
  private async callLLM(systemPrompt: string, userPrompt: string, retries = 3): Promise<string> {
    if (!this.client) {
      throw new Error('LLM client not initialized');
    }

    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const response = await this.client.post('/chat/completions', {
          model: 'gpt-4-turbo-preview',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.3,
          response_format: { type: 'json_object' },
        });

        return response.data.choices[0].message.content;
      } catch (error: any) {
        if (attempt === retries - 1) throw error;

        const delay = Math.pow(2, attempt) * 1000;
        console.log(`LLM call failed, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw new Error('LLM call failed after retries');
  }

  /**
   * Sanitize PII (contact info) before sending to external APIs
   */
  private sanitizePII(text: string): string {
    // Remove email addresses
    text = text.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL]');
    
    // Remove phone numbers (various formats)
    text = text.replace(/(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}/g, '[PHONE]');
    
    // Remove addresses (basic pattern)
    text = text.replace(/\d+\s+[\w\s]+(?:street|st|avenue|ave|road|rd|highway|hwy|square|sq|trail|trl|drive|dr|court|ct|parkway|pkwy|circle|cir|boulevard|blvd)\b/gi, '[ADDRESS]');
    
    return text;
  }

  /**
   * Parse JSON from LLM response (handles markdown code blocks)
   */
  private parseJSON<T>(response: string): T {
    // Remove markdown code blocks if present
    const cleaned = response
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    return JSON.parse(cleaned);
  }

  /**
   * Mock implementations for development/testing
   */
  private mockExplainability(resumeText: string, jobDescription: string): ExplainabilityResponse {
    const resumeSkills = this.extractSkills(resumeText);
    const jobSkills = this.extractSkills(jobDescription);
    
    const missingSkills = jobSkills.filter(skill => 
      !resumeSkills.some(rSkill => rSkill.toLowerCase().includes(skill.toLowerCase()))
    );

    const matchedSkills = jobSkills.filter(skill =>
      resumeSkills.some(rSkill => rSkill.toLowerCase().includes(skill.toLowerCase()))
    );

    const attribution: AttributionItem[] = [];
    
    if (missingSkills.length > 0) {
      attribution.push({
        feature: `missing_skills_${missingSkills.slice(0, 2).join('_').toLowerCase()}`,
        weight: -0.15 * Math.min(missingSkills.length, 3),
        explanation: `Missing key skills: ${missingSkills.slice(0, 3).join(', ')}`,
      });
    }

    if (matchedSkills.length > 0) {
      attribution.push({
        feature: 'matched_skills',
        weight: 0.10 * Math.min(matchedSkills.length, 5),
        explanation: `Strong match on: ${matchedSkills.slice(0, 3).join(', ')}`,
      });
    }

    const overlapRatio = jobSkills.length > 0 ? matchedSkills.length / jobSkills.length : 0;
    const rejectionProb = Math.round(Math.max(0, Math.min(100, 70 - overlapRatio * 60)));

    return {
      rejection_probability: rejectionProb,
      confidence: 0.75,
      attribution,
      suggestions: missingSkills.slice(0, 3).map(skill => 
        `Add project or experience demonstrating ${skill}`
      ),
    };
  }

  private mockRewrite(bullets: string[]): RewriteResponse {
    return {
      rewrites: bullets.map(bullet => ({
        original: bullet,
        rewritten: bullet.replace(/\b(I|my|me)\b/gi, '').trim() + ' with measurable impact',
        confidence: 0.8,
        source: 'original resume',
      })),
    };
  }

  private mockQuickScore(
    resumeSkills: string[],
    jobSkills: string[],
    yearsExperience: number,
    yearsRequired: number
  ): QuickScoreResponse {
    const skillOverlap = jobSkills.length > 0
      ? resumeSkills.filter(rs => jobSkills.some(js => 
          js.toLowerCase().includes(rs.toLowerCase())
        )).length / jobSkills.length
      : 0;

    const expScore = yearsRequired > 0
      ? Math.min(1, yearsExperience / yearsRequired)
      : 0.5;

    const keywordMatch = skillOverlap;
    const finalScore = Math.round((skillOverlap * 40 + expScore * 30 + keywordMatch * 30));

    return {
      skill_overlap_ratio: skillOverlap,
      keyword_match: keywordMatch,
      experience_score: expScore,
      final_score: finalScore,
    };
  }

  private extractSkills(text: string): string[] {
    const commonSkills = [
      'javascript', 'typescript', 'python', 'java', 'react', 'node.js', 'angular',
      'vue', 'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'mongodb', 'postgresql',
      'sql', 'graphql', 'rest', 'api', 'git', 'ci/cd', 'agile', 'scrum', 'machine learning',
      'tensorflow', 'pytorch', 'data science', 'analytics', 'leadership', 'management'
    ];

    return commonSkills.filter(skill => 
      text.toLowerCase().includes(skill.toLowerCase())
    );
  }
}

export default new AIClient();
