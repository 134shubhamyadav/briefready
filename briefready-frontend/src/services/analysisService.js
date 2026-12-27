import { API_ENDPOINTS, APP_CONFIG } from '../constants/config';
import { apiRequest, simulateDelay } from './apiClient';
import { MOCK_EXTRACTED_DOC_PREVIEWS } from './mockData';
import { runMockAnalysis } from './mockEngine';

/**
 * Input extraction & AI analysis service layer.
 * In production mode:
 *  - PDF uploads route to FastAPI + PyMuPDF
 *  - DOCX uploads route to FastAPI + python-docx
 *  - Analysis routes to FastAPI + Google Gemini API
 */
export const analysisService = {
  async extractTextFromFile(file, fileType) {
    if (!APP_CONFIG.useMockApi) {
      const formData = new FormData();
      formData.append('file', file);
      return apiRequest(API_ENDPOINTS.extractDocument, {
        method: 'POST',
        body: formData,
        timeoutMs: 30000,
      });
    }

    await simulateDelay(550);
    return {
      text: MOCK_EXTRACTED_DOC_PREVIEWS[fileType] || MOCK_EXTRACTED_DOC_PREVIEWS.pdf,
      fileName: file.name,
      fileType,
      parser: fileType === 'pdf' ? 'PyMuPDF (Simulated Preview)' : 'python-docx (Simulated Preview)',
      isSimulated: true,
      note: 'Demo Mode: Actual PDF/DOCX text extraction runs via FastAPI once connected. You can review or edit this preview text before analyzing.',
    };
  },

  async analyzeRequest({ sourceText, title, clientName, inputType = 'text', fileName = null }, onStageChange) {
    if (!APP_CONFIG.useMockApi) {
      onStageChange?.('extract');
      return apiRequest(API_ENDPOINTS.analyzeRequest, {
        method: 'POST',
        body: { sourceText, title, clientName, inputType, fileName },
        timeoutMs: 30000,
      });
    }

    const stages = ['validate', 'extract', 'detect', 'questions'];
    for (const stage of stages) {
      onStageChange?.(stage);
      await simulateDelay(Math.max(220, Math.round(APP_CONFIG.mockDelayMs * 0.75)));
    }

    return runMockAnalysis({
      sourceText,
      title,
      clientName,
      inputType,
      fileName,
    });
  },
};
