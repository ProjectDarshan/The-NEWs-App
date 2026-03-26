import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "./components/theme-provider";
import { Onboarding } from "./pages/Onboarding";
import { Login } from "./pages/Login";
import { Home } from "./pages/Home";
import { Article } from "./pages/Article";
import { VideoStudio } from "./pages/VideoStudio";
import { StoryArc } from "./pages/StoryArc";
import { NewsQuery } from "./pages/NewsQuery";
import { Profile } from "./pages/Profile";
import { Layout } from "./components/Layout";
import { auth, db } from "./firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, onSnapshot, updateDoc } from "firebase/firestore";

export type UserProfile = {
  uid: string;
  email: string;
  displayName: string;
  username?: string;
  fullName?: string;
  photoURL?: string;
  location?: string;
  sources?: string[];
  persona: "investor" | "founder" | "student" | "general" | null;
  interests: string[];
  language: "en" | "hi" | "ta" | "te" | "bn";
  age?: string;
  placeOfWork?: string;
  occupation?: string;
  hobbies?: string[];
  onboarded?: boolean;
  createdAt?: string;
  lastLogin?: string;
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        // Update last login
        const userDocRef = doc(db, "users", firebaseUser.uid);
        const accountDocRef = doc(db, "accounts", firebaseUser.uid);
        const now = new Date().toISOString();
        
        updateDoc(userDocRef, { lastLogin: now }).catch(() => {});
        updateDoc(accountDocRef, { lastLogin: now }).catch(() => {});

        // Listen for profile changes
        const unsubscribeProfile = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data() as UserProfile;
            if (data.onboarded) {
              setProfile(data);
            } else {
              setProfile(null);
            }
          } else {
            setProfile(null);
          }
          setLoading(false);
        });
        return () => unsubscribeProfile();
      } else {
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <ThemeProvider defaultTheme="light">
      <BrowserRouter>
        <Routes>
          {!user ? (
            <Route path="*" element={<Login onLogin={setUser} />} />
          ) : !profile ? (
            <Route path="*" element={<Onboarding user={user} onComplete={setProfile} />} />
          ) : (
            <Route element={<Layout profile={profile} />}>
              <Route path="/" element={<Home profile={profile} />} />
              <Route path="/query" element={<NewsQuery profile={profile} />} />
              <Route path="/article/:id" element={<Article profile={profile} />} />
              <Route path="/video" element={<VideoStudio profile={profile} />} />
              <Route path="/arc/:id" element={<StoryArc profile={profile} />} />
              <Route path="/profile" element={<Profile profile={profile} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          )}
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
