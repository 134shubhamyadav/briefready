import { API_ENDPOINTS } from '../constants/config';
import { apiRequest } from './apiClient';

/**
 * Input extraction & analysis service layer backed by the Express API:
 *  - Priority 1 (default, free, zero setup): Built-in Engine ('rules')
 *  - Priority 2 (unified AI with automatic fallback): Smart AI ('ai')
 */
export const analysisService = {
  async getHealth() {
    return apiRequest(API_ENDPOINTS.health, {
      method: 'GET',
      timeoutMs: 8000,
      retryOnNetworkError: true,
    });
  },

  async extractTextFromFile(file) {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest(API_ENDPOINTS.extractDocument, {
      method: 'POST',
      body: formData,
      timeoutMs: 35000,
      retryOnNetworkError: true,
    });
  },

  async analyzeRequest(
    {
      sourceText,
      title,
      clientName,
      inputType = 'text',
      fileName = null,
      mode = 'rules',
      templateId = 'general',
    },
    onStageChange
  ) {
    const stages = ['validate', 'extract', 'detect', 'questions'];
    let stageIdx = 0;
    onStageChange?.(stages[0]);
    const interval = setInterval(() => {
      stageIdx = Math.min(stageIdx + 1, stages.length - 1);
      onStageChange?.(stages[stageIdx]);
    }, mode === 'rules' ? 240 : 850);

    try {
      return await apiRequest(API_ENDPOINTS.analyzeRequest, {
        method: 'POST',
        body: { sourceText, title, clientName, inputType, fileName, mode, templateId },
        timeoutMs: 45000,
      });
    } finally {
      clearInterval(interval);
    }
  },

  async matchClientReplies({ replyText, questions, mode = 'rules' }) {
    return apiRequest(API_ENDPOINTS.matchReplies, {
      method: 'POST',
      body: { replyText, questions, mode },
      timeoutMs: 30000,
    });
  },
};
