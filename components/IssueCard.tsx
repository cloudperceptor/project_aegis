import React from 'react';
import { DetectedIssue, Feedback } from '../types';
import { AlertTriangle, Leaf, Info, CheckCircle, ThumbsUp, ThumbsDown } from 'lucide-react';

interface IssueCardProps {
  issue: DetectedIssue;
  onFeedback: (id: string, type: 'accuracy' | 'practicality', value: 'accurate' | 'inaccurate' | 'practical' | 'impractical') => void;
}

const IssueCard: React.FC<IssueCardProps> = ({ issue, onFeedback }) => {
  const isSafety = issue.category === 'SAFETY';
  
  const getSeverityColor = (level: string) => {
    switch(level) {
      case 'CRITICAL': return 'bg-red-500/20 border-red-500 text-red-200';
      case 'HIGH': return 'bg-orange-500/20 border-orange-500 text-orange-200';
      case 'MEDIUM': return 'bg-yellow-500/20 border-yellow-500 text-yellow-200';
      default: return 'bg-blue-500/20 border-blue-500 text-blue-200';
    }
  };

  const getIcon = () => {
    if (issue.severity === 'CRITICAL' || issue.severity === 'HIGH') return <AlertTriangle className="w-6 h-6 text-red-400" />;
    return isSafety ? <Info className="w-6 h-6 text-blue-400" /> : <Leaf className="w-6 h-6 text-green-400" />;
  };

  const feedback = issue.feedback || {};

  return (
    <div className={`relative flex flex-col gap-2 p-4 rounded-lg border ${getSeverityColor(issue.severity)} transition-all duration-300 hover:scale-[1.01]`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {getIcon()}
          <div>
            <h3 className="font-bold text-lg leading-tight">{issue.title}</h3>
            <span className="text-xs font-mono uppercase opacity-75 tracking-wider">
              {issue.category} • {issue.severity} • {Math.round(issue.confidence * 100)}% CONFIDENCE
            </span>
          </div>
        </div>
      </div>
      
      <p className="text-sm opacity-90 mt-1">{issue.explanation}</p>
      
      <div className="mt-3 bg-black/20 p-3 rounded-md flex items-start gap-2">
        <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
        <div className="text-sm">
          <span className="font-semibold text-emerald-400 block mb-0.5">Recommendation:</span>
          {issue.recommendation}
        </div>
      </div>

      {/* Feedback Section */}
      <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap gap-4 items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          <span className="opacity-60">Accurate?</span>
          <div className="flex gap-1">
             <button 
                onClick={() => onFeedback(issue.id, 'accuracy', 'accurate')}
                className={`p-1.5 rounded hover:bg-white/10 transition-colors ${feedback.accuracy === 'accurate' ? 'text-green-400 bg-white/10' : 'text-slate-400'}`}
                title="Accurate"
             >
                <ThumbsUp size={14} />
             </button>
             <button 
                onClick={() => onFeedback(issue.id, 'accuracy', 'inaccurate')}
                className={`p-1.5 rounded hover:bg-white/10 transition-colors ${feedback.accuracy === 'inaccurate' ? 'text-red-400 bg-white/10' : 'text-slate-400'}`}
                title="Inaccurate"
             >
                <ThumbsDown size={14} />
             </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="opacity-60">Practical?</span>
          <div className="flex gap-1">
             <button 
                onClick={() => onFeedback(issue.id, 'practicality', 'practical')}
                className={`p-1.5 rounded hover:bg-white/10 transition-colors ${feedback.practicality === 'practical' ? 'text-green-400 bg-white/10' : 'text-slate-400'}`}
                title="Practical"
             >
                <ThumbsUp size={14} />
             </button>
             <button 
                onClick={() => onFeedback(issue.id, 'practicality', 'impractical')}
                className={`p-1.5 rounded hover:bg-white/10 transition-colors ${feedback.practicality === 'impractical' ? 'text-red-400 bg-white/10' : 'text-slate-400'}`}
                title="Impractical"
             >
                <ThumbsDown size={14} />
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IssueCard;