import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { UserProfile } from "../App";
import { Send, Sparkles, BookOpen, Search, Loader2, ArrowRight, MessageSquare } from "lucide-react";
import { cn } from "../lib/utils";
import { queryNews } from "../services/aiService";
import { fetchRealNews, NewsArticle } from "../services/newsService";
import Markdown from "react-markdown";

interface Message {
  role: "user" | "ai";
  content: string;
}

export function NewsQuery({ profile }: { profile: UserProfile }) {
  const [messages, setMessages] = useState<Message[]>([
    { role: "ai", content: "Hello! I'm your AI news assistant. You can ask me anything about today's news reports, deep dive into specific topics, or get summaries of complex stories. How can I help you today?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestedArticles, setSuggestedArticles] = useState<NewsArticle[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadSuggestions() {
      const news = await fetchRealNews(profile.persona || "general", profile.interests || [], profile.location, profile.sources);
      setSuggestedArticles(news.slice(0, 3));
    }
    loadSuggestions();
  }, [profile]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (text: string = input) => {
    if (!text.trim() || loading) return;

    const userMsg: Message = { role: "user", content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await queryNews(newMessages);
      const aiMsg: Message = { role: "ai", content: response };
      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-12rem)] flex flex-col lg:flex-row gap-8">
      {/* Left Sidebar: Sources/Suggestions */}
      <div className="hidden lg:flex flex-col w-72 space-y-6">
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" /> Sources
          </h3>
          <div className="space-y-4">
            {suggestedArticles.map((article) => (
              <button
                key={article.id}
                onClick={() => handleSend(`Tell me more about: ${article.title}`)}
                className="text-left group"
              >
                <div className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">{article.category}</div>
                <div className="text-sm font-medium line-clamp-2 group-hover:text-blue-600 transition-colors">{article.title}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-blue-50/50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-3xl p-6 shadow-sm">
          <h3 className="font-bold text-sm mb-3 flex items-center gap-2 text-blue-700 dark:text-blue-400">
            <Sparkles className="w-4 h-4" /> Suggested Queries
          </h3>
          <div className="space-y-2">
            {[
              "What are the top tech trends today?",
              "Summarize the market impact of AI.",
              "Explain the new EU regulations."
            ].map((q, i) => (
              <button
                key={i}
                onClick={() => handleSend(q)}
                className="text-xs text-left p-2 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors w-full"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-card border border-border rounded-3xl shadow-sm overflow-hidden">
        {/* Chat Header */}
        <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold">News Assistant</h2>
              <p className="text-xs text-muted-foreground">Powered by Gemini 3.1 Flash-Lite</p>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth"
        >
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex gap-4 max-w-[85%]",
                msg.role === "user" ? "ml-auto flex-row-reverse" : ""
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                msg.role === "ai" ? "bg-blue-600 text-white" : "bg-muted text-muted-foreground"
              )}>
                {msg.role === "ai" ? <Sparkles className="w-4 h-4" /> : <Search className="w-4 h-4" />}
              </div>
              <div className={cn(
                "p-4 rounded-2xl text-sm leading-relaxed",
                msg.role === "ai" ? "bg-muted/50 border border-border" : "bg-blue-600 text-white shadow-md"
              )}>
                {msg.role === "ai" ? (
                  <div className="markdown-body prose prose-sm dark:prose-invert max-w-none">
                    <Markdown>{msg.content}</Markdown>
                  </div>
                ) : (
                  msg.content
                )}
              </div>
            </motion.div>
          ))}
          {loading && (
            <div className="flex gap-4 max-w-[85%]">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <div className="p-4 rounded-2xl bg-muted/50 border border-border text-sm italic text-muted-foreground">
                Thinking...
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-border bg-muted/30">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="relative"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about a news report..."
              className="w-full bg-background border border-border rounded-2xl py-4 pl-6 pr-14 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all shadow-sm"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 disabled:opacity-50 transition-all shadow-md"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
          <p className="text-[10px] text-center text-muted-foreground mt-2">
            Gemini may provide inaccurate info. Verify important facts.
          </p>
        </div>
      </div>
    </div>
  );
}
