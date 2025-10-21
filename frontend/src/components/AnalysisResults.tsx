import { AnalysisResult } from '../types';
import { StatsOverview } from './StatsOverview';
import { RecommendationsList } from './RecommendationsList';
import { WorkspaceData } from './WorkspaceData';

interface AnalysisResultsProps {
  result: AnalysisResult;
  onReset: () => void;
}

export function AnalysisResults({ result, onReset }: AnalysisResultsProps) {
  const exportReport = () => {
    const report = {
      analysisDate: result.analysisDate,
      summary: {
        totalObjects: result.usageStats.totalObjects,
        totalLists: result.usageStats.totalLists,
        totalAttributes: result.usageStats.totalAttributes,
        totalRecommendations: result.recommendations.length,
        highPriorityRecommendations: result.recommendations.filter((r) => r.severity === 'high')
          .length,
      },
      recommendations: result.recommendations,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attio-workspace-analysis-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Analysis Results</h1>
          <p className="text-gray-600">
            Analysis completed on {new Date(result.analysisDate).toLocaleString()}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportReport}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition"
          >
            Export Report
          </button>
          <button
            onClick={onReset}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg transition"
          >
            New Analysis
          </button>
        </div>
      </div>

      <StatsOverview stats={result.usageStats} />

      <WorkspaceData data={result.workspaceData} />

      <RecommendationsList recommendations={result.recommendations} />
    </div>
  );
}
