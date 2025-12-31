import React, { useMemo } from 'react';
import { X, TrendingUp, AlertTriangle, Leaf, CheckCircle } from 'lucide-react';
import { ScanResult } from '../types';

interface ReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: ScanResult[];
}

const ReportsModal: React.FC<ReportsModalProps> = ({ isOpen, onClose, history }) => {
  if (!isOpen) return null;

  const stats = useMemo(() => {
    let totalIssues = 0;
    let safetyCount = 0;
    let sustainCount = 0;
    let criticalCount = 0;
    let highCount = 0;

    history.forEach(scan => {
      scan.issues.forEach(issue => {
        totalIssues++;
        if (issue.category === 'SAFETY') safetyCount++;
        if (issue.category === 'SUSTAINABILITY') sustainCount++;
        if (issue.severity === 'CRITICAL') criticalCount++;
        if (issue.severity === 'HIGH') highCount++;
      });
    });

    return { totalIssues, safetyCount, sustainCount, criticalCount, highCount };
  }, [history]);

  // Prepare trend data (last 10 scans)
  const trendData = history.slice(0, 10).reverse().map(scan => {
    const safety = scan.issues.filter(i => i.category === 'SAFETY').length;
    const sustain = scan.issues.filter(i => i.category === 'SUSTAINABILITY').length;
    return { 
        timestamp: scan.timestamp, 
        safety, 
        sustain,
        total: safety + sustain 
    };
  });
  
  const maxIssuesInScan = Math.max(...trendData.map(d => d.total), 1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-700 flex justify-between items-center bg-slate-800">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <TrendingUp className="text-cyan-400" /> 
              Impact Report
            </h2>
            <p className="text-slate-400 text-sm">Historical safety and sustainability analysis</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-700 rounded-full transition-colors text-slate-300">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
              <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Total Scans</div>
              <div className="text-3xl font-bold text-white">{history.length}</div>
            </div>
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
              <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Issues Found</div>
              <div className="text-3xl font-bold text-white">{stats.totalIssues}</div>
            </div>
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
              <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Critical Risks</div>
              <div className="text-3xl font-bold text-red-400">{stats.criticalCount}</div>
            </div>
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
              <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Sustain. Opps</div>
              <div className="text-3xl font-bold text-green-400">{stats.sustainCount}</div>
            </div>
          </div>

          {/* Trend Chart (Simple CSS implementation) */}
          <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
            <h3 className="font-semibold text-lg mb-6">Recent Activity Trends</h3>
            {trendData.length > 0 ? (
                <div className="flex items-end justify-between h-48 gap-2">
                {trendData.map((data, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-2 group relative">
                        {/* Tooltip */}
                        <div className="absolute -top-8 bg-slate-700 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                             {new Date(data.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                        
                        {/* Bars */}
                        <div className="w-full max-w-[40px] flex flex-col gap-1 h-full justify-end">
                            {/* Safety Bar segment */}
                            {data.safety > 0 && (
                                <div 
                                    className="bg-blue-500/80 rounded-t-sm w-full transition-all hover:bg-blue-400"
                                    style={{ height: `${(data.safety / maxIssuesInScan) * 100}%` }}
                                ></div>
                            )}
                            {/* Sustainability Bar segment */}
                            {data.sustain > 0 && (
                                <div 
                                    className="bg-green-500/80 rounded-t-sm w-full transition-all hover:bg-green-400"
                                    style={{ height: `${(data.sustain / maxIssuesInScan) * 100}%` }}
                                ></div>
                            )}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate w-full text-center">
                            {idx + 1}
                        </div>
                    </div>
                ))}
                </div>
            ) : (
                <div className="h-48 flex items-center justify-center text-slate-500">
                    No scan data available yet.
                </div>
            )}
            <div className="flex gap-4 mt-4 justify-center text-xs text-slate-400">
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-500 rounded"></div> Safety Risks</div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-green-500 rounded"></div> Sustainability Issues</div>
            </div>
          </div>

          {/* Recent Detailed Log */}
          <div className="space-y-4">
             <h3 className="font-semibold text-lg">Recent Findings</h3>
             <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-900/50 text-slate-400">
                        <tr>
                            <th className="p-3 font-medium">Time</th>
                            <th className="p-3 font-medium">Category</th>
                            <th className="p-3 font-medium">Issue</th>
                            <th className="p-3 font-medium">Severity</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                        {history.slice(0, 10).map((scan) => 
                            scan.issues.map((issue) => (
                                <tr key={issue.id} className="hover:bg-white/5">
                                    <td className="p-3 text-slate-400 whitespace-nowrap">
                                        {new Date(scan.timestamp).toLocaleTimeString()}
                                    </td>
                                    <td className="p-3">
                                        {issue.category === 'SAFETY' 
                                            ? <span className="text-blue-400 flex items-center gap-1"><AlertTriangle size={12} /> Safety</span>
                                            : <span className="text-green-400 flex items-center gap-1"><Leaf size={12} /> Sustain</span>
                                        }
                                    </td>
                                    <td className="p-3 text-slate-200">{issue.title}</td>
                                    <td className="p-3">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                            issue.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-300' :
                                            issue.severity === 'HIGH' ? 'bg-orange-500/20 text-orange-300' :
                                            issue.severity === 'MEDIUM' ? 'bg-yellow-500/20 text-yellow-300' :
                                            'bg-blue-500/20 text-blue-300'
                                        }`}>
                                            {issue.severity}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                        {history.length === 0 && (
                            <tr><td colSpan={4} className="p-4 text-center text-slate-500">No records found</td></tr>
                        )}
                    </tbody>
                </table>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsModal;