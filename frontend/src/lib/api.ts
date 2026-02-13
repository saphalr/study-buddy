// ============================================
// API Client for Study Buddy Backend
// ============================================
// 
// This file contains all API types and placeholder functions.
// You need to implement the actual API calls using your preferred method
// (fetch, axios, etc.)
//
const BASE_URL = "http://127.0.0.1:8000/api";
// ============================================

// -------------------- TYPES --------------------

export interface Document {
  id: string;
  title: string;
  file: string;
  status: "pending" | "processing" | "completed" | "failed";
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  created_at: string;
  updated_at: string;
}

export interface ChatResponse {
  session_id: string;
  user_message: Message;
  assistant_message: Message;
}

export interface IndexStats {
  index_exists: boolean;
  storage_dir: string;
  num_documents: number;
}

// -------------------- DOCUMENTS API --------------------

export const documentsApi = {
  /**
   * GET /api/documents/
   * Fetches all uploaded documents
   */
  getAll: async (): Promise<Document[]> => {
    const response = await fetch(`${BASE_URL}/documents/`);
    if (!response.ok) {
      throw new Error(`Failed to fetch documents: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * POST /api/documents/
   * Uploads one or more files
   */
  upload: async (files: FileList, title: string): Promise<Document[]> => {
    // TODO: Implement API call
    // Example with fetch:
    const formData = new FormData();
    formData.append("title", title);
    Array.from(files).forEach((file) => formData.append("file", file));
    const response = await fetch(`${BASE_URL}/documents/`, {
      method: "POST",
      body: formData,
    });
    if (!response.ok) {
      throw new Error(`Failed to upload documents: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * DELETE /api/documents/{id}/
   * Deletes a single document by ID
   */
  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${BASE_URL}/documents/${id}/`, {
      method: "DELETE",
    });
    if (!response.ok) {
      throw new Error(`Failed to delete document: ${response.statusText}`);
    }
  },

  /**
   * DELETE /api/documents/delete_all/
   * Deletes all documents and resets the RAG index
   * @returns Promise<{ message: string, deleted_count: number }>
   */
  deleteAll: async (): Promise<{ message: string; deleted_count: number }> => {
    
    const response = await fetch(`${BASE_URL}/documents/delete_all/`, {
    method: "DELETE",
    });
    if (!response.ok) {
      throw new Error(`Failed to delete all documents: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * GET /api/documents/debug_index/
   * Gets the current status of the RAG index (for debugging)
   */
  getIndexStats: async (): Promise<IndexStats> => {
    const response = await fetch(`${BASE_URL}/documents/debug_index/`);
    if (!response.ok) {
      throw new Error(`Failed to fetch index stats: ${response.statusText}`);
    }
    return response.json();
  },
};

// -------------------- CHAT API --------------------

export const chatApi = {
  /**
   * GET /api/chat/sessions/
   * Fetches all chat sessions
   */
  getSessions: async (): Promise<ChatSession[]> => {
    const response = await fetch(`${BASE_URL}/chat/sessions/`);
    if (!response.ok) {
      throw new Error(`Failed to fetch chat sessions: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * GET /api/chat/sessions/{id}/
   * Fetches a single chat session with all its messages
   */
  getSession: async (id: string): Promise<ChatSession> => {
    const response = await fetch(`${BASE_URL}/chat/sessions/${id}/`);
    if (!response.ok) {
      throw new Error(`Failed to fetch chat session: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * POST /api/chat/sessions/send_message/
   * Sends a message and gets an AI response
   */
  sendMessage: async (message: string, sessionId?: string): Promise<ChatResponse> => {
    const response = await fetch(`${BASE_URL}/chat/sessions/send_message/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        message, 
        session_id: sessionId 
      }),
    });
    
    if (!response.ok) {
      throw new Error(`Failed to send message: ${response.statusText}`);
    }
    return response.json();
  },

  /**
   * DELETE /api/chat/sessions/{id}/
   * Deletes a chat session
   */
  deleteSession: async (id: string): Promise<void> => {
    const response = await fetch(`${BASE_URL}/chat/sessions/${id}/`, {
      method: "DELETE",
    });
    if (!response.ok) {
      throw new Error(`Failed to delete chat session: ${response.statusText}`);
    }
  },
};
