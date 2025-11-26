"use client";

import { useState, useEffect } from "react";
import {
  FileText,
  Trash2,
  Loader2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { Document, documentsApi } from "@/lib/api";

interface DocumentListProps {
  onRefresh?: () => void;
}

export default function DocumentList({ onRefresh }: DocumentListProps) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const docs = await documentsApi.getAll();
      setDocuments(docs);
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  useEffect(() => {
    if (onRefresh) {
      fetchDocuments();
    }
  }, [onRefresh]);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      await documentsApi.delete(id);
      setDocuments((prev) => prev.filter((doc) => doc.id !== id));
    } catch (err) {
      console.error("Failed to delete document:", err);
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="text-center py-8 text-sm text-muted-foreground">
        No documents uploaded.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {documents.map((doc) => (
        <div
          key={doc.id}
          className="flex items-center justify-between p-3 bg-card border border-border rounded-lg group"
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="p-2 bg-secondary rounded-md">
              <FileText className="w-4 h-4 text-foreground" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{doc.title}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(doc.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {doc.status === "completed" && (
              <CheckCircle className="w-4 h-4 text-green-500" />
            )}
            {doc.status === "processing" && (
              <Loader2 className="w-4 h-4 animate-spin text-yellow-500" />
            )}
            {doc.status === "failed" && (
              <AlertCircle className="w-4 h-4 text-red-500" />
            )}

            <button
              onClick={() => handleDelete(doc.id)}
              disabled={deleting === doc.id}
              className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-secondary rounded-md transition-colors opacity-0 group-hover:opacity-100"
            >
              {deleting === doc.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
