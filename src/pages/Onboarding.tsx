import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { UserProfile } from "../App";
import { Briefcase, GraduationCap, TrendingUp, Globe, ArrowRight, Sparkles, User, Heart, Mic2, Languages } from "lucide-react";
import { cn } from "../lib/utils";
import { auth, db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";
import { Logo } from "../components/Layout";

const personas = [
  { id: "investor", label: "Investor", icon: TrendingUp, desc: "Portfolio-relevant stories & market trends" },
  { id: "founder", label: "Founder", icon: Briefcase, desc: "Funding news & competitor moves" },
  { id: "student", label: "Student", icon: GraduationCap, desc: "Explainer-first content & deep dives" },
  { id: "general", label: "General Reader", icon: Globe, desc: "Personalized daily reads" },
] as const;

const languages = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिंदी (Hindi)" },
  { id: "ta", label: "தமிழ் (Tamil)" },
  { id: "te", label: "తెలుగు (Telugu)" },
  { id: "bn", label: "বাংলা (বাংলা)" },
] as const;

const interestsList = ["Stock Market", "Crypto", "Real Estate", "Tech", "Politics", "Sports", "Entertainment", "Health"];

const sourcesList = ["TechCrunch", "Wired", "The Verge", "Reuters", "Bloomberg", "CNN", "BBC News", "Al Jazeera"];

