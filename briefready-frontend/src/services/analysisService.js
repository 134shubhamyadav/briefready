import { API_ENDPOINTS } from '../constants/config';
import { apiRequest } from './apiClient';

/**
 * Input extraction & analysis service layer backed by the Express API:
 *  - PDF uploads extract via pdf-parse (in memory)
 *  - DOCX uploads extract via mammoth (in memory)
 *  - Analysis routes explicitly to Gemini AI ('gemini') or Built-in Rule Engine ('rules')
 */
export const analysisService = {
  async getHealth() {
    return apiRequest(API_ENDPOINTS.health, {
      method: 'GET',
      timeoutMs: 8000,
    });
  },

  async extractTextFromFile(file) {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest(API_ENDPOINTS.extractDocument, {
      method: 'POST',
      body: formData,
      timeoutMs: 30000,
    });
  },

  async analyzeRequest(
    { sourceText, title, clientName, inputType = 'text', fileName = null, mode = 'rules' },
    onStageChange
  ) {
    const stages = ['validate', 'extract', 'detect', 'questions'];
    let stageIdx = 0;
    onStageChange?.(stages[0]);
    const interval = setInterval(() => {
      stageIdx = Math.min(stageIdx + 1, stages.length - 1);
      onStageChange?.(stages[stageIdx]);
    }, mode === 'gemini' ? 900 : 280);

    try {
      return await apiRequest(API_ENDPOINTS.analyzeRequest, {
        method: 'POST',
        body: { sourceText, title, clientName, inputType, fileName, mode },
        timeoutMs: 45000,
      });
    } finally {
      clearInterval(interval);
    }
  },
};
