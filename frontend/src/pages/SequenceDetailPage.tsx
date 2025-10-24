import { useState, useEffect } from 'react';
import { Sequence, EmailTemplate, SequenceContact, SequenceAnalytics } from '../types';
import {
  getSequence,
  getAllTemplates,
  addSequenceStep,
  enrollContacts,
  getSequenceContacts,
  getSequenceAnalytics,
  exitContact,
  sendNextEmail,
} from '../api';

interface SequenceDetailPageProps {
  sequenceId: string;
  apiKey: string;
  onBack: () => void;
}

export function SequenceDetailPage({ sequenceId, apiKey, onBack }: SequenceDetailPageProps) {
  const [sequence, setSequence] = useState<Sequence | null>(null);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [contacts, setContacts] = useState<SequenceContact[]>([]);
  const [analytics, setAnalytics] = useState<SequenceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'steps' | 'contacts' | 'analytics'>('steps');

  // Add step form
  const [showAddStep, setShowAddStep] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [delayDays, setDelayDays] = useState(0);
  const [delayHours, setDelayHours] = useState(0);

  // Enroll contacts form
  const [showEnrollForm, setShowEnrollForm] = useState(false);
  const [recordIds, setRecordIds] = useState('');
  const [objectType, setObjectType] = useState('people');

  useEffect(() => {
    loadData();
  }, [sequenceId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [seqData, templatesData, contactsData, analyticsData] = await Promise.all([
        getSequence(sequenceId),
        getAllTemplates(),
        getSequenceContacts(sequenceId),
        getSequenceAnalytics(sequenceId),
      ]);
      setSequence(seqData);
      setTemplates(templatesData);
      setContacts(contactsData);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Failed to load sequence data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddStep = async () => {
    if (!selectedTemplateId) return;

    try {
      await addSequenceStep(sequenceId, {
        emailTemplateId: selectedTemplateId,
        delayDays,
        delayHours,
      });
      setShowAddStep(false);
      setSelectedTemplateId('');
      setDelayDays(0);
      setDelayHours(0);
      await loadData();
    } catch (error) {
      console.error('Failed to add step:', error);
      alert('Failed to add step');
    }
  };

  const handleEnrollContacts = async () => {
    const ids = recordIds.split('\n').map(id => id.trim()).filter(id => id);
    if (ids.length === 0) return;

    try {
      await enrollContacts(sequenceId, {
        apiKey,
        attioRecordIds: ids,
        attioObjectType: objectType,
      });
      setShowEnrollForm(false);
      setRecordIds('');
      await loadData();
      alert(`Enrolled ${ids.length} contacts`);
    } catch (error: any) {
      console.error('Failed to enroll contacts:', error);
      alert(error.response?.data?.error || 'Failed to enroll contacts');
    }
  };

  const handleExitContact = async (contactId: string) => {
    if (!confirm('Remove this contact from the sequence?')) return;

    try {
      await exitContact(sequenceId, contactId, 'Manual removal');
      await loadData();
    } catch (error) {
      console.error('Failed to exit contact:', error);
      alert('Failed to remove contact');
    }
  };

  const handleSendEmail = async (contactId: string) => {
    try {
      await sendNextEmail(sequenceId, contactId, apiKey);
      alert('Email sent!');
      await loadData();
    } catch (error: any) {
      console.error('Failed to send email:', error);
      alert(error.response?.data?.error || 'Failed to send email');
    }
  };

  if (loading || !sequence) {
    return <div className="flex justify-center items-center py-12">Loading...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto">
      <button
        onClick={onBack}
        className="mb-4 text-attio-purple hover:underline"
      >
        ← Back to Sequences
      </button>

      <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{sequence.name}</h1>
        {sequence.description && (
          <p className="text-gray-600">{sequence.description}</p>
        )}
        <div className="mt-4 flex gap-4 text-sm">
          <span className="text-gray-600">Status: <strong>{sequence.status}</strong></span>
          <span className="text-gray-600">Steps: <strong>{sequence.steps?.length || 0}</strong></span>
        </div>
      </div>

      <div className="mb-6">
        <div className="flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setTab('steps')}
            className={`px-4 py-2 font-medium ${
              tab === 'steps'
                ? 'border-b-2 border-attio-purple text-attio-purple'
                : 'text-gray-600'
            }`}
          >
            Steps
          </button>
          <button
            onClick={() => setTab('contacts')}
            className={`px-4 py-2 font-medium ${
              tab === 'contacts'
                ? 'border-b-2 border-attio-purple text-attio-purple'
                : 'text-gray-600'
            }`}
          >
            Contacts ({contacts.length})
          </button>
          <button
            onClick={() => setTab('analytics')}
            className={`px-4 py-2 font-medium ${
              tab === 'analytics'
                ? 'border-b-2 border-attio-purple text-attio-purple'
                : 'text-gray-600'
            }`}
          >
            Analytics
          </button>
        </div>
      </div>

      {tab === 'steps' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Sequence Steps</h2>
            <button
              onClick={() => setShowAddStep(true)}
              className="bg-attio-purple text-white px-4 py-2 rounded-lg hover:bg-purple-700"
            >
              Add Step
            </button>
          </div>

          {showAddStep && (
            <div className="bg-white p-6 rounded-lg shadow-md mb-6 border border-gray-200">
              <h3 className="text-lg font-semibold mb-4">Add Email Step</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Template
                  </label>
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select a template...</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Delay (Days)
                    </label>
                    <input
                      type="number"
                      value={delayDays}
                      onChange={(e) => setDelayDays(parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      min="0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Delay (Hours)
                    </label>
                    <input
                      type="number"
                      value={delayHours}
                      onChange={(e) => setDelayHours(parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      min="0"
                      max="23"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleAddStep}
                    className="bg-attio-purple text-white px-4 py-2 rounded-lg hover:bg-purple-700"
                  >
                    Add Step
                  </button>
                  <button
                    onClick={() => setShowAddStep(false)}
                    className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {!sequence.steps || sequence.steps.length === 0 ? (
            <div className="bg-white p-8 rounded-lg shadow-md text-center text-gray-600">
              No steps added yet. Click "Add Step" to get started.
            </div>
          ) : (
            <div className="space-y-4">
              {sequence.steps.map((step, index) => (
                <div key={step.id} className="bg-white p-4 rounded-lg shadow-md border border-gray-200">
                  <div className="flex items-start gap-4">
                    <div className="bg-attio-purple text-white rounded-full w-8 h-8 flex items-center justify-center font-semibold flex-shrink-0">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{step.template?.name}</h4>
                      <p className="text-sm text-gray-600 mt-1">
                        Subject: {step.template?.subject}
                      </p>
                      <p className="text-sm text-gray-500 mt-2">
                        Delay: {step.delayDays > 0 && `${step.delayDays} day${step.delayDays !== 1 ? 's' : ''}`}
                        {step.delayDays > 0 && step.delayHours > 0 && ', '}
                        {step.delayHours > 0 && `${step.delayHours} hour${step.delayHours !== 1 ? 's' : ''}`}
                        {step.delayDays === 0 && step.delayHours === 0 && 'Immediate'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'contacts' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Enrolled Contacts</h2>
            <button
              onClick={() => setShowEnrollForm(true)}
              className="bg-attio-purple text-white px-4 py-2 rounded-lg hover:bg-purple-700"
            >
              Enroll Contacts
            </button>
          </div>

          {showEnrollForm && (
            <div className="bg-white p-6 rounded-lg shadow-md mb-6 border border-gray-200">
              <h3 className="text-lg font-semibold mb-4">Enroll Contacts</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Object Type
                  </label>
                  <select
                    value={objectType}
                    onChange={(e) => setObjectType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="people">People</option>
                    <option value="companies">Companies</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Record IDs (one per line)
                  </label>
                  <textarea
                    value={recordIds}
                    onChange={(e) => setRecordIds(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                    rows={5}
                    placeholder="paste record IDs here..."
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleEnrollContacts}
                    className="bg-attio-purple text-white px-4 py-2 rounded-lg hover:bg-purple-700"
                  >
                    Enroll
                  </button>
                  <button
                    onClick={() => setShowEnrollForm(false)}
                    className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {contacts.length === 0 ? (
            <div className="bg-white p-8 rounded-lg shadow-md text-center text-gray-600">
              No contacts enrolled yet.
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Record ID
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Current Step
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Enrolled
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {contacts.map((contact) => (
                    <tr key={contact.id}>
                      <td className="px-4 py-3 text-sm text-gray-900 font-mono">
                        {contact.attioRecordId.slice(0, 12)}...
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          contact.status === 'active' ? 'bg-green-100 text-green-800' :
                          contact.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                          contact.status === 'exited' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {contact.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        Step {contact.currentStep + 1}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {new Date(contact.enrolledAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {contact.status === 'active' && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleSendEmail(contact.id)}
                              className="text-blue-600 hover:underline text-xs"
                            >
                              Send Now
                            </button>
                            <button
                              onClick={() => handleExitContact(contact.id)}
                              className="text-red-600 hover:underline text-xs"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'analytics' && analytics && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-sm text-gray-600">Total Enrolled</div>
            <div className="text-3xl font-bold text-gray-900">{analytics.totalEnrolled}</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-sm text-gray-600">Active</div>
            <div className="text-3xl font-bold text-green-600">{analytics.activeContacts}</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-sm text-gray-600">Completed</div>
            <div className="text-3xl font-bold text-blue-600">{analytics.completedContacts}</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-sm text-gray-600">Emails Sent</div>
            <div className="text-3xl font-bold text-gray-900">{analytics.totalEmailsSent}</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-sm text-gray-600">Open Rate</div>
            <div className="text-3xl font-bold text-purple-600">{analytics.openRate.toFixed(1)}%</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-sm text-gray-600">Reply Rate</div>
            <div className="text-3xl font-bold text-attio-purple">{analytics.replyRate.toFixed(1)}%</div>
          </div>
        </div>
      )}
    </div>
  );
}