export function Onboarding({ user, onComplete }: { user: any, onComplete: (profile: UserProfile) => void }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<UserProfile>>({
    persona: null,
    language: "en",
    interests: [],
    hobbies: [],
    age: "",
    occupation: "",
    placeOfWork: "",
    username: "",
    fullName: "",
    photoURL: "",
    location: "",
    sources: []
  });

  const handleComplete = async () => {
    if (formData.persona && user) {
      setLoading(true);
      try {
        const profileData = {
          ...formData,
          uid: user.uid,
          email: user.email || "anonymous@example.com",
          displayName: formData.fullName || user.displayName || "User",
          photoURL: formData.photoURL || user.photoURL || "",
          onboarded: true,
          createdAt: new Date().toISOString(),
          lastLogin: new Date().toISOString(),
        };
        
        await setDoc(doc(db, "users", user.uid), profileData);
        await setDoc(doc(db, "accounts", user.uid), profileData);
        
        onComplete(profileData as UserProfile);
      } catch (error) {
        console.error("Error saving profile:", error);
      } finally {
        setLoading(false);
      }
    }
  };

  const updateFormData = (data: Partial<UserProfile>) => {
    setFormData(prev => ({ ...prev, ...data }));
  };

  const toggleItem = (listName: "interests" | "hobbies" | "sources", item: string) => {
    const currentList = formData[listName] || [];
    if (currentList.includes(item)) {
      updateFormData({ [listName]: currentList.filter(i => i !== item) });
    } else {
      updateFormData({ [listName]: [...currentList, item] });
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/10 blur-[100px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-purple-500/10 blur-[100px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl w-full space-y-8 text-center z-10"
      >
        <div className="space-y-4 flex flex-col items-center">
          <Logo className="w-16 h-16 mb-2" />
          <h1 className="text-4xl md:text-6xl font-serif font-bold tracking-tight text-foreground">
            Personalize Your <span className="text-blue-600 dark:text-blue-400">NEWs</span>
          </h1>
          <div className="flex justify-center gap-1">
            {[1, 2, 3, 4, 5, 6].map((s) => (
              <div key={s} className={cn("h-1 w-8 rounded-full transition-colors", step >= s ? "bg-blue-600" : "bg-muted")} />
            ))}
          </div>
        </div>

        <div className="bg-card border border-border/50 shadow-2xl rounded-3xl p-8 md:p-10 text-left relative overflow-hidden min-h-[500px] flex flex-col">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 flex-1"
              >
                <div>
                  <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
                    <User className="w-6 h-6 text-blue-600" /> Basic Information
                  </h2>
                  <p className="text-muted-foreground">Tell us a bit about yourself.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Age</label>
                    <input
                      type="number"
                      value={formData.age}
                      onChange={(e) => updateFormData({ age: e.target.value })}
                      placeholder="e.g. 25"
                      className="w-full p-3 rounded-xl border border-border bg-background outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Occupation</label>
                    <input
                      type="text"
                      value={formData.occupation}
                      onChange={(e) => updateFormData({ occupation: e.target.value })}
                      placeholder="e.g. Software Engineer"
                      className="w-full p-3 rounded-xl border border-border bg-background outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">Place of Work/Study</label>
                    <input
                      type="text"
                      value={formData.placeOfWork}
                      onChange={(e) => updateFormData({ placeOfWork: e.target.value })}
                      placeholder="e.g. Google or Stanford University"
                      className="w-full p-3 rounded-xl border border-border bg-background outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 flex-1"
              >
                <div>
                  <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-blue-600" /> Choose Your Persona
                  </h2>
                  <p className="text-muted-foreground">This helps us tailor the news format for you.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {personas.map((p) => {
                    const Icon = p.icon;
                    return (
                      <button
                        key={p.id}
                        onClick={() => updateFormData({ persona: p.id })}
                        className={cn(
                          "flex flex-col items-start p-4 rounded-2xl border-2 transition-all text-left group",
                          formData.persona === p.id
                            ? "border-blue-600 bg-blue-50/50 dark:bg-blue-900/20"
                            : "border-border hover:border-blue-600/50 hover:bg-muted/50"
                        )}
                      >
                        <Icon className={cn(
                          "w-6 h-6 mb-2 transition-colors",
                          formData.persona === p.id ? "text-blue-600" : "text-muted-foreground group-hover:text-blue-600/70"
                        )} />
                        <h3 className="font-bold">{p.label}</h3>
                        <p className="text-xs text-muted-foreground mt-1">{p.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 flex-1"
              >
                <div>
                  <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
                    <Heart className="w-6 h-6 text-blue-600" /> Interests & Hobbies
                  </h2>
                  <p className="text-muted-foreground">Select what you want to learn about and your passions.</p>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Interests</label>
                    <div className="flex flex-wrap gap-2">
                      {interestsList.map(item => (
                        <button
                          key={item}
                          onClick={() => toggleItem("interests", item)}
                          className={cn(
                            "px-4 py-2 rounded-full border text-sm transition-all",
                            formData.interests?.includes(item) ? "bg-blue-600 text-white border-blue-600" : "bg-background border-border hover:bg-muted"
                          )}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 flex-1"
              >
                <div>
                  <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
                    <Languages className="w-6 h-6 text-blue-600" /> App Languages
                  </h2>
                  <p className="text-muted-foreground">Choose the languages you want to use in the app.</p>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {languages.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => updateFormData({ language: l.id })}
                      className={cn(
                        "p-4 rounded-xl border-2 transition-all text-center font-medium",
                        formData.language === l.id
                          ? "border-blue-600 bg-blue-50/50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                          : "border-border hover:border-blue-600/50 hover:bg-muted/50"
                      )}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 flex-1"
              >
                <div>
                  <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
                    <User className="w-6 h-6 text-blue-600" /> Profile Details
                  </h2>
                  <p className="text-muted-foreground">Complete your profile to get started.</p>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Username</label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                      <input
                        type="text"
                        value={formData.username}
                        onChange={(e) => updateFormData({ username: e.target.value })}
                        placeholder="johndoe123"
                        className="w-full p-3 pl-10 rounded-xl border border-border bg-background focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                      <input
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => updateFormData({ fullName: e.target.value })}
                        placeholder="John Doe"
                        className="w-full p-3 pl-10 rounded-xl border border-border bg-background focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Profile Picture</label>
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center overflow-hidden border border-border">
                        {formData.photoURL ? (
                          <img src={formData.photoURL} alt="Profile" className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-8 h-8 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            if (e.target.files && e.target.files[0]) {
                              const file = e.target.files[0];
                              try {
                                const { storage } = await import("../firebase");
                                const { ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
                                const storageRef = ref(storage, `profile_pictures/onboarding_${Date.now()}`);
                                await uploadBytes(storageRef, file);
                                const downloadURL = await getDownloadURL(storageRef);
                                updateFormData({ photoURL: downloadURL });
                              } catch (error) {
                                console.error("Error uploading file:", error);
                                alert("Failed to upload image.");
                              }
                            }
                          }}
                          className="w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900/20 dark:file:text-blue-400"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
            {step === 6 && (
              <motion.div
                key="step6"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 flex-1"
              >
                <div>
                  <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
                    <Globe className="w-6 h-6 text-blue-600" /> Location & Sources
                  </h2>
                  <p className="text-muted-foreground">Find news around you and from your favorite sources.</p>
                </div>
                
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Your Location</label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) => updateFormData({ location: e.target.value })}
                        placeholder="e.g. San Francisco, CA"
                        className="w-full p-3 pl-10 rounded-xl border border-border bg-background focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Preferred News Sources</label>
                    <div className="flex flex-wrap gap-2">
                      {sourcesList.map(item => (
                        <button
                          key={item}
                          onClick={() => toggleItem("sources", item)}
                          className={cn(
                            "px-4 py-2 rounded-full border text-sm transition-all",
                            formData.sources?.includes(item) ? "bg-blue-600 text-white border-blue-600" : "bg-background border-border hover:bg-muted"
                          )}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex justify-between pt-8 mt-auto">
            <button
              onClick={() => step > 1 && setStep(step - 1)}
              className={cn(
                "inline-flex items-center justify-center rounded-full border border-input bg-background px-8 py-3 font-medium hover:bg-muted transition-opacity",
                step === 1 ? "opacity-0 pointer-events-none" : "opacity-100"
              )}
            >
              Back
            </button>
            <button
              onClick={() => step < 6 ? setStep(step + 1) : handleComplete()}
              disabled={loading || (step === 5 && (!formData.username || !formData.fullName))}
              className="inline-flex items-center justify-center rounded-full bg-blue-600 text-white px-8 py-3 font-medium transition-transform hover:scale-105 shadow-lg shadow-blue-600/20 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  {step === 6 ? "Enter My NEWs" : "Continue"} <ArrowRight className="ml-2 w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
