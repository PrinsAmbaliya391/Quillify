import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Feather,
  Plus,
  Clock,
  FileText,
  Trash2,
  LogOut,
  MessageSquare,
} from "lucide-react";
import GenerateContent from "@/components/GenerateContent";
import ContentViewer from "@/components/ContentViewer";
import ChatSidebar from "@/components/ChatSidebar";

interface HistoryItem {
  id: number;
  generations_uuid: string;
  topic: string;
  word_count: number;
  tone: string;
  language: string;
  created_at: string;
  updated_at: string;
  content: string[];
  status: string[];
}

/**
 * Dashboard Page.
 * 
 * The main authenticated view providing history management, navigation to content generation,
 * and access to the AI chat sidebar.
 */
const Dashboard = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"history" | "generate" | "view">("history");
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    fetchHistory();
  }, [isAuthenticated]);

  /**
   * Fetches the content generation history for the current user.
   */
  const fetchHistory = async () => {
    try {
      const data = await apiFetch("/content/history");
      setHistory(data.history || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setHistory((prev) => prev); // Ensure state triggers if needed
      setLoading(false);
    }
  };

  /**
   * Deletes a specific generation record.
   * 
   * @param uuid - The unique identifier of the content to delete.
   */
  const handleDelete = async (uuid: string) => {
    try {
      await apiFetch(`/content/delete/${uuid}`, { method: "DELETE" });
      toast.success("Content deleted");
      setHistory((h) => h.filter((item) => item.generations_uuid !== uuid));
      if (selectedItem?.generations_uuid === uuid) {
        setSelectedItem(null);
        setView("history");
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleGenerated = () => {
    fetchHistory();
    setView("history");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card/60 backdrop-blur-sm sticky top-0 z-40">
        <div className="container flex items-center justify-between h-16 px-4 mx-auto max-w-6xl">
          <div className="flex items-center gap-2">
            <Feather className="h-6 w-6 text-accent" />
            <span className="font-display text-xl font-bold text-foreground">Quillify</span>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setChatOpen(!chatOpen)}
              className="relative"
            >
              <MessageSquare className="h-5 w-5" />
            </Button>
            <span className="text-sm text-muted-foreground hidden sm:inline">{user?.email}</span>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Main Content */}
        <main className="flex-1 container max-w-6xl mx-auto px-4 py-8">
          <AnimatePresence mode="wait">
            {view === "history" && (
              <motion.div
                key="history"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h1 className="font-display text-3xl font-bold text-foreground">Your Content</h1>
                    <p className="text-muted-foreground mt-1">
                      {history.length} generation{history.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <Button onClick={() => setView("generate")} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Generate
                  </Button>
                </div>

                {loading ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="glass-card rounded-lg p-6 animate-pulse h-40" />
                    ))}
                  </div>
                ) : history.length === 0 ? (
                  <div className="text-center py-20">
                    <FileText className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
                    <h2 className="font-display text-xl text-foreground mb-2">No content yet</h2>
                    <p className="text-muted-foreground mb-6">
                      Upload a document and generate your first piece of content
                    </p>
                    <Button onClick={() => setView("generate")}>Get Started</Button>
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {history.map((item) => (
                      <motion.div
                        key={item.generations_uuid}
                        className="glass-card rounded-lg p-6 cursor-pointer hover:shadow-md transition-shadow group"
                        onClick={() => {
                          setSelectedItem(item);
                          setView("view");
                        }}
                        whileHover={{ y: -2 }}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <h3 className="font-display text-lg font-semibold text-foreground line-clamp-2 flex-1">
                            {item.topic}
                          </h3>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(item.generations_uuid);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-2 mb-3">
                          <span className="text-xs px-2 py-1 rounded-full bg-accent/10 text-accent font-medium">
                            {item.tone}
                          </span>
                          <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
                            {item.word_count} words
                          </span>
                          <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
                            {item.language}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {new Date(item.created_at).toLocaleDateString()}
                          <span className="ml-2">{item.content.length} version{item.content.length !== 1 ? "s" : ""}</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {view === "generate" && (
              <motion.div
                key="generate"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <Button
                  variant="ghost"
                  onClick={() => setView("history")}
                  className="mb-4"
                >
                  ← Back to history
                </Button>
                <GenerateContent onGenerated={handleGenerated} />
              </motion.div>
            )}

            {view === "view" && selectedItem && (
              <motion.div
                key="view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <Button
                  variant="ghost"
                  onClick={() => setView("history")}
                  className="mb-4"
                >
                  ← Back to history
                </Button>
                <ContentViewer item={selectedItem} onUpdate={fetchHistory} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Chat Sidebar */}
        <AnimatePresence>
          {chatOpen && (
            <ChatSidebar onClose={() => setChatOpen(false)} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Dashboard;
