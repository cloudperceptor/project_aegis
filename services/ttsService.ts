import { TTSSettings, DetectedIssue } from '../types';

class TTSService {
  private synthesis: SpeechSynthesis;
  private voices: SpeechSynthesisVoice[] = [];

  constructor() {
    this.synthesis = window.speechSynthesis;
    if (this.synthesis.onvoiceschanged !== undefined) {
      this.synthesis.onvoiceschanged = () => {
        this.voices = this.synthesis.getVoices();
      };
    }
  }

  public speak(text: string, settings: TTSSettings) {
    if (!settings.enabled) return;

    // Cancel current speaking to prioritize new alert
    this.synthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = settings.rate;
    utterance.volume = settings.volume;
    
    // Try to find a clear English voice
    const preferredVoice = this.voices.find(v => v.lang === 'en-US' && v.name.includes('Google')) || this.voices[0];
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    this.synthesis.speak(utterance);
  }

  public announceFindings(issues: DetectedIssue[], settings: TTSSettings) {
    if (issues.length === 0) {
      this.speak("Scan complete. No significant issues detected.", settings);
      return;
    }

    const highSeverity = issues.filter(i => i.severity === 'HIGH' || i.severity === 'CRITICAL');
    const intro = highSeverity.length > 0 
      ? `Alert. ${highSeverity.length} critical issues found.` 
      : `Scan complete. Found ${issues.length} items.`;

    const details = issues.map(issue => 
      `${issue.category === 'SAFETY' ? 'Safety risk' : 'Sustainability issue'}: ${issue.title}. ${issue.recommendation}`
    ).join('. ');

    this.speak(`${intro} ${details}`, settings);
  }

  public cancel() {
    this.synthesis.cancel();
  }
}

export const ttsService = new TTSService();