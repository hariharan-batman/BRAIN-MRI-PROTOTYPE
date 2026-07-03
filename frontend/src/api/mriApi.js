import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";
const ASSET_BASE_URL = import.meta.env.VITE_ASSET_BASE_URL || "";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
});

export const uploadScan = async (file, onProgress) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (event) => {
      if (!event.total) {
        return;
      }
      const percent = Math.round((event.loaded * 100) / event.total);
      onProgress?.(percent);
    },
  });

  return response.data;
};

export const processScan = async (scanId) => {
  const response = await api.post(`/process/${scanId}`);
  return response.data;
};

export const getResults = async (scanId) => {
  const response = await api.get(`/results/${scanId}`);
  return response.data;
};

export const downloadReport = (scanId) => {
  window.open(`${API_BASE_URL}/report/${scanId}`, "_blank", "noopener,noreferrer");
};

export const toAssetUrl = (path) => {
  if (!path) {
    return null;
  }

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  if (!ASSET_BASE_URL) {
    return path;
  }

  return `${ASSET_BASE_URL}${path}`;
};
