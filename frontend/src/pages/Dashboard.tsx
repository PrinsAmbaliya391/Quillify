import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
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
  MessageCircle,
  X,
  AlertTriangle,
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

type DashboardView = "history" | "generate" | "view";

/**
 * Dashboard Page.
 * 
 * The main authenticated view providing history management, navigation to content generation,
 * and access to the AI chat sidebar.
 */
const Dashboard = () => {
  const { user, logout, isAuthenticated, isLoading, isSessionExpired } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const view = (searchParams.get("view") as DashboardView) || "history";
  const selectedUuid = searchParams.get("id");

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);

  const selectedItem = useMemo(() =>
    history.find(item => item.generations_uuid === selectedUuid) || null
    , [history, selectedUuid]);

  const setView = (newView: DashboardView, id?: string) => {
    const params: Record<string, string> = { view: newView };
    if (id) params.id = id;
    setSearchParams(params);
  };

  useEffect(() => {
    if (isLoading) return;

    // If session is expired, we stay on page to show the overlay
    if (isSessionExpired) return;

    if (!isAuthenticated) {
      navigate("/");
      return;
    }
    fetchHistory();
  }, [isAuthenticated, isLoading, navigate, isSessionExpired]);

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
      setLoadingHistory(false);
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
      if (selectedUuid === uuid) {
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
            <span className="text-sm text-muted-foreground hidden sm:inline">{user?.email}</span>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Content */}
        <main className="flex-1 container max-w-6xl mx-auto px-4 py-8 overflow-y-auto">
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

                {loadingHistory ? (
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
                        onClick={() => setView("view", item.generations_uuid)}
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

        {/* Session Expired Overlay */}
        <AnimatePresence>
          {isSessionExpired && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-sm p-6"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="max-w-md w-full bg-card border border-border rounded-2xl p-8 shadow-2xl text-center"
              >
                <div className="h-16 w-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <AlertTriangle className="h-8 w-8 text-destructive" />
                </div>
                <h2 className="font-display font-bold text-2xl text-foreground mb-2">Session Expired</h2>
                <p className="text-muted-foreground mb-8">
                  Your security token has expired. To keep your data safe, please log in again to continue.
                </p>
                <Button
                  className="w-full h-12 text-base font-semibold"
                  onClick={() => {
                    navigate("/login", { replace: true, state: { tokenExpired: true } });
                    setTimeout(() => logout(), 0);
                  }}
                >
                  Return to Login
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat Sidebar Overlay */}
        <AnimatePresence>
          {chatOpen && (
            <ChatSidebar onClose={() => setChatOpen(false)} />
          )}
        </AnimatePresence>

        {/* Floating Chat Button */}
        <Button
          onClick={() => setChatOpen(!chatOpen)}
          className="fixed bottom-6 right-6 h-16 w-16 rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.2)] z-50 p-0 overflow-hidden group border-2 border-background bg-gradient-to-tr from-primary to-primary/80 hover:scale-105 transition-all duration-300"
          size="icon"
        >
          <motion.div
            initial={false}
            animate={{ rotate: chatOpen ? 90 : 0 }}
            className="flex items-center justify-center w-full h-full"
          >
            {chatOpen ? (
              <X className="h-10 w-10" />
            ) : (
              <MessageCircle className="h-10 w-10" />
            )}
          </motion.div>

          <motion.div
            className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity"
            initial={false}
          />
        </Button>
      </div>
    </div>
  );
};

export default Dashboard;
