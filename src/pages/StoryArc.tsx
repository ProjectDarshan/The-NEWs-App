import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { UserProfile } from "../App";
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Users, 
  Eye, 
  Calendar, 
  ChevronLeft,
  Sparkles,
  ArrowRight,
  Search,
  Loader2,
  History
} from "lucide-react";
import { cn, getProxiedImageUrl } from "../lib/utils";
import { fetchRealNews, NewsArticle } from "../services/newsService";
import { generateTimeline } from "../services/aiService";

export function StoryArc({ profile }: { profile: UserProfile }) {
  const { id } = useParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<NewsArticle[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [activeArc, setActiveArc] = useState<any>(null);
  const [view, setView] = useState<"search" | "view">(id ? "view" : "search");

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await fetchRealNews(profile.persona || "general", profile.interests || [], profile.location, profile.sources, searchQuery, profile.occupation, profile.placeOfWork);
      setSearchResults(results);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleGenerate = async (article: NewsArticle) => {
    setGeneratingId(article.id);
    try {
      const result = await generateTimeline(article.title);
      setActiveArc(result);
      setView("view");
    } catch (error) {
      console.error("Generation error:", error);
    } finally {
      setGeneratingId(null);
    }
  };

  if (view === "search") {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <div className="flex flex-col items-center text-center mb-12">
          <div className="w-16 h-16 rounded-2xl bg-purple-600 flex items-center justify-center text-white mb-4 shadow-lg shadow-purple-600/20">
            <History className="w-8 h-8" />
          </div>
          <h2 className="text-3xl font-serif font-bold mb-2">Story Arc Tracker</h2>
          <p className="text-muted-foreground max-w-md">
            Enter a news topic to generate a comprehensive timeline of events, key players, and future predictions.
          </p>
        </div>

        <div className="space-y-8">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Search for a news topic (e.g., AI Regulation, Tech Earnings)..."
              className="w-full bg-muted border border-border rounded-2xl py-4 pl-12 pr-32 focus:outline-none focus:ring-2 focus:ring-purple-600 transition-all"
            />
            <button
              onClick={handleSearch}
              disabled={isSearching}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-purple-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-purple-700 transition-colors disabled:opacity-50"
            >
              {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : "Search"}
            </button>
          </div>

          {searchResults.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {searchResults.map((article) => (
                <div 
                  key={article.id}
                  className="p-4 border border-border rounded-2xl hover:border-purple-600/50 hover:bg-muted/50 transition-all group cursor-pointer"
                  onClick={() => handleGenerate(article)}
                >
                  <div className="flex gap-4">
                    <img 
                      src={article.image ? getProxiedImageUrl(article.image) : "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop"} 
                      alt={article.title} 
                      className="w-20 h-20 rounded-xl object-cover shrink-0"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const fallback = "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop";
                        if (e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }}
                    />
                    <div className="flex-1">
                      <div className="text-[10px] font-bold text-purple-600 uppercase tracking-wider mb-1">{article.category}</div>
                      <h4 className="font-bold text-sm line-clamp-2 mb-2 group-hover:text-purple-600 transition-colors">{article.title}</h4>
                      <button 
                        className="text-xs font-bold text-purple-600 flex items-center gap-1"
                        disabled={generatingId === article.id}
                      >
                        {generatingId === article.id ? "Generating..." : "Generate Timeline"} <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {generatingId && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
                <Sparkles className="absolute inset-0 m-auto w-8 h-8 text-purple-600 animate-pulse" />
              </div>
              <div className="text-center">
                <h3 className="font-bold text-xl">Generating Story Arc...</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Researching events, identifying key players, and mapping the narrative timeline.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const arc = activeArc || {
    id: "ai-regulation",
    title: "The Global AI Regulation Debate",
    description: "Tracking the evolution of AI policies, key players, and market sentiment over the last 6 months.",
    sentiment: "mixed",
    timeline: [
      {
        date: "Oct 15, 2026",
        title: "EU AI Act Enters Full Enforcement",
        desc: "Companies face first wave of compliance checks. Tech stocks dip slightly.",
        impact: "high",
        sentiment: "negative"
      },
      {
        date: "Sep 22, 2026",
        title: "US Announces 'Light-Touch' Framework",
        desc: "Federal guidelines prioritize innovation over strict rules, boosting market confidence.",
        impact: "high",
        sentiment: "positive"
      },
      {
        date: "Aug 05, 2026",
        title: "India Proposes AI Sandbox",
        desc: "Govt invites startups to test models in a regulated environment.",
        impact: "medium",
        sentiment: "positive"
      },
      {
        date: "Jun 10, 2026",
        title: "Major Tech Firms Form Safety Coalition",
        desc: "Industry leaders agree on voluntary safety standards ahead of regulations.",
        impact: "medium",
        sentiment: "neutral"
      }
    ],
    keyPlayers: [
      { name: "European Union", role: "Regulator", stance: "Strict Compliance" },
      { name: "US Govt", role: "Regulator", stance: "Pro-Innovation" },
      { name: "OpenAI / Anthropic", role: "Industry", stance: "Voluntary Safety" },
      { name: "Indian Govt", role: "Regulator", stance: "Sandbox / Growth" }
    ],
    predictions: [
      "Increased compliance costs for smaller AI startups in the EU.",
      "US and India likely to attract more AI investment due to favorable policies.",
      "Potential clash over cross-border data flows and model training rights."
    ]
  };

  return (
    <div className="max-w-6xl mx-auto pb-24 md:pb-12 space-y-12">
      {/* Header */}
      <div className="space-y-6">
        <button 
          onClick={() => setView("search")}
          className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Back to Search
        </button>
        
        <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold uppercase tracking-wider text-sm">
          <TrendingUp className="w-5 h-5" /> Story Arc Tracker
        </div>
        
        <h1 className="text-4xl md:text-6xl font-serif font-bold leading-tight tracking-tight">
          {arc.title}
        </h1>
        <p className="text-xl text-muted-foreground max-w-3xl">
          {arc.description}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left Column: Timeline */}
        <div className="lg:col-span-8 space-y-8">
          <h2 className="text-2xl font-serif font-bold flex items-center gap-2 border-b border-border pb-4">
            <Calendar className="w-6 h-6 text-blue-600" /> Narrative Timeline
          </h2>
          
          <div className="relative border-l-2 border-border ml-4 space-y-12">
            {arc.timeline.map((event: any, i: number) => (
              <div key={i} className="relative pl-8">
                {/* Timeline dot */}
                <div className={cn(
                  "absolute -left-[11px] top-1 w-5 h-5 rounded-full border-4 border-background flex items-center justify-center",
                  event.sentiment === "positive" ? "bg-green-500" :
                  event.sentiment === "negative" ? "bg-red-500" : "bg-gray-500"
                )} />
                
                <div className="bg-card border border-border rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
                      {event.date}
                    </span>
                    <span className={cn(
                      "text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full",
                      event.impact === "high" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" :
                      "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                    )}>
                      {event.impact} Impact
                    </span>
                  </div>
                  <h3 className="text-xl font-serif font-bold mb-2">{event.title}</h3>
                  <p className="text-muted-foreground">{event.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Analysis */}
        <div className="lg:col-span-4 space-y-8">
          
          {/* Sentiment Overview */}
          <div className="bg-card border border-border rounded-3xl p-6 shadow-sm">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-purple-600" /> Overall Sentiment
            </h3>
            <div className="flex items-center justify-between p-4 bg-muted rounded-2xl">
              <div className={cn("flex flex-col items-center", arc.sentiment === "positive" ? "opacity-100" : "opacity-50")}>
                <TrendingUp className="w-8 h-8 text-green-500 mb-1" />
                <span className="text-xs font-bold uppercase">Positive</span>
              </div>
              <div className={cn("flex flex-col items-center", arc.sentiment === "mixed" ? "opacity-100" : "opacity-50")}>
                <Minus className="w-8 h-8 text-gray-500 mb-1" />
                <span className="text-xs font-bold uppercase">Mixed</span>
              </div>
              <div className={cn("flex flex-col items-center", arc.sentiment === "negative" ? "opacity-100" : "opacity-50")}>
                <TrendingDown className="w-8 h-8 text-red-500 mb-1" />
                <span className="text-xs font-bold uppercase">Negative</span>
              </div>
            </div>
          </div>

          {/* Key Players Map */}
          <div className="bg-card border border-border rounded-3xl p-6 shadow-sm">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" /> Key Players Mapped
            </h3>
            <div className="space-y-4">
              {arc.keyPlayers.map((player: any, i: number) => (
                <div key={i} className="flex flex-col gap-2 border-b border-border pb-4 last:border-0 last:pb-0">
                  <div>
                    <div className="font-bold">{player.name}</div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wider">{player.role}</div>
                  </div>
                  <div className="text-sm font-medium text-foreground/90">
                    {player.stance}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* What to Watch Next */}
          <div className="bg-blue-50/50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-3xl p-6 shadow-sm">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-blue-700 dark:text-blue-400">
              <Eye className="w-5 h-5" /> What to Watch Next
            </h3>
            <ul className="space-y-3">
              {arc.predictions.map((pred: string, i: number) => (
                <li key={i} className="flex items-start gap-3 text-sm font-medium text-foreground/90">
                  <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                  {pred}
                </li>
              ))}
            </ul>
          </div>

        </div>
      </div>
    </div>
  );
}
