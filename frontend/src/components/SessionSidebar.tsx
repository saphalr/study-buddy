"use client";

import { motion } from "framer-motion";
import { Plus, MessageSquare, Trash2 } from "lucide-react";
import { ChatSession } from "@/lib/api";

interface SessionSidebarProps {
  sessions: ChatSession[];
  activeSessionId?: string;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string) => void;
}

export default function SessionSidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
}: SessionSidebarProps) {
  return (
    <div className="flex flex-col h-full p-4">
      <button
        onClick={onNewChat}
        className="flex items-center gap-2 px-4 py-2.5 mb-6 text-sm font-medium text-primary bg-secondary hover:bg-secondary/80 rounded-lg transition-colors w-full justify-center"
      >
        <Plus className="w-4 h-4" />
        New Chat
      </button>

      <div className="flex-1 overflow-y-auto space-y-1">
        {sessions.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-sm text-muted-foreground">No chats yet.</p>
          </div>
        ) : (
          sessions.map((session) => (
            <div
              key={session.id}
              onClick={() => onSelectSession(session.id)}
              className={`
                group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer text-sm transition-colors
                ${
                  activeSessionId === session.id
                    ? "bg-secondary text-primary font-medium"
                    : "text-muted-foreground hover:text-primary hover:bg-secondary/50"
                }
              `}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span className="truncate">{session.title}</span>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteSession(session.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
