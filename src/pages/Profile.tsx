import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { UserProfile } from "../App";
import { User, MapPin, Globe, Settings, LogOut, Edit3, Check, Upload, Briefcase, Trash2 } from "lucide-react";
import { auth, db, storage } from "../firebase";
import { doc, updateDoc, deleteDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { signOut, deleteUser } from "firebase/auth";
import { cn } from "../lib/utils";

export function Profile({ profile }: { profile: UserProfile }) {
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [formData, setFormData] = useState<Partial<UserProfile>>({
    fullName: profile.fullName || "",
    username: profile.username || "",
    location: profile.location || "",
    placeOfWork: profile.placeOfWork || "",
    occupation: profile.occupation || "",
    sources: profile.sources || [],
    interests: profile.interests || [],
    photoURL: profile.photoURL || "",
  });
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sourcesList = ["TechCrunch", "Wired", "The Verge", "Reuters", "Bloomberg", "CNN", "BBC News", "Al Jazeera"];
  const interestsList = ["Stock Market", "Crypto", "Real Estate", "Tech", "Politics", "Sports", "Entertainment", "Health"];

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      setLoading(true);
      if (profile.uid) {
        await deleteDoc(doc(db, "users", profile.uid));
        await deleteDoc(doc(db, "accounts", profile.uid));
      }
      if (auth.currentUser) {
        await deleteUser(auth.currentUser);
      }
      localStorage.clear();
    } catch (error: any) {
      console.error("Error deleting account:", error);
      if (error.code === 'auth/requires-recent-login') {
        alert("For security reasons, please log out and log back in before deleting your account.");
      } else {
        alert("Failed to delete account.");
      }
      setShowDeleteConfirm(false);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      setLoading(true);
      try {
        const storageRef = ref(storage, `profile_pictures/${profile.uid}_${Date.now()}`);
        await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(storageRef);
        setFormData(prev => ({ ...prev, photoURL: downloadURL }));
      } catch (error) {
        console.error("Error uploading file:", error);
        alert("Failed to upload image.");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSave = async () => {
    if (!profile.uid) {
      setIsEditing(false);
      return;
    }
    
    setLoading(true);
    try {
      await updateDoc(doc(db, "users", profile.uid), formData);
      await updateDoc(doc(db, "accounts", profile.uid), formData);
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleSource = (source: string) => {
    const currentSources = formData.sources || [];
    if (currentSources.includes(source)) {
      setFormData({ ...formData, sources: currentSources.filter(s => s !== source) });
    } else {
      setFormData({ ...formData, sources: [...currentSources, source] });
    }
  };

  const toggleInterest = (interest: string) => {
    const currentInterests = formData.interests || [];
    if (currentInterests.includes(interest)) {
      setFormData({ ...formData, interests: currentInterests.filter(i => i !== interest) });
    } else {
      setFormData({ ...formData, interests: [...currentInterests, interest] });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20 md:pb-0">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl md:text-4xl font-serif font-bold tracking-tight">Your Profile</h1>
        <button
          onClick={() => isEditing ? handleSave() : setIsEditing(true)}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {loading ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : isEditing ? (
            <><Check className="w-4 h-4" /> Save Changes</>
          ) : (
            <><Edit3 className="w-4 h-4" /> Edit Profile</>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: User Info */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-card border border-border rounded-3xl p-6 text-center shadow-sm">
            <div className="relative w-24 h-24 mx-auto bg-muted rounded-full flex items-center justify-center mb-4 overflow-hidden border-4 border-background shadow-md group">
              {(isEditing ? formData.photoURL : profile.photoURL) ? (
                <img src={isEditing ? formData.photoURL : profile.photoURL} alt={profile.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <User className="w-10 h-10 text-muted-foreground" />
              )}
              {isEditing && (
                <div 
                  className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-6 h-6 mb-1" />
                  <span className="text-[10px] font-medium uppercase tracking-wider">Upload</span>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*" 
                className="hidden" 
              />
            </div>
            {isEditing ? (
              <div className="space-y-3 text-left">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Full Name</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full p-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Username</label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full p-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-xl font-bold">{profile.fullName || profile.displayName || "User"}</h2>
                <p className="text-muted-foreground text-sm">@{profile.username || "username"}</p>
              </>
            )}
            
            <div className="mt-6 pt-6 border-t border-border space-y-3 text-left">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4" />
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Location"
                    className="flex-1 p-1 rounded border border-border bg-background"
                  />
                ) : (
                  <span>{profile.location || "Location not set"}</span>
                )}
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Briefcase className="w-4 h-4" />
                {isEditing ? (
                  <div className="flex gap-2 flex-1">
                    <input
                      type="text"
                      value={formData.occupation}
                      onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                      placeholder="Occupation"
                      className="w-1/2 p-1 rounded border border-border bg-background"
                    />
                    <input
                      type="text"
                      value={formData.placeOfWork}
                      onChange={(e) => setFormData({ ...formData, placeOfWork: e.target.value })}
                      placeholder="Place of Work/Study"
                      className="w-1/2 p-1 rounded border border-border bg-background"
                    />
                  </div>
                ) : (
                  <span>
                    {profile.occupation || "Occupation not set"} 
                    {profile.placeOfWork ? ` at ${profile.placeOfWork}` : ""}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Globe className="w-4 h-4" />
                <span className="capitalize">{profile.language || "English"}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Settings className="w-4 h-4" />
                <span className="capitalize">{profile.persona || "General Reader"}</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 p-4 rounded-2xl border border-red-200 bg-red-50 text-red-600 dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400 font-medium hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Log Out
          </button>
          
          <Link
            to="/"
            className="w-full flex items-center justify-center gap-2 p-4 rounded-2xl border border-blue-200 bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:border-blue-900/50 dark:text-blue-400 font-medium hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
          >
            <Globe className="w-4 h-4" /> Check for News
          </Link>
        </div>

        {/* Right Column: Preferences */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold mb-4">News Sources</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Select the publications you want to see more often in your feed.
              </p>
              <div className="flex flex-wrap gap-2">
                {sourcesList.map(source => {
                  const isSelected = isEditing 
                    ? formData.sources?.includes(source)
                    : profile.sources?.includes(source);
                    
                  return (
                    <button
                      key={source}
                      disabled={!isEditing}
                      onClick={() => toggleSource(source)}
                      className={cn(
                        "px-4 py-2 rounded-full border text-sm transition-all",
                        isSelected 
                          ? "bg-blue-600 text-white border-blue-600" 
                          : "bg-background border-border",
                        isEditing ? "hover:bg-muted cursor-pointer" : "opacity-80 cursor-default"
                      )}
                    >
                      {source}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-6 border-t border-border">
              <h3 className="text-lg font-bold mb-4">Your Interests</h3>
              <div className="flex flex-wrap gap-2">
                {isEditing ? (
                  interestsList.map(interest => {
                    const isSelected = formData.interests?.includes(interest);
                    return (
                      <button
                        key={interest}
                        onClick={() => toggleInterest(interest)}
                        className={cn(
                          "px-4 py-2 rounded-full border text-sm transition-all",
                          isSelected 
                            ? "bg-blue-600 text-white border-blue-600" 
                            : "bg-background border-border hover:bg-muted"
                        )}
                      >
                        {interest}
                      </button>
                    );
                  })
                ) : (
                  <>
                    {profile.interests?.map(interest => (
                      <span key={interest} className="px-3 py-1.5 rounded-lg bg-muted text-sm font-medium">
                        {interest}
                      </span>
                    ))}
                    {(!profile.interests || profile.interests.length === 0) && (
                      <span className="text-sm text-muted-foreground italic">No interests selected.</span>
                    )}
                  </>
                )}
              </div>
            </div>
            
            <div className="pt-6 border-t border-border">
              <h3 className="text-lg font-bold text-red-600 mb-4">Danger Zone</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Once you delete your account, there is no going back. Please be certain.
              </p>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="px-4 py-2 rounded-xl border border-red-200 text-red-600 font-medium hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/20 transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> Delete Account
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-3xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-bold text-red-600 mb-2">Delete Account?</h3>
            <p className="text-muted-foreground mb-6">
              Are you sure you want to delete your account? This will permanently erase all your personalized settings, saved articles, and preferences. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={loading}
                className="px-4 py-2 rounded-xl font-medium hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={loading}
                className="px-4 py-2 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Yes, Delete My Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
