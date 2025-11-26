"use client";

import { useState, useRef } from "react";
import { Upload, X, FileText, Loader2, CheckCircle } from "lucide-react";
import { documentsApi } from "@/lib/api";

interface FileUploadProps {
  onUploadComplete: () => void;
}

export default function FileUpload({ onUploadComplete }: FileUploadProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<
    "idle" | "uploading" | "success" | "error"
  >("idle");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) return;

    setStatus("uploading");
    try {
      const dataTransfer = new DataTransfer();
      files.forEach((file) => dataTransfer.items.add(file));
      await documentsApi.upload(dataTransfer.files, "Uploaded Document");
      setStatus("success");
      setTimeout(() => {
        setFiles([]);
        setStatus("idle");
        onUploadComplete();
      }, 1500);
    } catch (err) {
      console.error(err);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  };

  return (
    <div className="p-4 border border-dashed border-border rounded-lg bg-secondary/20">
      <div className="text-center">
        <div className="flex justify-center mb-3">
          <div className="p-3 bg-background rounded-full shadow-sm">
            <Upload className="w-5 h-5 text-muted-foreground" />
          </div>
        </div>
        <h3 className="text-sm font-medium mb-1">Upload Documents</h3>
        <p className="text-xs text-muted-foreground mb-4">PDF, TXT, DOCX, MD</p>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".txt,.pdf,.docx,.md"
          onChange={handleFileSelect}
          className="hidden"
        />

        <button
          onClick={() => inputRef.current?.click()}
          className="text-xs font-medium px-4 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity"
        >
          Select Files
        </button>
      </div>

      {files.length > 0 && (
        <div className="mt-4 space-y-2">
          {files.map((file, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-2 bg-background rounded border border-border text-xs"
            >
              <span className="truncate max-w-[150px]">{file.name}</span>
              <button
                onClick={() => setFiles((f) => f.filter((_, i) => i !== index))}
              >
                <X className="w-3 h-3 text-muted-foreground hover:text-destructive" />
              </button>
            </div>
          ))}

          <button
            onClick={handleSubmit}
            disabled={status === "uploading"}
            className="w-full mt-2 py-2 text-xs font-medium bg-secondary hover:bg-secondary/80 rounded-md transition-colors flex items-center justify-center gap-2"
          >
            {status === "uploading" && (
              <Loader2 className="w-3 h-3 animate-spin" />
            )}
            {status === "success" && (
              <CheckCircle className="w-3 h-3 text-green-500" />
            )}
            {status === "idle"
              ? "Upload All"
              : status === "uploading"
              ? "Uploading..."
              : "Done"}
          </button>
        </div>
      )}
    </div>
  );
}
