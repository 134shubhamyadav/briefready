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

  async getMlStatus() {
    return apiRequest(API_ENDPOINTS.mlStatus, {
      method: 'GET',
      timeoutMs: 10000,
      retryOnNetworkError: true,
    });
  },

  async trainMlModels({ epochs, learningRate, l2 } = {}) {
    return apiRequest(API_ENDPOINTS.mlTrain, {
      method: 'POST',
      body: { epochs, learningRate, l2 },
      timeoutMs: 25000,
    });
  },

  async predictMlText(text) {
    return apiRequest(API_ENDPOINTS.mlPredict, {
      method: 'POST',
      body: { text },
      timeoutMs: 10000,
    });
  },

  async predictTemplate(text) {
    return apiRequest(API_ENDPOINTS.mlPredictTemplate, {
      method: 'POST',
      body: { text },
      timeoutMs: 8000,
    });
  },

  async submitMlFeedback({ text, status, category }) {
    return apiRequest(API_ENDPOINTS.mlFeedback, {
      method: 'POST',
      body: { text, status, category },
      timeoutMs: 20000,
    });
  },

  async resetMlFeedback() {
    return apiRequest(API_ENDPOINTS.mlFeedback, {
      method: 'DELETE',
      timeoutMs: 20000,
    });
  },
};
