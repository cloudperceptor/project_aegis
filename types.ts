export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IssueCategory = 'SAFETY' | 'SUSTAINABILITY';

export interface Feedback {
  accuracy?: 'accurate' | 'inaccurate';
  practicality?: 'practical' | 'impractical';
}

export interface DetectedIssue {
  id: string; // Unique ID for keying
  category: IssueCategory;
  title: string;
  explanation: string;
  severity: SeverityLevel;
  confidence: number; // 0-1
  recommendation: string;
  timestamp: number;
  feedback?: Feedback;
}

export interface ScanResult {
  issues: DetectedIssue[];
  timestamp: number;
}

export interface TTSSettings {
  enabled: boolean;
  rate: number; // 0.5 to 2
  volume: number; // 0 to 1
}