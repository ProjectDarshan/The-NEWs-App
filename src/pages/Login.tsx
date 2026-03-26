import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Chrome, Sparkles, Mail, Phone, ArrowRight, Lock, User as UserIcon, Loader2 } from "lucide-react";
import { auth, googleProvider } from "../firebase";
import { 
  signInWithPopup, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  signInAnonymously
} from "firebase/auth";
import { Logo } from "../components/Layout";

type AuthMode = "login" | "register";
type AuthMethod = "email" | "phone" | "google";

declare global {
  interface Window {
    recaptchaVerifier: any;
  }
}

export function Login({ onLogin }: { onLogin: (user: any) => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authMethod, setAuthMethod] = useState<AuthMethod>("email");

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  useEffect(() => {
    // Initialize RecaptchaVerifier for phone auth
    if (!window.recaptchaVerifier) {
      try {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          'size': 'invisible',
          'callback': () => {
            // reCAPTCHA solved, allow signInWithPhoneNumber.
          }
        });
      } catch (e) {
        console.error("Recaptcha init error", e);
      }
    }
  }, []);

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await signInWithPopup(auth, googleProvider);
      onLogin(result.user);
    } catch (err: any) {
      console.error("Google Login Error:", err);
      if (err.code !== "auth/popup-closed-by-user") {
        setError(err.message || "Failed to sign in with Google");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      let result;
      if (authMode === "register") {
        result = await createUserWithEmailAndPassword(auth, email, password);
      } else {
        result = await signInWithEmailAndPassword(auth, email, password);
      }
      onLogin(result.user);
    } catch (err: any) {
      console.error("Email Auth Error:", err);
      // Handle specific Firebase errors
      if (err.code === "auth/email-already-in-use") {
        setError("An account with this email already exists. Please log in.");
      } else if (err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        setError("Invalid email or password.");
      } else if (err.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.");
      } else {
        setError(err.message || "Authentication failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber) {
      setError("Please enter a valid phone number (e.g., +1234567890).");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const appVerifier = window.recaptchaVerifier;
      const confirmation = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      setConfirmationResult(confirmation);
      setError(null); // Clear any previous errors
    } catch (err: any) {
      console.error("Phone Auth Error:", err);
      setError(err.message || "Failed to send verification code.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationCode || !confirmationResult) {
      setError("Please enter the verification code.");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const result = await confirmationResult.confirm(verificationCode);
      onLogin(result.user);
    } catch (err: any) {
      console.error("Verification Error:", err);
      setError("Invalid verification code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await signInAnonymously(auth);
      onLogin(result.user);
    } catch (err: any) {
      console.error("Anonymous Login Error:", err);
      setError(err.message || "Failed to sign in anonymously.");
    } finally {
      setLoading(false);
    }
  };

  const resetState = () => {
    setError(null);
    setConfirmationResult(null);
    setVerificationCode("");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/10 blur-[100px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-green-500/10 blur-[100px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full space-y-8 z-10"
      >
        <div className="text-center space-y-4 flex flex-col items-center">
          <Logo className="w-20 h-20" />
          <div className="space-y-2">
            <h1 className="text-4xl font-serif font-bold tracking-tight">Welcome to The NEWs</h1>
            <p className="text-muted-foreground">
              {authMode === "login" ? "Sign in to your account" : "Create a new account"}
            </p>
          </div>
        </div>

        <div className="bg-card border border-border/50 shadow-2xl rounded-3xl p-8 space-y-6">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm text-center">
              {error}
            </div>
          )}

          {/* Method Selector */}
          {!confirmationResult && (
            <div className="flex p-1 bg-muted rounded-xl mb-6">
              <button
                onClick={() => { setAuthMethod("email"); resetState(); }}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${authMethod === "email" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                Email
              </button>
              <button
                onClick={() => { setAuthMethod("phone"); resetState(); }}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${authMethod === "phone" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                Phone
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* Email/Password Form */}
            {authMethod === "email" && !confirmationResult && (
              <motion.form 
                key="email-form"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                onSubmit={handleEmailAuth} 
                className="space-y-4"
              >
                <div className="space-y-2">
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <input
                      type="email"
                      placeholder="Email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <input
                      type="password"
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-foreground text-background rounded-xl font-medium hover:bg-foreground/90 transition-all disabled:opacity-70"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (authMode === "login" ? "Sign In" : "Create Account")}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </motion.form>
            )}

            {/* Phone Number Form */}
            {authMethod === "phone" && !confirmationResult && (
              <motion.form 
                key="phone-form"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                onSubmit={handlePhoneAuth} 
                className="space-y-4"
              >
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                  <input
                    type="tel"
                    placeholder="Phone number (e.g., +1234567890)"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                    required
                  />
                </div>
                <div id="recaptcha-container"></div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-foreground text-background rounded-xl font-medium hover:bg-foreground/90 transition-all disabled:opacity-70"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Send Code"}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </motion.form>
            )}

            {/* Phone Verification Code Form */}
            {confirmationResult && (
              <motion.form 
                key="verify-form"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                onSubmit={handleVerifyCode} 
                className="space-y-4"
              >
                <div className="text-center mb-4">
                  <p className="text-sm text-muted-foreground">Enter the 6-digit code sent to</p>
                  <p className="font-medium">{phoneNumber}</p>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Verification Code"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-center tracking-widest text-lg"
                    required
                    maxLength={6}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-foreground text-background rounded-xl font-medium hover:bg-foreground/90 transition-all disabled:opacity-70"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify & Sign In"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmationResult(null)}
                  className="w-full py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Use a different number
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {!confirmationResult && (
            <>
              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>
              
              <div className="space-y-3">
                <button
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-3 p-3 rounded-xl border border-border hover:bg-muted transition-all font-medium disabled:opacity-50"
                >
                  <Chrome className="w-5 h-5 text-blue-500" />
                  Google
                </button>
                
                <button
                  onClick={handleDemoLogin}
                  className="w-full flex items-center justify-center gap-3 p-3 rounded-xl border border-dashed border-blue-500/50 hover:bg-blue-500/5 transition-all font-medium text-blue-600 dark:text-blue-400"
                >
                  <Sparkles className="w-5 h-5" />
                  Try Demo Version
                </button>
              </div>

              <div className="pt-4 text-center text-sm">
                <span className="text-muted-foreground">
                  {authMode === "login" ? "Don't have an account? " : "Already have an account? "}
                </span>
                <button
                  onClick={() => {
                    setAuthMode(authMode === "login" ? "register" : "login");
                    resetState();
                  }}
                  className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                >
                  {authMode === "login" ? "Sign up" : "Sign in"}
                </button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}

