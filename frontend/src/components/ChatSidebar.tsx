import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Send, Bot, User, MessageSquare } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { createWebSocket } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  onClose: () => void;
}

/**
 * ChatSidebar Component.
 * 
 * Provides a real-time WebSocket interface for both general AI chat
 * and system-specific help queries.
 */
const ChatSidebar = ({ onClose }: Props) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const [chatType, setChatType] = useState<"general" | "system">("general");
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [chatType]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /**
   * Establishes a WebSocket connection based on the selected chat type.
   * Handles automatic reconnection on closure.
   */
  const connect = () => {
    wsRef.current?.close();

    const path = chatType === "general" ? "/chat/ws" : "/chat/system";
    const ws = createWebSocket(path);

    ws.onopen = () => {
      setConnected(true);
    };

    ws.onclose = () => {
      setConnected(false);
      setTimeout(connect, 2000); // reconnect
    };

    ws.onerror = () => {
      setConnected(false);
    };

    ws.onmessage = (event) => {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: event.data }
      ]);
    };

    wsRef.current = ws;
  };

  /**
   * Formats and sends a message to the active WebSocket.
   */
  const sendMessage = () => {
    if (!input.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    setMessages((prev) => [...prev, { role: "user", content: input }]);
    wsRef.current.send(
      JSON.stringify({
        message: input
      })
    );
    ;
    setInput("");
  };

  return (
    <motion.div
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", damping: 25, stiffness: 200 }}
      className="w-80 lg:w-96 border-l border-border bg-card flex flex-col h-[calc(100vh-4rem)] sticky top-16"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-accent" />
          <h3 className="font-display font-semibold text-foreground">AI Chat</h3>
          <div className={`h-2 w-2 rounded-full ${connected ? "bg-success" : "bg-destructive"}`} />
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Chat type toggle */}
      <div className="flex gap-1 p-2 border-b border-border">
        <Button
          variant={chatType === "general" ? "default" : "ghost"}
          size="sm"
          className="flex-1 text-xs"
          onClick={() => {
            setChatType("general");
            setMessages([]);
          }}
        >
          General
        </Button>
        <Button
          variant={chatType === "system" ? "default" : "ghost"}
          size="sm"
          className="flex-1 text-xs"
          onClick={() => {
            setChatType("system");
            setMessages([]);
          }}
        >
          Quillify Help
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <Bot className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              {chatType === "general"
                ? "Ask me anything"
                : "Ask about Quillify features"}
            </p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : ""}`}>
            {msg.role === "assistant" && (
              <div className="h-7 w-7 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                <Bot className="h-4 w-4 text-accent" />
              </div>
            )}
            <div
              className={`rounded-lg px-3 py-2 max-w-[80%] text-sm ${msg.role === "user"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-foreground"
                }`}
            >
              {msg.role === "assistant" ? (
                <div className="prose prose-sm max-w-none">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                msg.content
              )}
            </div>
            {msg.role === "user" && (
              <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <User className="h-4 w-4 text-primary" />
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={!connected}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </motion.div>
  );
};

export default ChatSidebar;
