export type ErrorCategory = 
  | 'ह्रस्व-दीर्घ'
  | 'श/ष/स भेद'
  | 'ब/व भेद'
  | 'पदयोग/पदवियोग'
  | 'शिरविन्दु/चन्द्रविन्दु/पञ्चम वर्ण'
  | 'क्ष/त्र/ज्ञ/ऋ भेद'
  | 'व्याकरण तथा संगति'
  | 'वर्णविन्यास'
  | 'अन्य';

export interface CorrectionItem {
  sn: number;
  original: string;
  corrected: string;
  category: ErrorCategory | string;
  explanation: string;
  context?: string;
  startIndex?: number;
  endIndex?: number;
}

export interface AnalysisResult {
  id: string;
  originalText: string;
  correctedText?: string;
  corrections: CorrectionItem[];
  totalErrors: number;
  categoriesCount: Record<string, number>;
  accuracyScore: number;
  timestamp: number;
  fileName?: string;
  fileType?: 'text' | 'docx';
  qualitySummary?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
}

export interface UsageStats {
  date: string;
  count: number;
  maxDailyLimit: number;
  remaining: number;
}

export interface DocumentUploadState {
  file: File | null;
  name: string;
  size: number;
  type: 'docx' | 'unknown';
  extractedText: string;
  characterCount?: number;
}

