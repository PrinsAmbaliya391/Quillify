import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Feather, Sparkles, FileText, RefreshCw, MessageSquare } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="container max-w-6xl mx-auto px-4 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Feather className="h-7 w-7 text-accent" />
          <span className="font-display text-xl font-bold text-foreground">Quillify</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login">
            <Button variant="ghost">Log in</Button>
          </Link>
          <Link to="/signup">
            <Button>Get Started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="container max-w-6xl mx-auto px-4 py-20 lg:py-32 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <h1 className="font-display text-5xl lg:text-7xl font-bold text-foreground leading-tight mb-6">
            Write brilliantly,
            <br />
            <span className="text-gradient">powered by AI</span>
          </h1>
          <p className="text-lg lg:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 font-body">
            Upload your documents, choose a topic and tone, and let Quillify generate
            high-quality content grounded in your source material using RAG technology.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link to="/signup">
              <Button size="lg" className="gap-2 text-base px-8">
                <Sparkles className="h-5 w-5" />
                Start Writing
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="lg" className="text-base px-8">
                Log In
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="container max-w-6xl mx-auto px-4 pb-24">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: FileText,
              title: "Document-Grounded",
              desc: "Upload PDFs, DOCX, or text files. AI extracts context and generates content that's faithful to your source.",
            },
            {
              icon: RefreshCw,
              title: "Iterate & Refine",
              desc: "Edit manually, refine with AI feedback, or regenerate entirely. Full version history preserved.",
            },
            {
              icon: MessageSquare,
              title: "AI Chat Assistant",
              desc: "Real-time chat for general questions or Quillify-specific support, powered by WebSocket.",
            },
          ].map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 + i * 0.1 }}
              className="glass-card rounded-lg p-8"
            >
              <div className="h-12 w-12 rounded-lg bg-accent/10 flex items-center justify-center mb-4">
                <feature.icon className="h-6 w-6 text-accent" />
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container max-w-6xl mx-auto px-4 flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Feather className="h-4 w-4 text-accent" />
            <span className="font-display font-semibold">Quillify</span>
          </div>
          <p>Built with FastAPI, Gemini AI & RAG</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
