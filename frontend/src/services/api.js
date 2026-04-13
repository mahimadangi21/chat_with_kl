import axios from "axios";

const BASE_URL = "http://localhost:8000";

// Create a reusable axios instance with defaults
const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 60000, // 60 seconds for RAG operations
  headers: {
    // Let axios handle Content-Type automatically (especially for FormData)
  },
});

// Response interceptor for global error logging
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("[API] Request failed:", {
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });
    return Promise.reject(error);
  }
);

/**
 * Upload a document (PDF or TXT) to the backend for indexing.
 * @param {File} file - The file object to upload.
 * @returns {Promise<{success: boolean, data: any, error: string|null}>}
 */
export async function uploadDocument(file) {
  try {
    console.log("[API] Uploading document:", file.name, "Size:", file.size);
    const formData = new FormData();
    formData.append("file", file);

    const response = await apiClient.post("/api/ingest", formData, {
      onUploadProgress: (progressEvent) => {
        const percent = Math.round(
          (progressEvent.loaded * 100) / (progressEvent.total || 1)
        );
        console.log(`[API] Upload progress: ${percent}%`);
      },
    });

    console.log("[API] Upload successful:", response.data);
    return response.data;
  } catch (error) {
    const errMsg =
      error.response?.data?.error ||
      error.response?.data?.detail ||
      error.message ||
      "Upload failed. Please try again.";
    console.error("[API] uploadDocument error:", errMsg);
    return { success: false, data: null, error: errMsg };
  }
}

/**
 * Send a chat message and retrieve the RAG-powered response.
 * @param {string} message - User's question.
 * @param {string} sessionId - Unique session UUID.
 * @param {string} language - Language preference: "en" | "hi" | "hinglish".
 * @returns {Promise<{success: boolean, data: any, error: string|null}>}
 */
export async function sendMessage(message, sessionId, language = "en") {
  try {
    console.log("[API] Sending message:", { sessionId, language, message: message.slice(0, 80) });

    const response = await apiClient.post("/api/chat", {
      message,
      session_id: sessionId,
      language,
    });

    console.log("[API] Chat response received:", {
      answer: response.data?.data?.answer?.slice(0, 80),
      sources: response.data?.data?.sources,
    });
    return response.data;
  } catch (error) {
    const errMsg =
      error.response?.data?.error ||
      error.response?.data?.detail ||
      error.message ||
      "Failed to get a response. Please try again.";
    console.error("[API] sendMessage error:", errMsg);
    return { success: false, data: null, error: errMsg };
  }
}

/**
 * Fetch the full chat history for a session.
 * @param {string} sessionId - The session UUID.
 * @returns {Promise<{success: boolean, data: any, error: string|null}>}
 */
export async function getChatHistory(sessionId) {
  try {
    console.log("[API] Fetching history for session:", sessionId);
    const response = await apiClient.get(`/api/history/${sessionId}`);
    console.log("[API] History fetched:", response.data?.data?.length, "messages");
    return response.data;
  } catch (error) {
    const errMsg =
      error.response?.data?.error ||
      error.message ||
      "Failed to fetch chat history.";
    console.error("[API] getChatHistory error:", errMsg);
    return { success: false, data: null, error: errMsg };
  }
}

/**
 * Check if the backend is running and healthy.
 * @returns {Promise<boolean>}
 */
export async function checkHealth() {
  try {
    const response = await apiClient.get("/api/health");
    return response.data?.data?.status === "healthy";
  } catch {
    return false;
  }
}
