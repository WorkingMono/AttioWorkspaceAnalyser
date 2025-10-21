import axios from 'axios';
import { AnalysisResult } from './types';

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
