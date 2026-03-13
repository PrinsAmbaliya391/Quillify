import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import {
  Pencil,
  RefreshCw,
  Wand2,
  Save,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface HistoryItem {
  generations_uuid: string;
  topic: string;
  word_count: number;
  tone: string;
  language: string;
  created_at: string;
  content: string[];
  status: string[];
}

interface Props {
  item: HistoryItem;
  onUpdate: () => void;
}

/**
 * ContentViewer Component.
 * 
 * Displays a specific generation record with support for version navigation,
 * manual editing, AI refinement, and regeneration.
 */
const ContentViewer = ({ item, onUpdate }: Props) => {
  const [versionIndex, setVersionIndex] = useState(item.content.length - 1);

  useEffect(() => {
    setVersionIndex(item.content.length - 1);
  }, [item.generations_uuid, item.content.length]);
  const [editing, setEditing] = useState(false);
  const [editedText, setEditedText] = useState("");
  const [refining, setRefining] = useState(false);
  const [refineChange, setRefineChange] = useState("");
  const [refineDisliked, setRefineDisliked] = useState("");
  const [loading, setLoading] = useState(false);

  const currentContent = item.content[versionIndex] || "";
  const currentStatus = item.status[versionIndex] || "";

  const handleSaveEdit = async () => {
    setLoading(true);
    try {
      await apiFetch("/content/update", {
        method: "POST",
        body: {
          generations_uuid: item.generations_uuid,
          updated_text: editedText,
        },
      });
      toast.success("Content updated");
      setEditing(false);
      onUpdate();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefine = async () => {
    setLoading(true);
    try {
      await apiFetch("/content/refine", {
        method: "POST",
        body: {
          generations_uuid: item.generations_uuid,
          user_change: refineChange,
          disliked_part: refineDisliked,
        },
      });
      toast.success("Content refined");
      setRefining(false);
      onUpdate();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async () => {
    setLoading(true);
    try {
      await apiFetch("/content/regenerate", {
        method: "POST",
        body: { generations_uuid: item.generations_uuid },
      });
      toast.success("Content regenerated");
      onUpdate();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const statusColors: Record<string, string> = {
    generate: "bg-accent/10 text-accent",
    update: "bg-primary/10 text-primary",
    refine: "bg-emerald-500/10 text-emerald-500",
    regenerate: "bg-secondary text-secondary-foreground",
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground mb-1">{item.topic}</h2>
          <div className="flex flex-wrap gap-2">
            <span className="text-xs px-2 py-1 rounded-full bg-accent/10 text-accent font-medium">
              {item.tone}
            </span>
            <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
              {item.word_count} words
            </span>
            <span className="text-xs flex items-center gap-1 text-muted-foreground ml-2">
              <Clock className="h-3 w-3" />
              {new Date(item.created_at).toLocaleDateString()}
            </span>
          </div>
        </div>

        {/* Top Action Buttons */}
        {!editing && !refining && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => {
                setEditedText(currentContent);
                setEditing(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => setRefining(true)}>
              <Wand2 className="h-3.5 w-3.5" />
              Refine
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleRegenerate}
              disabled={loading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {loading ? "Regenerating..." : "Regenerate"}
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr,240px] gap-6 items-start">
        {/* Main content area */}
        <div className="space-y-6">
          {/* Refine panel */}
          <AnimatePresence>
            {refining && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="glass-card rounded-lg p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-foreground">Refine Content</h3>
                  <Button variant="ghost" size="sm" onClick={() => setRefining(false)}>Close</Button>
                </div>
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm">What would you like to change?</Label>
                    <Textarea
                      value={refineChange}
                      onChange={(e) => setRefineChange(e.target.value)}
                      placeholder="Make the introduction more impactful"
                      rows={2}
                      className="bg-background"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">What part didn't you like?</Label>
                    <Textarea
                      value={refineDisliked}
                      onChange={(e) => setRefineDisliked(e.target.value)}
                      placeholder="The opening paragraph felt generic"
                      rows={2}
                      className="bg-background"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleRefine} disabled={loading} className="gap-2">
                    <Wand2 className="h-4 w-4" />
                    {loading ? "Refining..." : "Refine"}
                  </Button>
                  <Button variant="outline" onClick={() => setRefining(false)}>
                    Cancel
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="glass-card rounded-lg p-6 min-h-[400px]">
            {editing ? (
              <div className="space-y-4">
                <Textarea
                  value={editedText}
                  onChange={(e) => setEditedText(e.target.value)}
                  rows={20}
                  className="font-body leading-relaxed bg-background"
                />
                <div className="flex gap-2">
                  <Button onClick={handleSaveEdit} disabled={loading} className="gap-2">
                    <Save className="h-4 w-4" />
                    {loading ? "Saving..." : "Save"}
                  </Button>
                  <Button variant="outline" onClick={() => setEditing(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="prose prose-sm max-w-none text-foreground font-body leading-relaxed whitespace-pre-wrap">
                {currentContent}
              </div>
            )}
          </div>
        </div>

        {/* Vertical Sidebar for version navigation */}
        <aside className="space-y-3">
          <div className="flex items-center gap-2 px-1 text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            <Clock className="h-4 w-4" />
            History
          </div>
          <div className="glass-card rounded-lg p-2 max-h-[600px] overflow-y-auto space-y-1">
            {item.content.map((_, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setVersionIndex(idx);
                  setEditing(false);
                  setRefining(false);
                }}
                className={`w-full text-left p-3 rounded-md transition-all flex flex-col gap-1 ${
                  versionIndex === idx 
                    ? "bg-accent/10 border border-accent/20" 
                    : "hover:bg-muted border border-transparent"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-semibold ${versionIndex === idx ? "text-accent" : "text-foreground"}`}>
                    Version {idx + 1}
                  </span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full uppercase font-bold tracking-tighter ${statusColors[item.status[idx]] || "bg-muted text-muted-foreground"}`}>
                    {item.status[idx]}
                  </span>
                </div>
                {versionIndex === idx && (
                  <span className="text-[10px] text-accent font-medium">Currently viewing</span>
                )}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground px-1">
            Click a version to view its content or revert back to it.
          </p>
        </aside>
      </div>
    </div>
  );
};

export default ContentViewer;
