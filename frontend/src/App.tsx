import { useState } from 'react';
import { ApiKeyForm } from './components/ApiKeyForm';
import { AnalysisResults } from './components/AnalysisResults';
import { analyzeWorkspace } from './api';
import { AnalysisResult } from './types';

function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleAnalyze = async (apiKey: string) => {
    setLoading(true);
    setError(null);

    try {
      const analysisResult = await analyzeWorkspace(apiKey);
      setResult(analysisResult);
    } catch (err: any) {
      console.error('Analysis error:', err);
      if (err.response?.status === 401) {
        setError('Invalid API key. Please check your API key and try again.');
      } else if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError('Failed to analyze workspace. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 py-12 px-4">
      {result ? (
        <AnalysisResults result={result} onReset={handleReset} />
      ) : (
        <>
          <ApiKeyForm onSubmit={handleAnalyze} loading={loading} />

          {loading && (
            <div className="max-w-2xl mx-auto mt-8">
              <div className="bg-white rounded-lg shadow-lg p-8">
                <div className="flex items-center justify-center mb-4">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-attio-purple"></div>
                </div>
                <p className="text-center text-gray-700 font-medium">
                  Analyzing your Attio workspace...
                </p>
                <p className="text-center text-gray-500 text-sm mt-2">
                  This may take a moment depending on your workspace size.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="max-w-2xl mx-auto mt-8">
              <div className="bg-red-50 border-2 border-red-200 rounded-lg p-6">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <span className="text-2xl">⚠️</span>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-semibold text-red-900">Error</h3>
                    <p className="text-red-700 mt-1">{error}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
