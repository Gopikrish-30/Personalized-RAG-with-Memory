import axios from "axios";

const API_BASE_URL = "/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Memory/User endpoints
export const initUser = (data) => api.post("/memory/init-user", data);

export const updatePreferences = (userId, preferences) =>
  api.post(`/memory/${userId}/preferences`, preferences);

export const getPreferences = (userId) => api.get(`/memory/${userId}/preferences`);

export const getInteractionHistory = (userId, limit = 10) =>
  api.get(`/memory/${userId}/history?limit=${limit}`);

export const getLearningProgress = (userId) => api.get(`/memory/${userId}/progress`);

export const updateLearningProgress = (userId, data) =>
  api.post(`/memory/${userId}/progress`, data);

// Document endpoints
export const uploadDocument = (userId, file) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("userId", userId);

  return api.post("/documents/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const getUserDocuments = (userId) => api.get(`/documents/${userId}`);

export const deleteDocument = (userId, documentId) =>
  api.delete(`/documents/${userId}/${documentId}`);

// RAG endpoints
export const queryRAG = (userId, query, feedback) =>
  api.post("/rag/query", { userId, query, feedback });

export const batchQuery = (userId, queries) => api.post("/rag/batch-query", { userId, queries });

// Metrics endpoints
export const getMetricsDashboard = (userId) => api.get(`/metrics/${userId}/dashboard`);

export const getRetrievalAccuracy = (userId) => api.get(`/metrics/${userId}/retrieval-accuracy`);

export const getProgressRate = (userId) => api.get(`/metrics/${userId}/progress-rate`);

export const getEngagement = (userId) => api.get(`/metrics/${userId}/engagement`);

export const getResponseQuality = (userId, limit = 100) =>
  api.get(`/metrics/${userId}/quality?limit=${limit}`);

export const getAllMetrics = (userId, limit = 100) =>
  api.get(`/metrics/${userId}/all?limit=${limit}`);

export const recordMetric = (userId, metricType, value) =>
  api.post(`/metrics/${userId}/record`, { metricType, value });

export default api;
