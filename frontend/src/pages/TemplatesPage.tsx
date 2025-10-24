import { useState, useEffect } from 'react';
import { EmailTemplate } from '../types';
import { getAllTemplates, createTemplate, deleteTemplate } from '../api';

export function TemplatesPage() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const data = await getAllTemplates();
      setTemplates(data);
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!name.trim() || !subject.trim() || !body.trim()) {
      alert('Please fill in all fields');
      return;
    }

    try {
      await createTemplate({ name, subject, body });
      setName('');
      setSubject('');
      setBody('');
      setShowCreateForm(false);
      await loadTemplates();
    } catch (error) {
      console.error('Failed to create template:', error);
      alert('Failed to create template');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      await deleteTemplate(id);
      await loadTemplates();
    } catch (error: any) {
      console.error('Failed to delete template:', error);
      alert(error.response?.data?.error || 'Failed to delete template');
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center py-12">Loading...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Email Templates</h1>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-attio-purple text-white px-4 py-2 rounded-lg hover:bg-purple-700"
        >
          Create Template
        </button>
      </div>

      {showCreateForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6 border border-gray-200">
          <h2 className="text-xl font-semibold mb-4">Create Email Template</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Template Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-attio-purple"
                placeholder="e.g., Welcome Email"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Subject Line
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-attio-purple"
                placeholder="Use {{fieldName}} for merge fields"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Body (HTML)
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-attio-purple font-mono text-sm"
                rows={10}
                placeholder="<p>Hi {{first_name}},</p><p>Welcome to our product!</p>"
              />
              <p className="text-sm text-gray-500 mt-1">
                Use double curly braces for merge fields: {'{{field_name}}'}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCreate}
                className="bg-attio-purple text-white px-4 py-2 rounded-lg hover:bg-purple-700"
              >
                Create Template
              </button>
              <button
                onClick={() => {
                  setShowCreateForm(false);
                  setName('');
                  setSubject('');
                  setBody('');
                }}
                className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {templates.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <p className="text-gray-600 mb-4">No templates created yet.</p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="text-attio-purple hover:underline"
          >
            Create your first template
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          {templates.map((template) => (
            <div
              key={template.id}
              className="bg-white p-6 rounded-lg shadow-md border border-gray-200"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {template.name}
                  </h3>
                  <div className="text-sm text-gray-600 mb-2">
                    <strong>Subject:</strong> {template.subject}
                  </div>
                  <div className="text-sm text-gray-500 bg-gray-50 p-3 rounded border border-gray-200 font-mono overflow-auto max-h-40">
                    {template.body}
                  </div>
                  {template.mergeFields && template.mergeFields.length > 0 && (
                    <div className="mt-3 text-sm">
                      <span className="text-gray-600">Merge fields: </span>
                      <span className="text-attio-purple">
                        {template.mergeFields.map(f => f.label).join(', ')}
                      </span>
                    </div>
                  )}
                  <div className="text-xs text-gray-500 mt-2">
                    Created {new Date(template.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(template.id)}
                  className="ml-4 px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
