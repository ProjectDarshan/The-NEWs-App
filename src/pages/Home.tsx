import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { UserProfile } from "../App";
import { Clock, TrendingUp, PlayCircle, ChevronRight, Sparkles, BookOpen, ArrowRight, Loader2 } from "lucide-react";
import { cn, getProxiedImageUrl } from "../lib/utils";
import { fetchRealNews, NewsArticle } from "../services/newsService";

export function Home({ profile }: { profile: UserProfile }) {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadNews() {
      setLoading(true);
      const news = await fetchRealNews(profile.persona || "general", profile.interests || [], profile.location, profile.sources, undefined, profile.occupation, profile.placeOfWork);
      setArticles(news);
      setLoading(false);
    }
    loadNews();
  }, [profile]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
        <p className="text-muted-foreground font-medium animate-pulse">Preparing your personalized read...</p>
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">No news found for your profile. Try updating your interests.</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-20 md:pb-0">
      {/* Personalized Header */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-medium">
          <Sparkles className="w-5 h-5" />
          <span>Curated for {profile.persona === "investor" ? "your portfolio" : profile.persona === "founder" ? "your startup journey" : "you"}</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-serif font-bold tracking-tight">
          Good Morning, {profile.username || profile.fullName || profile.displayName || "Reader"}. <br className="hidden md:block" />
          <span className="italic text-muted-foreground">Here is your Personalized Read.</span>
        </h1>
      </section>

      {/* Featured Article - Interactive Personalized Read preview */}
      <section>
        <Link to={`/article/${articles[0].id}`} className="group block">
          <div className="relative rounded-3xl overflow-hidden aspect-[16/9] md:aspect-[21/9] bg-muted">
            <img
              src={articles[0].image ? getProxiedImageUrl(articles[0].image) : "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop"}
              alt={articles[0].title}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const fallback = "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop";
                if (e.currentTarget.src !== fallback) {
                  e.currentTarget.src = fallback;
                }
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
            
            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 text-white">
              <div className="flex items-center gap-3 mb-4">
                <span className="px-3 py-1 rounded-full bg-blue-600/80 backdrop-blur-md text-xs font-bold uppercase tracking-wider">
                  {articles[0].category}
                </span>
                {articles[0].aiRead && (
                  <span className="flex items-center gap-1 px-3 py-1 rounded-full bg-purple-600/80 backdrop-blur-md text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" /> AI Read
                  </span>
                )}
                <span className="text-sm opacity-80 flex items-center gap-1">
                  <Clock className="w-4 h-4" /> {articles[0].time}
                </span>
              </div>
              <h2 className="text-3xl md:text-5xl font-serif font-bold mb-4 leading-tight group-hover:underline decoration-2 underline-offset-4">
                {articles[0].title}
              </h2>
              <p className="text-lg opacity-90 max-w-2xl hidden md:block">
                {articles[0].summary}
              </p>
              {articles[0].aiInsight && (
                <div className="mt-4 inline-flex items-start gap-3 bg-purple-900/90 backdrop-blur-md rounded-xl p-4 max-w-2xl border border-purple-500/50 shadow-lg">
                  <Sparkles className="w-5 h-5 text-purple-300 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="block font-bold text-purple-300 uppercase tracking-wider text-xs mb-1">AI Insight</span>
                    <p className="text-base text-white font-medium leading-relaxed">
                      {articles[0].aiInsight}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Link>
      </section>

      {/* Grid Layout for other news */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: More News */}
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h3 className="text-2xl font-serif font-bold">Deep Dives</h3>
            <button className="text-sm font-medium text-blue-600 hover:underline flex items-center">
              View all <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {articles.slice(1).map((article) => (
              <Link key={article.id} to={`/article/${article.id}`} className="group flex flex-col gap-4">
                <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-muted">
                  <img
                    src={article.image ? getProxiedImageUrl(article.image) : "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop"}
                    alt={article.title}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const fallback = "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop";
                      if (e.currentTarget.src !== fallback) {
                        e.currentTarget.src = fallback;
                      }
                    }}
                  />
                  {article.aiRead && (
                    <div className="absolute top-3 left-3 px-2 py-1 rounded-md bg-background/90 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm">
                      <Sparkles className="w-3 h-3 text-purple-600" /> Read
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wider">
                    <span className="text-blue-600 dark:text-blue-400">{article.category}</span>
                    <span>•</span>
                    <span>{article.time}</span>
                  </div>
                  <h4 className="text-xl font-serif font-bold leading-snug group-hover:text-blue-600 transition-colors">
                    {article.title}
                  </h4>
                  <p className="text-muted-foreground mt-2 text-sm line-clamp-2">
                    {article.summary}
                  </p>
                  {article.aiInsight && (
                    <div className="mt-4 flex items-start gap-2.5 bg-purple-50 dark:bg-purple-950/50 rounded-xl p-4 border border-purple-200 dark:border-purple-800 shadow-sm">
                      <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <span className="block font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider text-[10px] mb-1">AI Insight</span>
                        <p className="text-sm text-gray-800 dark:text-gray-200 font-medium leading-relaxed">
                          {article.aiInsight}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Right Column: Story Arcs & Video Studio Promo */}
        <div className="space-y-8">
          {/* Story Arc Promo */}
          <div className="bg-card border border-border rounded-3xl p-6 shadow-sm">
            <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold uppercase tracking-wider text-xs mb-4">
              <TrendingUp className="w-4 h-4" /> Story Arc Tracker
            </div>
            <h3 className="text-xl font-serif font-bold mb-2">The AI Regulation Debate</h3>
            <p className="text-sm text-muted-foreground mb-6">
              Track the evolution of global AI policies, key players, and sentiment shifts over the last 6 months.
            </p>
            <Link
              to="/arc/ai-regulation"
              className="inline-flex w-full items-center justify-center rounded-xl bg-foreground text-background px-4 py-2.5 text-sm font-medium transition-transform hover:scale-[1.02]"
            >
              Explore Narrative <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </div>

          {/* Video Studio Promo */}
          <div className="relative rounded-3xl overflow-hidden bg-black text-white p-6 aspect-square flex flex-col justify-end group">
            <img
              src="https://images.unsplash.com/photo-1516280440502-61011e4fce34?q=80&w=400&auto=format&fit=crop"
              alt="Video Studio"
              className="absolute inset-0 w-full h-full object-cover opacity-50 transition-transform duration-700 group-hover:scale-110"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 text-blue-400 font-bold uppercase tracking-wider text-xs mb-3">
                <PlayCircle className="w-4 h-4" /> AI Video Studio
              </div>
              <h3 className="text-2xl font-serif font-bold mb-2">Watch the News</h3>
              <p className="text-sm text-gray-300 mb-4">
                Articles transformed into broadcast-quality 60s shorts.
              </p>
              <Link
                to="/video"
                className="inline-flex items-center justify-center rounded-full bg-white/20 backdrop-blur-md border border-white/30 px-4 py-2 text-sm font-medium hover:bg-white/30 transition-colors"
              >
                Open Studio
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
