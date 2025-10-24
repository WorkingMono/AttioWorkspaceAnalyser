import { useState } from 'react';
import { ApiKeyForm } from './components/ApiKeyForm';
import { AnalysisResults } from './components/AnalysisResults';
import { SequencesPage } from './pages/SequencesPage';
import { SequenceDetailPage } from './pages/SequenceDetailPage';
import { TemplatesPage } from './pages/TemplatesPage';
import { analyzeWorkspace } from './api';
import { AnalysisResult } from './types';

type Page = 'home' | 'analyzer' | 'sequences' | 'sequence-detail' | 'templates';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [apiKey, setApiKey] = useState<string>('');
  const [selectedSequenceId, setSelectedSequenceId] = useState<string>('');

  // Analyzer state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleAnalyze = async (key: string) => {
    setLoading(true);
    setError(null);
    setApiKey(key);

    try {
      const analysisResult = await analyzeWorkspace(key);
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

  const handleSequenceSelect = (id: string) => {
    setSelectedSequenceId(id);
    setCurrentPage('sequence-detail');
  };

  const renderContent = () => {
    switch (currentPage) {
      case 'home':
        return (
          <>
            <ApiKeyForm onSubmit={(key) => {
              setApiKey(key);
              setCurrentPage('sequences');
            }} loading={false} />
            <div className="max-w-2xl mx-auto mt-8">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h2 className="text-xl font-semibold mb-4 text-gray-900">
                  What would you like to do?
                </h2>
                <div className="space-y-3">
                  <button
                    onClick={() => apiKey && setCurrentPage('sequences')}
                    disabled={!apiKey}
                    className="w-full text-left p-4 border-2 border-gray-200 rounded-lg hover:border-attio-purple hover:bg-purple-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <h3 className="font-semibold text-gray-900">Email Sequences</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      Create and manage automated email sequences with Attio data
                    </p>
                  </button>
                  <button
                    onClick={() => apiKey && setCurrentPage('templates')}
                    disabled={!apiKey}
                    className="w-full text-left p-4 border-2 border-gray-200 rounded-lg hover:border-attio-purple hover:bg-purple-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <h3 className="font-semibold text-gray-900">Email Templates</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      Manage email templates with merge fields
                    </p>
                  </button>
                  <button
                    onClick={() => apiKey && setCurrentPage('analyzer')}
                    disabled={!apiKey}
                    className="w-full text-left p-4 border-2 border-gray-200 rounded-lg hover:border-attio-purple hover:bg-purple-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <h3 className="font-semibold text-gray-900">Workspace Analyzer</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      Analyze your Attio workspace for cleanup opportunities
                    </p>
                  </button>
                </div>
              </div>
            </div>
          </>
        );

      case 'analyzer':
        if (result) {
          return <AnalysisResults result={result} onReset={handleReset} />;
        }
        return (
          <>
            <button
              onClick={() => setCurrentPage('home')}
              className="mb-4 text-attio-purple hover:underline"
            >
              ← Back to Home
            </button>
            <div className="max-w-2xl mx-auto">
              <h1 className="text-3xl font-bold text-gray-900 mb-6 text-center">
                Workspace Analyzer
              </h1>
              <div className="bg-white rounded-lg shadow-lg p-6">
                <button
                  onClick={() => handleAnalyze(apiKey)}
                  disabled={loading}
                  className="w-full bg-attio-purple text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  {loading ? 'Analyzing...' : 'Start Analysis'}
                </button>
              </div>
            </div>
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
        );

      case 'sequences':
        return (
          <>
            <button
              onClick={() => setCurrentPage('home')}
              className="mb-4 text-attio-purple hover:underline"
            >
              ← Back to Home
            </button>
            <SequencesPage apiKey={apiKey} onSequenceSelect={handleSequenceSelect} />
          </>
        );

      case 'sequence-detail':
        return (
          <SequenceDetailPage
            sequenceId={selectedSequenceId}
            apiKey={apiKey}
            onBack={() => setCurrentPage('sequences')}
          />
        );

      case 'templates':
        return (
          <>
            <button
              onClick={() => setCurrentPage('home')}
              className="mb-4 text-attio-purple hover:underline"
            >
              ← Back to Home
            </button>
            <TemplatesPage />
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1
            onClick={() => setCurrentPage('home')}
            className="text-4xl font-bold text-gray-900 mb-2 cursor-pointer hover:text-attio-purple transition-colors"
          >
            Attio Tools
          </h1>
          <p className="text-gray-600">
            Email Sequences & Workspace Analysis
          </p>
        </div>
        {renderContent()}
      </div>
    </div>
  );
}

export default App;
