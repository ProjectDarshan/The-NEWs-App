import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { UserProfile } from "../App";
import { 
  Languages, 
  MessageSquareText, 
  PlaySquare, 
  Share2, 
  Bookmark, 
  ChevronLeft,
  Sparkles,
  Send,
  Bot,
  Loader2
} from "lucide-react";
import { cn, getProxiedImageUrl } from "../lib/utils";
import { fetchArticleDetails, ArticleDetails } from "../services/newsService";

import { translateArticleContent } from "../services/aiService";

export function Article({ profile }: { profile: UserProfile }) {
  const { id } = useParams();
  const [articleData, setArticleData] = useState<ArticleDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<{role: "user" | "ai", text: string}[]>([
    { role: "ai", text: "Hi! I'm your AI Read Assistant. Ask me anything about this article." }
  ]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [showLangPopup, setShowLangPopup] = useState(false);
  const [translatedContent, setTranslatedContent] = useState<string | null>(null);
  const [translatedTitle, setTranslatedTitle] = useState<string | null>(null);
  const [targetLang, setTargetLang] = useState<string | null>(null);

  useEffect(() => {
    async function loadArticle() {
      if (id) {
        setIsLoading(true);
        const data = await fetchArticleDetails(id);
        setArticleData(data);
        setIsLoading(false);
      }
    }
    loadArticle();
  }, [id]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const newMsg = chatInput;
    setChatInput("");
    setChatHistory(prev => [...prev, { role: "user", text: newMsg }]);

    // Mock AI response
    setTimeout(() => {
      setChatHistory(prev => [...prev, { 
        role: "ai", 
        text: `Based on the article, the changes to debt mutual funds mean you lose the indexation benefit. This makes them less tax-efficient compared to before. The article suggests looking into arbitrage or conservative hybrid funds instead.` 
      }]);
    }, 1000);
  };

  const handleTranslate = async (lang: string) => {
    if (!articleData) return;
    setShowLangPopup(false);
    setIsTranslating(true);
    setTargetLang(lang);
    try {
      const [newTitle, newContent] = await Promise.all([
        translateArticleContent(articleData.title, lang),
        translateArticleContent(articleData.content, lang)
      ]);
      setTranslatedTitle(newTitle);
      setTranslatedContent(newContent);
    } catch (e) {
      console.error(e);
    } finally {
      setIsTranslating(false);
    }
  };

  const revertTranslation = () => {
    setTranslatedContent(null);
    setTranslatedTitle(null);
    setTargetLang(null);
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto pb-24 md:pb-12 flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
        <p className="text-muted-foreground font-medium animate-pulse">Gathering article details, publisher info, and embedded media...</p>
      </div>
    );
  }

  if (!articleData) {
    return (
      <div className="max-w-6xl mx-auto pb-24 md:pb-12 flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <h2 className="text-2xl font-bold">Article not found</h2>
        <Link to="/" className="text-blue-600 hover:underline">Return to Home</Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto pb-24 md:pb-12">
      {/* Top Navigation */}
      <div className="flex items-center justify-between mb-8">
        <Link to="/" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
          <ChevronLeft className="w-4 h-4 mr-1" /> Back to My NEWs
        </Link>
        <div className="flex items-center gap-2">
          <button className="p-2 rounded-full hover:bg-muted transition-colors text-muted-foreground">
            <Bookmark className="w-5 h-5" />
          </button>
          <button className="p-2 rounded-full hover:bg-muted transition-colors text-muted-foreground">
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Main Article Content */}
        <div className="lg:col-span-8 space-y-8">
          <header className="space-y-6">
            <div className="flex items-center gap-3 text-sm font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <span>Markets</span>
              <span>â€¢</span>
              <span className="text-muted-foreground font-medium">{articleData.readTime}</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-serif font-bold leading-tight tracking-tight">
              {translatedTitle || articleData.title}
            </h1>
            <div className="flex items-center gap-4 text-muted-foreground">
              {articleData.publisherLogo && (
                <img 
                  src={articleData.publisherLogo} 
                  alt={articleData.author} 
                  className="h-6 w-auto object-contain rounded-sm" 
                  onError={(e) => {
                    if (!e.currentTarget.src.includes('ui-avatars.com')) {
                      e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(articleData.author)}&background=random`;
                    } else {
                      e.currentTarget.style.display = 'none';
                    }
                  }}
                />
              )}
              <span className="font-medium text-foreground">{articleData.author}</span>
              <span>|</span>
              <span>{articleData.date}</span>
            </div>
          </header>

          <figure className="relative rounded-3xl overflow-hidden aspect-video bg-muted">
            <img 
              src={articleData.image ? getProxiedImageUrl(articleData.image) : "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop"} 
              alt="Article Hero" 
              className="absolute inset-0 w-full h-full object-cover"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const fallback = "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop";
                if (e.currentTarget.src !== fallback) {
                  e.currentTarget.src = fallback;
                }
              }}
            />
          </figure>

          {/* Personalized Read Box */}
          <div className="bg-blue-50/50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-3xl p-6 md:p-8">
            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-bold mb-4 uppercase tracking-wider text-sm">
              <Sparkles className="w-5 h-5" /> Personalized Read
            </div>
            <ul className="space-y-3">
              {articleData.aiSummary.map((point, i) => (
                <li key={i} className="flex items-start gap-3 text-lg font-medium text-foreground/90">
                  <span className="text-blue-600 dark:text-blue-400 mt-1">•</span>
                  {point}
                </li>
              ))}
            </ul>
          </div>

          {/* Article Body */}
          <div className={cn(
            "prose prose-lg dark:prose-invert max-w-none font-serif leading-relaxed",
            isTranslating && "animate-pulse opacity-50"
          )}>
            {(translatedContent || articleData.content).split('\n\n').map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>

          {/* Embedded Elements */}
          {articleData.elements && articleData.elements.length > 0 && (
            <div className="space-y-6 mt-8">
              <h3 className="text-xl font-bold border-b border-border pb-2">Related Media</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {articleData.elements.map((el, i) => (
                  <div key={i} className="rounded-2xl overflow-hidden border border-border bg-muted/30">
                    {el.type === "image" && (
                      <img 
                        src={el.url ? getProxiedImageUrl(el.url) : "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop"} 
                        alt="Embedded content" 
                        className="w-full h-auto object-cover" 
                        referrerPolicy="no-referrer" 
                        onError={(e) => {
                          const fallback = "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop";
                          if (e.currentTarget.src !== fallback) {
                            e.currentTarget.src = fallback;
                          }
                        }}
                      />
                    )}
                    {el.type === "video" && el.url.includes("youtube.com/watch?v=") ? (
                      <iframe 
                        className="w-full aspect-video" 
                        src={`https://www.youtube.com/embed/${new URL(el.url).searchParams.get("v")}`} 
                        title="YouTube video player" 
                        frameBorder="0" 
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                        allowFullScreen
                      ></iframe>
                    ) : el.type === "video" && el.url.includes("youtu.be/") ? (
                      <iframe 
                        className="w-full aspect-video" 
                        src={`https://www.youtube.com/embed/${el.url.split("youtu.be/")[1]?.split("?")[0]}`} 
                        title="YouTube video player" 
                        frameBorder="0" 
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                        allowFullScreen
                      ></iframe>
                    ) : el.type === "video" ? (
                      <div className="aspect-video bg-black flex items-center justify-center relative group cursor-pointer">
                        <img src={`https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=600&auto=format&fit=crop`} alt="Video thumbnail" className="absolute inset-0 w-full h-full object-cover opacity-50" />
                        <PlaySquare className="w-12 h-12 text-white z-10 group-hover:scale-110 transition-transform" />
                        <div className="absolute bottom-2 left-2 right-2 text-xs text-white truncate z-10 bg-black/50 px-2 py-1 rounded">
                          {el.url}
                        </div>
                      </div>
                    ) : null}
                    {(el.type === "instagram" || el.type === "tweet") && (
                      <div className="p-6 flex flex-col items-center justify-center text-center space-y-3">
                        <Share2 className="w-8 h-8 text-blue-500" />
                        <p className="text-sm font-medium">Embedded {el.type === "instagram" ? "Instagram Post" : "Tweet"}</p>
                        <a href={el.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline truncate max-w-full">
                          {el.url}
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Tools */}
        <div className="lg:col-span-4 space-y-6">
          <div className="sticky top-24 space-y-6">
            
            {/* Tool: Vernacular Translation */}
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm relative">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl text-purple-600 dark:text-purple-400">
                  <Languages className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg">Vernacular Engine</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Read this article with culturally adapted explanations in your preferred language.
              </p>
              
              {translatedContent ? (
                <button 
                  onClick={revertTranslation}
                  className="w-full inline-flex items-center justify-center rounded-xl border-2 border-border bg-background px-4 py-2.5 text-sm font-medium hover:bg-muted transition-colors"
                >
                  View Original (English)
                </button>
              ) : (
                <button 
                  onClick={() => setShowLangPopup(!showLangPopup)}
                  disabled={isTranslating}
                  className="w-full inline-flex items-center justify-center rounded-xl border-2 border-border bg-background px-4 py-2.5 text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
                >
                  {isTranslating ? "Translating..." : "Translate Article"}
                </button>
              )}

              {showLangPopup && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-xl shadow-lg z-50 p-2 grid grid-cols-2 gap-1">
                  {["Hindi", "Spanish", "French", "Mandarin", "Arabic", "Bengali", "Russian", "Portuguese", "Japanese", "German"].map(lang => (
                    <button
                      key={lang}
                      onClick={() => handleTranslate(lang)}
                      className="text-left px-3 py-2 text-sm hover:bg-muted rounded-lg transition-colors"
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Tool: Video Studio */}
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-xl text-red-600 dark:text-red-400">
                  <PlaySquare className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg">AI Video Studio</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Transform this article into a 60-second broadcast-quality video summary.
              </p>
              <Link 
                to="/video"
                state={{ initialSearch: articleData.title, autoGenerate: articleData }}
                className="w-full inline-flex items-center justify-center rounded-xl bg-foreground text-background px-4 py-2.5 text-sm font-medium hover:bg-foreground/90 transition-colors"
              >
                Generate Video
              </Link>
            </div>

            {/* Tool: Interactive Read (NotebookLM style) */}
            <div className="bg-card border border-border rounded-3xl shadow-sm overflow-hidden flex flex-col h-[400px]">
              <div className="p-4 border-b border-border bg-muted/50 flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400">
                  <MessageSquareText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">News Navigator</h3>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Ask AI about this story</p>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatHistory.map((msg, i) => (
                  <div key={i} className={cn(
                    "flex gap-3 max-w-[85%]",
                    msg.role === "user" ? "ml-auto flex-row-reverse" : ""
                  )}>
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                      msg.role === "ai" ? "bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400" : "bg-muted text-muted-foreground"
                    )}>
                      {msg.role === "ai" ? <Bot className="w-4 h-4" /> : <div className="w-4 h-4 rounded-full bg-current opacity-50" />}
                    </div>
                    <div className={cn(
                      "p-3 rounded-2xl text-sm",
                      msg.role === "user" 
                        ? "bg-foreground text-background rounded-tr-sm" 
                        : "bg-muted rounded-tl-sm"
                    )}>
                      {msg.text}
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendMessage} className="p-3 border-t border-border bg-background">
                <div className="relative">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask a question..."
                    className="w-full bg-muted border-none rounded-full pl-4 pr-10 py-2.5 text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                  <button 
                    type="submit"
                    disabled={!chatInput.trim()}
                    className="absolute right-1.5 top-1.5 p-1.5 rounded-full bg-blue-600 text-white disabled:opacity-50 transition-opacity"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
