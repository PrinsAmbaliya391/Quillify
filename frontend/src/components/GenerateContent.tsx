import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { Upload, Sparkles, FileUp } from "lucide-react";

interface Props {
  onGenerated: () => void;
}

const TONES = [
  "formal",
  "professional",
  "informative",
  "academic",
  "technical",
  "persuasive",
  "motivational",
  "friendly",
  "casual",
  "creative",
  "storytelling",
  "descriptive",
  "analytical",
  "concise",
  "humorous",
  "dramatic",
  "inspirational",
  "neutral"
];

const LANGUAGES = [
  "gujarati",
  "hindi",
  "english",
  "bengali",
  "tamil",
  "telugu",
  "marathi",
  "kannada",
  "malayalam",
  "punjabi",
  "urdu",

  "spanish",
  "french",
  "german",
  "portuguese",
  "italian",
  "russian",
  "turkish",
  "arabic",
  "chinese",
  "japanese",
  "korean",
  "dutch",
  "swedish",
  "polish",
  "thai",
  "vietnamese",
  "indonesian"
];

/**
 * GenerateContent Component.
 * 
 * Provides a multi-step form for document upload and content generation parameters.
 * Grounded in RAG context provided by the backend.
 */
const GenerateContent = ({ onGenerated }: Props) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [topic, setTopic] = useState("");
  const [wordCount, setWordCount] = useState(500);
  const [tone, setTone] = useState("formal");
  const [language, setLanguage] = useState("english");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    generated_text: string;
    user_tone: string;
    model_tone: string;
    generations_uuid: string;
  } | null>(null);

  /**
   * Submits the generation request to the backend.
   * Uses multipart/form-data to transport the document file.
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please upload a document");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("topic", topic);
      formData.append("word_count", wordCount.toString());
      formData.append("tone", tone);
      formData.append("language", language);
      formData.append("file", file);

      const data = await apiFetch("/content/generate", {
        method: "POST",
        body: formData,
        isFormData: true,
      });

      setResult(data);
      toast.success("Content generated successfully!");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl mx-auto">
        <div className="flex items-center gap-2 mb-6">
          <Sparkles className="h-6 w-6 text-accent" />
          <h2 className="font-display text-2xl font-bold text-foreground">Generated Content</h2>
        </div>
        <div className="glass-card rounded-lg p-6 mb-4">
          <div className="flex gap-2 mb-4">
            <span className="text-xs px-2 py-1 rounded-full bg-accent/10 text-accent font-medium">
              Your tone: {result.user_tone}
            </span>
            <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
              Detected tone: {result.model_tone}
            </span>
          </div>
          <div className="prose prose-sm max-w-none text-foreground font-body leading-relaxed whitespace-pre-wrap">
            {result.generated_text}
          </div>
        </div>
        <div className="flex gap-3">
          <Button onClick={onGenerated}>View in History</Button>
          <Button variant="outline" onClick={() => setResult(null)}>
            Generate Another
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="h-6 w-6 text-accent" />
        <h2 className="font-display text-2xl font-bold text-foreground">Generate Content</h2>
      </div>
      <p className="text-muted-foreground mb-8">
        Upload a document, choose a topic, and let AI create high-quality content grounded in your source material.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* File Upload */}
        <div
          className="glass-card rounded-lg p-8 text-center cursor-pointer hover:border-accent/50 transition-colors"
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          {file ? (
            <div className="flex items-center justify-center gap-3">
              <FileUp className="h-8 w-8 text-accent" />
              <div className="text-left">
                <p className="font-medium text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
          ) : (
            <>
              <Upload className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-medium text-foreground mb-1">Upload a document</p>
              <p className="text-sm text-muted-foreground">PDF, DOCX, or TXT</p>
            </>
          )}
        </div>

        {/* Topic */}
        <div className="space-y-2">
          <Label htmlFor="topic">Topic</Label>
          <Textarea
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="What should the content be about?"
            rows={3}
            required
          />
        </div>

        {/* Controls row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Word Count</Label>
            <Input
              type="number"
              value={wordCount}
              onChange={(e) => setWordCount(Number(e.target.value))}
              min={100}
              max={5000}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Tone</Label>
            <Select value={tone} onValueChange={setTone}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TONES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Language</Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l.charAt(0).toUpperCase() + l.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button type="submit" className="w-full gap-2" disabled={loading}>
          {loading ? (
            <>Generating...</>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate Content
            </>
          )}
        </Button>
      </form>
    </div>
  );
};

export default GenerateContent;
