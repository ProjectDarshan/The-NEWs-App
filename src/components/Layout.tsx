import { Outlet, Link, useLocation } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { Moon, Sun, Search, User, PlaySquare, TrendingUp, Home as HomeIcon, BookOpen, Brain, Sparkles as SparklesIcon, LogOut, MessageSquare, Newspaper } from "lucide-react";
import { useTheme } from "./theme-provider";
import { UserProfile } from "../App";
import { cn } from "../lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { auth } from "../firebase";
import { signOut } from "firebase/auth";

export function Logo({ className }: { className?: string }) {
  const letters = ['N', 'E', 'W', 'S'];
  const [activeIndices, setActiveIndices] = useState<number[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      const idx = Math.floor(Math.random() * 4);
      setActiveIndices(prev => [...prev, idx]);
      setTimeout(() => {
        setActiveIndices(prev => prev.filter(i => i !== idx));
      }, 1500);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  const getElement = (index: number) => {
    const iconClass = index === 3 
      ? "w-full h-full text-black p-[15%]" 
      : "w-full h-full text-white p-[15%]";

    switch (index) {
      case 0: return <Newspaper className={iconClass} strokeWidth={1.5} />;
      case 1: return <BookOpen className={iconClass} strokeWidth={1.5} />;
      case 2: return <Brain className={iconClass} strokeWidth={1.5} />;
      case 3: return <SparklesIcon className={iconClass} strokeWidth={1.5} />;
      default: return null;
    }
  }

  const getSquareClass = (index: number) => {
    const base = "flex items-center justify-center relative overflow-hidden aspect-square border-[1.5px] border-white";
    if (index === 3) {
      return cn(base, "bg-[#32cd32]");
    }
    return cn(base, "bg-[#008000]");
  }

  const getLetterStyle = (index: number) => {
    if (index === 0) return { fontFamily: 'sans-serif', fontWeight: 'bold' };
    if (index === 1) return { fontFamily: 'cursive' };
    if (index === 2) return { fontFamily: 'serif', fontStyle: 'italic', fontWeight: 'bold' };
    if (index === 3) return { fontFamily: 'sans-serif', fontWeight: 'bold' };
    return {};
  }

  const getLetterClass = (index: number) => {
    return index === 3 ? "text-black" : "text-white";
  }

  return (
    <div className={cn("grid grid-cols-2 gap-[4%] p-[2%]", className)}>
      {letters.map((letter, i) => (
        <div key={i} className={getSquareClass(i)}>
          <AnimatePresence mode="wait">
            {activeIndices.includes(i) ? (
              <motion.div
                key="icon"
                initial={{ opacity: 0, scale: 0.5, rotate: -90 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.5, rotate: 90 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                {getElement(i)}
              </motion.div>
            ) : (
              <motion.div
                key="letter"
                initial={{ opacity: 0, scale: 0.5, rotate: 90 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.5, rotate: -90 }}
                className={cn("absolute inset-0 flex items-center justify-center", getLetterClass(i))}
              >
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <text
                    x="50"
                    y="50"
                    dominantBaseline="central"
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize={i === 1 ? "75" : "65"}
                    style={getLetterStyle(i)}
                  >
                    {letter}
                  </text>
                </svg>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

export function Layout({ profile }: { profile: UserProfile }) {
  const { theme, setTheme } = useTheme();
  const location = useLocation();

  const navItems = [
    { name: "My NEWs", path: "/", icon: HomeIcon },
    { name: "Query", path: "/query", icon: MessageSquare },
    { name: "Video Studio", path: "/video", icon: PlaySquare },
    { name: "Story Arcs", path: "/arc/trending", icon: TrendingUp },
  ];

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="px-2 h-16 flex items-start justify-start gap-8 pt-3">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <Logo className="h-10 w-10" />
              <div className="flex flex-col items-start">
                <span className="font-sans text-[10px] font-black text-foreground uppercase tracking-[0.1em] leading-none mb-[1px] ml-0.5">THE</span>
                <span className="font-sans text-2xl font-black tracking-tighter text-[#60A5FA] dark:text-[#22C55E] leading-none">NEWs</span>
              </div>
            </Link>
          </div>

          <div className="flex-1 flex items-start justify-between">
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium pt-2.5">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "transition-colors hover:text-foreground/80",
                    location.pathname === item.path ? "text-foreground" : "text-foreground/60"
                  )}
                >
                  {item.name}
                </Link>
              ))}
            </nav>
            <div className="flex items-start gap-4 pt-0">
              <div className="relative hidden sm:block">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="search"
                  placeholder="Search news, topics, companies..."
                  className="h-9 w-64 rounded-md border border-input bg-transparent px-3 py-1 pl-9 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
              
              <button
                onClick={handleLogout}
                className="inline-flex items-center justify-center rounded-md w-9 h-9 hover:bg-muted text-muted-foreground hover:text-red-500 transition-colors"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
              
              <button
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                className="inline-flex items-center justify-center rounded-md w-9 h-9 hover:bg-muted"
              >
                {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                <span className="sr-only">Toggle theme</span>
              </button>
              
              <Link to="/profile" className="inline-flex items-center justify-center rounded-full w-9 h-9 bg-muted hover:bg-muted/80 overflow-hidden border border-border">
                {profile.photoURL ? (
                  <img src={profile.photoURL} alt={profile.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <User className="h-4 w-4" />
                )}
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8">
        <Outlet />
      </main>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 border-t bg-background z-50">
        <div className="flex justify-around items-center h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex flex-col items-center justify-center w-full h-full space-y-1",
                  isActive ? "text-blue-600 dark:text-blue-400" : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
