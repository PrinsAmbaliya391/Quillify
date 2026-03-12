import { useState } from "react";
import { motion } from "framer-motion";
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
  const [editing, setEditing] = useState(false);
  const [editedText, setEditedText] = useState("");
  const [refining, setRefining] = useState(false);
  const [refineChange, setRefineChange] = useState("");
  const [refineDisliked, setRefineDisliked] = useState("");
  const [loading, setLoading] = useState(false);

  const currentContent = item.content[versionIndex] || "";
  const currentStatus = item.status[versionIndex] || "";

  /**
   * Saves a manually edited version of the content to the backend.
   */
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

  /**
   * Sends refinement parameters to the AI to improve the current version.
   */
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
      setRefineChange("");
      setRefineDisliked("");
      onUpdate();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Triggers a complete rewrite of the content based on the original document.
   */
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
    refine: "bg-success/10 text-success",
    regenerate: "bg-secondary text-secondary-foreground",
  };

  return (
    <div className="max-w-3xl mx-auto">
      <h2 className="font-display text-2xl font-bold text-foreground mb-2">{item.topic}</h2>
      <div className="flex flex-wrap gap-2 mb-6">
        <span className="text-xs px-2 py-1 rounded-full bg-accent/10 text-accent font-medium">
          {item.tone}
        </span>
        <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
          {item.word_count} words
        </span>
        <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
          {item.language}
        </span>
        <span className="text-xs flex items-center gap-1 text-muted-foreground">
          <Clock className="h-3 w-3" />
          {new Date(item.created_at).toLocaleDateString()}
        </span>
      </div>

      {/* Version navigation */}
      <div className="flex items-center gap-3 mb-4">
        <Button
          variant="ghost"
          size="icon"
          disabled={versionIndex === 0}
          onClick={() => setVersionIndex((i) => i - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm text-muted-foreground">
          Version {versionIndex + 1} of {item.content.length}
        </span>
        <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[currentStatus] || "bg-muted text-muted-foreground"}`}>
          {currentStatus}
        </span>
        <Button
          variant="ghost"
          size="icon"
          disabled={versionIndex === item.content.length - 1}
          onClick={() => setVersionIndex((i) => i + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Content */}
      <div className="glass-card rounded-lg p-6 mb-6">
        {editing ? (
          <div className="space-y-4">
            <Textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              rows={15}
              className="font-body leading-relaxed"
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

      {/* Refine panel */}
      {refining && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="glass-card rounded-lg p-6 mb-6 space-y-4"
        >
          <h3 className="font-display text-lg font-semibold text-foreground">Refine Content</h3>
          <div className="space-y-2">
            <Label>What would you like to change?</Label>
            <Textarea
              value={refineChange}
              onChange={(e) => setRefineChange(e.target.value)}
              placeholder="Make the introduction more impactful"
              rows={2}
            />
          </div>
          <div className="space-y-2">
            <Label>What part didn't you like?</Label>
            <Textarea
              value={refineDisliked}
              onChange={(e) => setRefineDisliked(e.target.value)}
              placeholder="The opening paragraph felt generic"
              rows={2}
            />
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

      {/* Action buttons */}
      {!editing && !refining && (
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => {
              setEditedText(currentContent);
              setEditing(true);
            }}
          >
            <Pencil className="h-4 w-4" />
            Edit
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => setRefining(true)}>
            <Wand2 className="h-4 w-4" />
            Refine
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={handleRegenerate}
            disabled={loading}
          >
            <RefreshCw className="h-4 w-4" />
            {loading ? "Regenerating..." : "Regenerate"}
          </Button>
        </div>
      )}
    </div>
  );
};

export default ContentViewer;
