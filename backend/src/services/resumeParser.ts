/**
 * Resume Parser Service
 * 
 * Extracts text and metadata from PDF, DOCX, and TXT files.
 * Uses pdf-parse for PDFs and mammoth for DOCX files.
 */

import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import fs from 'fs/promises';

export interface ParsedResume {
  text: string;
  extractedSkills: string[];
  experienceYears: number;
  education?: string;
  certifications?: string[];
}

class ResumeParser {
  /**
   * Parse resume file based on mime type
   */
  async parseFile(filePath: string, mimeType: string): Promise<ParsedResume> {
    let text: string;

    try {
      if (mimeType === 'application/pdf') {
        text = await this.parsePDF(filePath);
      } else if (
        mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        mimeType === 'application/msword'
      ) {
        text = await this.parseDOCX(filePath);
      } else if (mimeType === 'text/plain') {
        text = await this.parseTXT(filePath);
      } else {
        throw new Error(`Unsupported file type: ${mimeType}`);
      }

      return this.extractMetadata(text);
    } catch (error: any) {
      throw new Error(`Failed to parse resume: ${error.message}`);
    }
  }

  /**
   * Parse PDF file
   */
  private async parsePDF(filePath: string): Promise<string> {
    const dataBuffer = await fs.readFile(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  }

  /**
   * Parse DOCX file
   */
  private async parseDOCX(filePath: string): Promise<string> {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  /**
   * Parse TXT file
   */
  private async parseTXT(filePath: string): Promise<string> {
    return await fs.readFile(filePath, 'utf-8');
  }

  /**
   * Extract metadata from resume text
   */
  private extractMetadata(text: string): ParsedResume {
    const skills = this.extractSkills(text);
    const experienceYears = this.extractExperienceYears(text);
    const education = this.extractEducation(text);
    const certifications = this.extractCertifications(text);

    return {
      text,
      extractedSkills: skills,
      experienceYears,
      education,
      certifications,
    };
  }

  /**
   * Extract skills from text using pattern matching and NLP
   */
  private extractSkills(text: string): string[] {
    const skills = new Set<string>();

    // Common tech skills database
    const techSkills = [
      // Programming Languages
      'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'ruby', 'go', 'rust',
      'php', 'swift', 'kotlin', 'scala', 'r', 'matlab', 'sql', 'html', 'css',
      
      // Frameworks & Libraries
      'react', 'angular', 'vue', 'svelte', 'next.js', 'nuxt', 'node.js', 'express',
      'django', 'flask', 'fastapi', 'spring', 'spring boot', '.net', 'asp.net',
      'laravel', 'rails', 'tensorflow', 'pytorch', 'keras', 'scikit-learn', 'pandas',
      'numpy', 'opencv',
      
      // Databases
      'mongodb', 'postgresql', 'mysql', 'redis', 'elasticsearch', 'cassandra',
      'dynamodb', 'oracle', 'sql server', 'mariadb', 'sqlite',
      
      // Cloud & DevOps
      'aws', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes', 'jenkins',
      'gitlab ci', 'github actions', 'terraform', 'ansible', 'chef', 'puppet',
      'ci/cd', 'devops',
      
      // Tools & Technologies
      'git', 'svn', 'jira', 'confluence', 'slack', 'graphql', 'rest', 'api',
      'microservices', 'serverless', 'websockets', 'grpc', 'oauth', 'jwt',
      'redux', 'mobx', 'webpack', 'babel', 'jest', 'mocha', 'cypress', 'selenium',
      
      // Methodologies
      'agile', 'scrum', 'kanban', 'tdd', 'bdd', 'pair programming', 'code review',
      
      // Data & AI
      'machine learning', 'deep learning', 'nlp', 'computer vision', 'data science',
      'data analytics', 'big data', 'hadoop', 'spark', 'airflow', 'tableau', 'power bi',
      
      // Soft Skills
      'leadership', 'management', 'communication', 'teamwork', 'problem solving',
      'project management', 'mentoring', 'collaboration',
    ];

    const lowerText = text.toLowerCase();

    // Extract skills by matching against database
    for (const skill of techSkills) {
      // Escape special regex characters
      const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Match whole word or as part of compound (e.g., "Node.js", "C++")
      const regex = new RegExp(`\\b${escapedSkill}\\b`, 'i');
      if (regex.test(lowerText)) {
        skills.add(skill);
      }
    }

    // Also look for skills section explicitly
    const skillsSectionMatch = text.match(/(?:skills|technologies|technical skills)[\s:]+([^\n]+(?:\n[^\n]+){0,5})/i);
    if (skillsSectionMatch) {
      const skillsSection = skillsSectionMatch[1];
      // Split by common delimiters
      const extractedSkills = skillsSection.split(/[,;|•\n]/).map(s => s.trim().toLowerCase());
      extractedSkills.forEach(skill => {
        if (skill.length > 2 && skill.length < 30) {
          skills.add(skill);
        }
      });
    }

    return Array.from(skills).slice(0, 50); // Limit to 50 skills
  }

  /**
   * Extract years of experience
   */
  private extractExperienceYears(text: string): number {
    // Look for explicit years of experience statement
    const yearsMatch = text.match(/(\d+)\+?\s*years?\s+(?:of\s+)?experience/i);
    if (yearsMatch) {
      return parseInt(yearsMatch[1]);
    }

    // Try to calculate from work history dates
    const dateRanges = text.match(/(\d{4})\s*[-–]\s*(\d{4}|present|current)/gi);
    if (dateRanges && dateRanges.length > 0) {
      let totalYears = 0;
      const currentYear = new Date().getFullYear();

      for (const range of dateRanges) {
        const match = range.match(/(\d{4})\s*[-–]\s*(\d{4}|present|current)/i);
        if (match) {
          const startYear = parseInt(match[1]);
          const endYear = match[2].toLowerCase().includes('present') || match[2].toLowerCase().includes('current')
            ? currentYear
            : parseInt(match[2]);
          
          totalYears += Math.max(0, endYear - startYear);
        }
      }

      // Account for overlapping experiences
      return Math.round(totalYears * 0.8);
    }

    return 0;
  }

  /**
   * Extract education information
   */
  private extractEducation(text: string): string | undefined {
    const educationKeywords = ['bachelor', 'master', 'phd', 'doctorate', 'mba', 'b.s.', 'm.s.', 'b.a.', 'm.a.'];
    const educationSection = text.match(/(?:education|academic background)[\s:]+([^\n]+(?:\n[^\n]+){0,3})/i);
    
    if (educationSection) {
      return educationSection[1].trim().substring(0, 200);
    }

    // Look for degree mentions anywhere
    for (const keyword of educationKeywords) {
      const regex = new RegExp(`${keyword}[^\\n]{0,100}`, 'i');
      const match = text.match(regex);
      if (match) {
        return match[0].trim();
      }
    }

    return undefined;
  }

  /**
   * Extract certifications
   */
  private extractCertifications(text: string): string[] {
    const certifications: string[] = [];
    const certKeywords = [
      'aws certified', 'azure certified', 'gcp certified', 'pmp', 'cissp', 'cisa',
      'certified kubernetes', 'cka', 'ckad', 'certified scrum master', 'csm',
      'comptia', 'ccna', 'ccnp', 'mcse', 'mcsa', 'oracle certified',
    ];

    const lowerText = text.toLowerCase();
    for (const cert of certKeywords) {
      if (lowerText.includes(cert.toLowerCase())) {
        certifications.push(cert);
      }
    }

    // Also check certification section
    const certSection = text.match(/(?:certifications?|licenses?)[\s:]+([^\n]+(?:\n[^\n]+){0,5})/i);
    if (certSection) {
      const lines = certSection[1].split('\n');
      lines.forEach(line => {
        const trimmed = line.trim();
        if (trimmed.length > 5 && trimmed.length < 100) {
          certifications.push(trimmed);
        }
      });
    }

    return Array.from(new Set(certifications)).slice(0, 10);
  }
}

export default new ResumeParser();
