"use client";

import { useState, useRef, useEffect } from "react";
import {
  BookOpen,
  MessageSquare,
  Folder,
  Menu,
  PanelLeftClose,
  PanelLeft,
  Loader2,
  Sparkles,
} from "lucide-react";
import ChatMessage from "@/components/ChatMessage";
import ChatInput from "@/components/ChatInput";
import FileUpload from "@/components/FileUpload";
import DocumentList from "@/components/DocumentList";
import SessionSidebar from "@/components/SessionSidebar";
import { Message, ChatSession, chatApi } from "@/lib/api";

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<"chat" | "library">("chat");
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | undefined>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newMessageId, setNewMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [refreshDocKey, setRefreshDocKey] = useState(0);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const data = await chatApi.getSessions();
        setSessions(data);
      } catch (err) {
        console.error("Failed to fetch sessions:", err);
      }
    };
    fetchSessions();
  }, []);

  useEffect(() => {
    const fetchMessages = async () => {
      if (!activeSessionId) {
        setMessages([]);
        return;
      }
      try {
        const session = await chatApi.getSession(activeSessionId);
        setMessages(session.messages);
      } catch (err) {
        console.error("Failed to fetch messages:", err);
      }
    };
    fetchMessages();
  }, [activeSessionId]);

  const handleSendMessage = async (content: string) => {
    const tempUserMessage: Message = {
      id: `temp-${Date.now()}`,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMessage]);
    setIsLoading(true);
    setNewMessageId(null);

    try {
      const response = await chatApi.sendMessage(content, activeSessionId);
      if (!activeSessionId) {
        setActiveSessionId(response.session_id);
        const newSessions = await chatApi.getSessions();
        setSessions(newSessions);
      }
      setNewMessageId(response.assistant_message.id);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempUserMessage.id),
        response.user_message,
        response.assistant_message,
      ]);
    } catch (err) {
      console.error("Failed to send message:", err);
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMessage.id));
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    setActiveSessionId(undefined);
    setMessages([]);
  };

  const handleDeleteSession = async (id: string) => {
    try {
      await chatApi.deleteSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSessionId === id) handleNewChat();
    } catch (err) {
      console.error("Failed to delete session:", err);
    }
  };

  return (
    <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-30 bg-muted/30 border-r border-border transform transition-all duration-300 ease-in-out
          ${
            sidebarOpen
              ? "translate-x-0 w-72"
              : "-translate-x-full lg:translate-x-0 lg:w-0 lg:border-none lg:overflow-hidden"
          }
        `}
      >
        <div className="flex flex-col h-full w-72">
          {/* Header */}
          <div className="h-14 flex items-center px-4 border-b border-border">
            <div className="flex items-center gap-2 font-semibold">
              <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <span>Study Buddy</span>
            </div>
          </div>

          {/* Tabs */}
          <div className="p-4 pb-0">
            <div className="flex p-1 bg-secondary/50 rounded-lg border border-border">
              <button
                onClick={() => setActiveTab("chat")}
                className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-all ${
                  activeTab === "chat"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                Chats
              </button>
              <button
                onClick={() => setActiveTab("library")}
                className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-all ${
                  activeTab === "library"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Folder className="w-4 h-4" />
                Library
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === "chat" ? (
              <SessionSidebar
                sessions={sessions}
                activeSessionId={activeSessionId}
                onSelectSession={setActiveSessionId}
                onNewChat={handleNewChat}
                onDeleteSession={handleDeleteSession}
              />
            ) : (
              <div className="h-full flex flex-col p-4 overflow-y-auto">
                <div className="mb-6">
                  <h3 className="text-xs font-medium mb-3 text-muted-foreground uppercase tracking-wider">
                    Upload
                  </h3>
                  <FileUpload
                    onUploadComplete={() => setRefreshDocKey((k) => k + 1)}
                  />
                </div>
                <div>
                  <h3 className="text-xs font-medium mb-3 text-muted-foreground uppercase tracking-wider">
                    Documents
                  </h3>
                  <DocumentList key={refreshDocKey} />
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-14 flex items-center justify-between px-4 border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 -ml-2 text-muted-foreground hover:text-foreground rounded-md hover:bg-secondary/50 lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hidden lg:flex p-2 -ml-2 text-muted-foreground hover:text-foreground rounded-md hover:bg-secondary/50"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-5 h-5" />
              ) : (
                <PanelLeft className="w-5 h-5" />
              )}
            </button>
            <h1 className="font-medium truncate">
              {activeSessionId
                ? sessions.find((s) => s.id === activeSessionId)?.title ||
                  "Conversation"
                : "New Session"}
            </h1>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 scroll-smooth">
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-6">
                <div className="w-16 h-16 rounded-2xl bg-secondary/50 flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-primary" />
                </div>
                <div className="max-w-md space-y-2">
                  <h2 className="text-2xl font-semibold tracking-tight">
                    Welcome to Study Buddy
                  </h2>
                  <p className="text-muted-foreground">
                    Upload your documents in the library and start a
                    conversation to learn faster.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    isNew={message.id === newMessageId}
                  />
                ))}
                {isLoading && (
                  <div className="flex items-center gap-2 text-muted-foreground text-sm py-4">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Thinking...</span>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>
        </div>

        {/* Input */}
        <div className="p-4 border-t border-border bg-background">
          <div className="max-w-3xl mx-auto">
            <ChatInput onSend={handleSendMessage} disabled={isLoading} />
          </div>
        </div>
      </main>
    </div>
  );
}
