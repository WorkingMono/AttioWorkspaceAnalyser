import { useState } from 'react';

interface ApiKeyFormProps {
  onSubmit: (apiKey: string) => void;
  loading: boolean;
}

export function ApiKeyForm({ onSubmit, loading }: ApiKeyFormProps) {
  const [apiKey, setApiKey] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (apiKey.trim()) {
      onSubmit(apiKey.trim());
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Attio Workspace Analyzer
          </h1>
          <p className="text-gray-600">
            Analyze your Attio workspace and get actionable cleanup recommendations
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700 mb-2">
              Attio API Key
            </label>
            <input
              type="password"
              id="apiKey"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your Attio API key"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-attio-purple focus:border-transparent outline-none transition"
              required
              disabled={loading}
            />
            <p className="mt-2 text-sm text-gray-500">
              Your API key is only used for this analysis and is not stored.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || !apiKey.trim()}
            className="w-full bg-attio-purple hover:bg-attio-purple-dark text-white font-semibold py-3 px-6 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Analyzing Workspace...' : 'Analyze Workspace'}
          </button>
        </form>

        <div className="mt-8 p-4 bg-blue-50 rounded-lg">
          <h3 className="font-semibold text-blue-900 mb-2">How to get your API key:</h3>
          <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
            <li>Go to your Attio workspace settings</li>
            <li>Navigate to "Developers" or "API"</li>
            <li>Create a new API key with read permissions</li>
            <li>Copy and paste it above</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
