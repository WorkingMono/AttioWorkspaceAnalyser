import axios from 'axios';
import {
  AnalysisResult,
  EmailTemplate,
  Sequence,
  SequenceContact,
  SequenceAnalytics,
} from './types';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const validateApiKey = async (apiKey: string): Promise<boolean> => {
  try {
    const response = await api.post('/validate', { apiKey });
    return response.data.valid;
  } catch (error) {
    console.error('API key validation error:', error);
    return false;
  }
};

export const analyzeWorkspace = async (apiKey: string): Promise<AnalysisResult> => {
  const response = await api.post<AnalysisResult>('/analyze', { apiKey });
  return response.data;
};

// Email Templates API

export const createTemplate = async (data: {
  name: string;
  subject: string;
  body: string;
}): Promise<EmailTemplate> => {
  const response = await api.post<EmailTemplate>('/templates', data);
  return response.data;
};

export const getAllTemplates = async (): Promise<EmailTemplate[]> => {
  const response = await api.get<EmailTemplate[]>('/templates');
  return response.data;
};

export const getTemplate = async (id: string): Promise<EmailTemplate> => {
  const response = await api.get<EmailTemplate>(`/templates/${id}`);
  return response.data;
};

export const updateTemplate = async (
  id: string,
  data: Partial<EmailTemplate>
): Promise<EmailTemplate> => {
  const response = await api.put<EmailTemplate>(`/templates/${id}`, data);
  return response.data;
};

export const deleteTemplate = async (id: string): Promise<void> => {
  await api.delete(`/templates/${id}`);
};

export const previewTemplate = async (
  id: string,
  sampleData: Record<string, any>
): Promise<{ subject: string; body: string }> => {
  const response = await api.post(`/templates/${id}/preview`, sampleData);
  return response.data;
};

// Sequences API

export const createSequence = async (data: {
  name: string;
  description?: string;
}): Promise<Sequence> => {
  const response = await api.post<Sequence>('/sequences', data);
  return response.data;
};

export const getAllSequences = async (): Promise<Sequence[]> => {
  const response = await api.get<Sequence[]>('/sequences');
  return response.data;
};

export const getSequence = async (id: string): Promise<Sequence> => {
  const response = await api.get<Sequence>(`/sequences/${id}`);
  return response.data;
};

export const updateSequence = async (
  id: string,
  data: Partial<Sequence>
): Promise<Sequence> => {
  const response = await api.put<Sequence>(`/sequences/${id}`, data);
  return response.data;
};

export const deleteSequence = async (id: string): Promise<void> => {
  await api.delete(`/sequences/${id}`);
};

export const activateSequence = async (id: string): Promise<Sequence> => {
  const response = await api.post<Sequence>(`/sequences/${id}/activate`);
  return response.data;
};

export const pauseSequence = async (id: string): Promise<Sequence> => {
  const response = await api.post<Sequence>(`/sequences/${id}/pause`);
  return response.data;
};

export const addSequenceStep = async (
  sequenceId: string,
  data: {
    emailTemplateId: string;
    delayDays: number;
    delayHours: number;
  }
): Promise<void> => {
  await api.post(`/sequences/${sequenceId}/steps`, data);
};

export const deleteSequenceStep = async (
  sequenceId: string,
  stepId: string
): Promise<void> => {
  await api.delete(`/sequences/${sequenceId}/steps/${stepId}`);
};

export const enrollContacts = async (
  sequenceId: string,
  data: {
    apiKey: string;
    attioRecordIds: string[];
    attioObjectType: string;
  }
): Promise<{ enrolled: number; contacts: SequenceContact[] }> => {
  const response = await api.post(`/sequences/${sequenceId}/enroll`, data);
  return response.data;
};

export const getSequenceContacts = async (
  sequenceId: string,
  status?: string
): Promise<SequenceContact[]> => {
  const params = status ? { status } : undefined;
  const response = await api.get<SequenceContact[]>(
    `/sequences/${sequenceId}/contacts`,
    { params }
  );
  return response.data;
};

export const exitContact = async (
  sequenceId: string,
  contactId: string,
  reason?: string
): Promise<SequenceContact> => {
  const response = await api.post<SequenceContact>(
    `/sequences/${sequenceId}/contacts/${contactId}/exit`,
    { reason }
  );
  return response.data;
};

export const pauseContact = async (
  sequenceId: string,
  contactId: string
): Promise<SequenceContact> => {
  const response = await api.post<SequenceContact>(
    `/sequences/${sequenceId}/contacts/${contactId}/pause`
  );
  return response.data;
};

export const resumeContact = async (
  sequenceId: string,
  contactId: string
): Promise<SequenceContact> => {
  const response = await api.post<SequenceContact>(
    `/sequences/${sequenceId}/contacts/${contactId}/resume`
  );
  return response.data;
};

export const sendNextEmail = async (
  sequenceId: string,
  contactId: string,
  apiKey: string
): Promise<void> => {
  await api.post(`/sequences/${sequenceId}/contacts/${contactId}/send`, {
    apiKey,
  });
};

export const getSequenceAnalytics = async (
  sequenceId: string
): Promise<SequenceAnalytics> => {
  const response = await api.get<SequenceAnalytics>(
    `/sequences/${sequenceId}/analytics`
  );
  return response.data;
};
