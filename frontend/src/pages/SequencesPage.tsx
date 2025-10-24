import { useState, useEffect } from 'react';
import { Sequence } from '../types';
import {
  getAllSequences,
  createSequence,
  deleteSequence,
  activateSequence,
  pauseSequence,
} from '../api';

interface SequencesPageProps {
  apiKey: string;
  onSequenceSelect: (id: string) => void;
}

export function SequencesPage({ apiKey: _apiKey, onSequenceSelect }: SequencesPageProps) {
  const [sequences, setSequences] = useState<Sequence[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newSequenceName, setNewSequenceName] = useState('');
  const [newSequenceDesc, setNewSequenceDesc] = useState('');

  useEffect(() => {
    loadSequences();
  }, []);

  const loadSequences = async () => {
    try {
      setLoading(true);
      const data = await getAllSequences();
      setSequences(data);
    } catch (error) {
      console.error('Failed to load sequences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSequence = async () => {
    if (!newSequenceName.trim()) return;

    try {
      await createSequence({
        name: newSequenceName,
        description: newSequenceDesc,
      });
      setNewSequenceName('');
      setNewSequenceDesc('');
      setShowCreateForm(false);
      await loadSequences();
    } catch (error) {
      console.error('Failed to create sequence:', error);
      alert('Failed to create sequence');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this sequence?')) return;

    try {
      await deleteSequence(id);
      await loadSequences();
    } catch (error: any) {
      console.error('Failed to delete sequence:', error);
      alert(error.response?.data?.error || 'Failed to delete sequence');
    }
  };

  const handleActivate = async (id: string) => {
    try {
      await activateSequence(id);
      await loadSequences();
    } catch (error: any) {
      console.error('Failed to activate sequence:', error);
      alert(error.response?.data?.error || 'Failed to activate sequence');
    }
  };

  const handlePause = async (id: string) => {
    try {
      await pauseSequence(id);
      await loadSequences();
    } catch (error: any) {
      console.error('Failed to pause sequence:', error);
      alert(error.response?.data?.error || 'Failed to pause sequence');
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      draft: 'bg-gray-200 text-gray-800',
      active: 'bg-green-200 text-green-800',
      paused: 'bg-yellow-200 text-yellow-800',
      completed: 'bg-blue-200 text-blue-800',
    };
    return colors[status as keyof typeof colors] || colors.draft;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="text-attio-purple">Loading sequences...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Email Sequences</h1>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-attio-purple text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
        >
          Create New Sequence
        </button>
      </div>

      {showCreateForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6 border border-gray-200">
          <h2 className="text-xl font-semibold mb-4">Create New Sequence</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sequence Name
              </label>
              <input
                type="text"
                value={newSequenceName}
                onChange={(e) => setNewSequenceName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-attio-purple focus:border-transparent"
                placeholder="e.g., Welcome Series"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description (Optional)
              </label>
              <textarea
                value={newSequenceDesc}
                onChange={(e) => setNewSequenceDesc(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-attio-purple focus:border-transparent"
                rows={3}
                placeholder="Describe the purpose of this sequence..."
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCreateSequence}
                className="bg-attio-purple text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
              >
                Create Sequence
              </button>
              <button
                onClick={() => {
                  setShowCreateForm(false);
                  setNewSequenceName('');
                  setNewSequenceDesc('');
                }}
                className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {sequences.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <p className="text-gray-600 mb-4">No sequences created yet.</p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="text-attio-purple hover:underline"
          >
            Create your first sequence
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          {sequences.map((sequence) => (
            <div
              key={sequence.id}
              className="bg-white p-6 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-semibold text-gray-900">
                      {sequence.name}
                    </h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(
                        sequence.status
                      )}`}
                    >
                      {sequence.status}
                    </span>
                  </div>
                  {sequence.description && (
                    <p className="text-gray-600 mb-3">{sequence.description}</p>
                  )}
                  <div className="text-sm text-gray-500">
                    Created {new Date(sequence.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  {sequence.status === 'draft' && (
                    <button
                      onClick={() => handleActivate(sequence.id)}
                      className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm"
                    >
                      Activate
                    </button>
                  )}
                  {sequence.status === 'active' && (
                    <button
                      onClick={() => handlePause(sequence.id)}
                      className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 text-sm"
                    >
                      Pause
                    </button>
                  )}
                  {sequence.status === 'paused' && (
                    <button
                      onClick={() => handleActivate(sequence.id)}
                      className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm"
                    >
                      Resume
                    </button>
                  )}
                  <button
                    onClick={() => onSequenceSelect(sequence.id)}
                    className="px-3 py-1 bg-attio-purple text-white rounded hover:bg-purple-700 text-sm"
                  >
                    Manage
                  </button>
                  <button
                    onClick={() => handleDelete(sequence.id)}
                    className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
