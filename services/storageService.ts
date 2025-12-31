import { DetectedIssue, ScanResult } from '../types';

const STORAGE_KEY = 'project_aegis_history';

export const storageService = {
  saveScanResult: (issues: DetectedIssue[]) => {
    try {
      const history = storageService.getHistory();
      const newResult: ScanResult = {
        timestamp: Date.now(),
        issues: issues
      };
      // Keep last 50 scans to prevent storage overflow
      const updatedHistory = [newResult, ...history].slice(0, 50);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
    } catch (e) {
      console.error("Failed to save history", e);
    }
  },

  getHistory: (): ScanResult[] => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.error("Failed to read history", e);
      return [];
    }
  },

  clearHistory: () => {
    localStorage.removeItem(STORAGE_KEY);
  },

  // In a real app with a backend, we would PATCH the issue.
  // Here we update the most recent occurrence in local storage if found.
  updateFeedback: (issueId: string, feedback: { type: 'accuracy' | 'practicality', value: string }) => {
    try {
      const history = storageService.getHistory();
      let found = false;

      const updatedHistory = history.map(scan => {
        const updatedIssues = scan.issues.map(issue => {
          if (issue.id === issueId) {
            found = true;
            return {
              ...issue,
              feedback: {
                ...issue.feedback,
                [feedback.type]: feedback.value
              }
            };
          }
          return issue;
        });
        return { ...scan, issues: updatedIssues };
      });

      if (found) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
      }
    } catch (e) {
      console.error("Failed to update feedback", e);
    }
  }
};