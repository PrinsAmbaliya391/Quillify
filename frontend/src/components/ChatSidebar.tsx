import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Send, Sparkles, User, MessageSquare, Plus } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { createWebSocket, apiFetch } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  onClose: () => void;
}

function generateUUID() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0,
      v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * ChatSidebar Component.
 * 
 * Provides a real-time WebSocket interface for both general AI chat
 * and system-specific help queries.
 */
const ChatSidebar = ({ onClose }: Props) => {
  const [view, setView] = useState<"chat" | "history">("chat");
  const [sessions, setSessions] = useState<any[]>([]);
  
  const [generalMessages, setGeneralMessages] = useState<Message[]>([]);
  const [systemMessages, setSystemMessages] = useState<Message[]>([]);
  const [generalSessionId, setGeneralSessionId] = useState(generateUUID());
  const [systemSessionId, setSystemSessionId] = useState(generateUUID());
  
  const [loadedSessionId, setLoadedSessionId] = useState<string | null>(null);
  const [loadedMessages, setLoadedMessages] = useState<Message[]>([]);

  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const [chatType, setChatType] = useState<"general" | "system">("general");
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isMounted = useRef(true);

  // Computed state for the current view
  const isLoadedHistory = loadedSessionId !== null;
  const currentMessages = isLoadedHistory ? loadedMessages : (chatType === "general" ? generalMessages : systemMessages);
  const currentSessionId = isLoadedHistory ? loadedSessionId : (chatType === "general" ? generalSessionId : systemSessionId);


  // Fetch sessions on mount
  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const data = await apiFetch("/chat/sessions");
      setSessions(data);
    } catch (err) {
      console.error("Failed to fetch sessions:", err);
    }
  };

  const loadHistory = async (sessionId: string) => {
    try {
      const history = await apiFetch(`/chat/history/${sessionId}`);
      setLoadedMessages(history);
      setLoadedSessionId(sessionId);
      setView("chat");
    } catch (err) {
      console.error("Failed to load history:", err);
    }
  };

  const startNewChat = () => {
    setLoadedSessionId(null);
    setLoadedMessages([]);
    setGeneralMessages([]);
    setGeneralSessionId(generateUUID());
    setSystemMessages([]);
    setSystemSessionId(generateUUID());
    setView("chat");
  };

  useEffect(() => {
    isMounted.current = true;
    connect();
    return () => {
      isMounted.current = false;
      wsRef.current?.close();
    };
  }, [chatType, loadedSessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages]);

  const connect = () => {
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
    }

    let path = chatType === "general" ? "/chat/ws" : "/chat/system";
    if (isLoadedHistory) {
      path = `/chat/continue/${loadedSessionId}`;
    } else {
      path += `?session=${currentSessionId}`;
    }
    
    const ws = createWebSocket(path);

    ws.onopen = () => setConnected(true);
    ws.onclose = (event) => {
      if (!isMounted.current) return;
      setConnected(false);
      if (event.code === 4001 || !localStorage.getItem("access_token")) {
        window.dispatchEvent(new CustomEvent("auth:unauthorized"));
        return;
      }
      setTimeout(() => isMounted.current && connect(), 5000);
    };
    ws.onerror = () => setConnected(false);
    ws.onmessage = (event) => {
      const newMessage = { role: "assistant" as const, content: event.data };
      if (isLoadedHistory) {
        setLoadedMessages((prev) => [...prev, newMessage]);
      } else if (chatType === "general") {
        setGeneralMessages((prev) => [...prev, newMessage]);
      } else {
        setSystemMessages((prev) => [...prev, newMessage]);
      }
      fetchSessions();
    };


    wsRef.current = ws;
  };

  const sendMessage = () => {
    if (!input.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    const newMessage = { role: "user" as const, content: input };
    if (isLoadedHistory) {
      setLoadedMessages((prev) => [...prev, newMessage]);
    } else if (chatType === "general") {
      setGeneralMessages((prev) => [...prev, newMessage]);
    } else {
      setSystemMessages((prev) => [...prev, newMessage]);
    }
    wsRef.current.send(JSON.stringify({ message: input }));
    setInput("");
  };


  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 20 }}
      transition={{ duration: 0.2 }}
      className="fixed bottom-24 right-6 w-[400px] h-[600px] max-h-[80vh] border border-white/20 dark:border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.12)] bg-card/95 backdrop-blur-xl rounded-2xl flex flex-col z-50 overflow-hidden ring-1 ring-border/50"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border/50 bg-background/40 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <div className="flex flex-col">
            <h3 className="font-display font-bold text-foreground leading-none">AI Assistant</h3>
            <div className="flex items-center gap-1.5 mt-1">
              <span className={`relative flex h-2 w-2`}>
                {connected && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${connected ? 'bg-green-500' : 'bg-red-500'}`}></span>
              </span>
              <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">
                {connected ? 'Online' : 'Reconnecting...'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {view === "chat" && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1 border-dashed"
              onClick={startNewChat}
            >
              <Plus className="h-3.5 w-3.5" />
              New Chat
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 text-xs gap-1"
            onClick={() => setView(view === "chat" ? "history" : "chat")}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            {view === "chat" ? "History" : "Back"}
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {view === "chat" ? (
        <>
          {/* Chat type toggle */}
          <div className="flex gap-1 px-4 py-2 border-b border-border/50 bg-gradient-to-b from-background/40 to-transparent">
            <Button
              variant={chatType === "general" ? "secondary" : "ghost"}
              size="sm"
              className={`flex-1 text-xs h-8 rounded-full transition-all ${chatType === "general" ? "shadow-sm" : ""}`}
              onClick={() => setChatType("general")}
            >
              General
            </Button>
            <Button
              variant={chatType === "system" ? "secondary" : "ghost"}
              size="sm"
              className={`flex-1 text-xs h-8 rounded-full transition-all ${chatType === "system" ? "shadow-sm" : ""}`}
              onClick={() => setChatType("system")}
            >
              Help Center
            </Button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {currentMessages.length === 0 && (
              <div className="text-center py-12">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="h-6 w-6 text-primary" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  How can I help you today?
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {chatType === "general" ? "Start a conversation on any topic" : "Get help with Quillify features"}
                </p>
              </div>
            )}
            {currentMessages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : ""}`}>
                {msg.role === "assistant" && (
                  <div className="h-7 w-7 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                    <Sparkles className="h-3.5 w-3.5 text-accent" />
                  </div>
                )}
                <div
                  className={`px-4 py-2.5 max-w-[82%] text-sm leading-relaxed shadow-sm ${
                    msg.role === "user"
                      ? "bg-gradient-to-tr from-primary to-primary/90 text-primary-foreground rounded-2xl rounded-tr-sm"
                      : "bg-card border border-border/50 text-foreground rounded-2xl rounded-tl-sm"
                  }`}
                >
                  {msg.role === "assistant" ? (
                    <div className="prose prose-sm max-w-none dark:prose-invert">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 bg-background/40 backdrop-blur-md border-t border-border/50">
            <form
              className="flex gap-2 items-end relative"
              onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Talk to AI..."
                className="flex-1 min-h-[48px] bg-card/80 border border-border/50 focus-visible:ring-1 focus-visible:ring-primary focus-visible:bg-card rounded-2xl pl-4 pr-12 shadow-sm transition-all"
              />
              <Button 
                type="submit" 
                size="icon" 
                className={`absolute right-1 bottom-1 h-10 w-10 shrink-0 rounded-xl transition-all duration-300 ${!input.trim() ? "opacity-50 blur-[1px] grayscale" : "shadow-md hover:scale-105"}`} 
                disabled={!connected || !input.trim()}
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </>
      ) : (
        /* History View */
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <Button 
            variant="outline" 
            className="w-full justify-start gap-2 mb-4 h-11 border-dashed"
            onClick={startNewChat}
          >
            <Sparkles className="h-4 w-4 text-primary" />
            New Chat
          </Button>
          
          <div className="px-2 pb-2">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3 px-1">Recent Chats</h4>
            {sessions.length === 0 ? (
              <p className="text-xs text-center text-muted-foreground py-10 italic">No previous chats found</p>
            ) : (
              sessions.map((s) => (
                <button
                  key={s.session}
                  onClick={() => loadHistory(s.session)}
                  className={`w-full text-left p-3 rounded-xl hover:bg-muted transition-colors border border-transparent ${loadedSessionId === s.session ? "bg-muted border-border" : ""}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-accent/5 flex items-center justify-center shrink-0">
                      <MessageSquare className="h-4 w-4 text-accent" />
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-sm font-medium truncate text-foreground">
                        {s.status === "system_content" ? "Help Inquiry" : "AI Conversation"}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {new Date(s.created_at).toLocaleDateString()} at {new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default ChatSidebar;
