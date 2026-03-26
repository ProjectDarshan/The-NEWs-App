import { GoogleGenAI, Type, Modality } from "@google/genai";
import { base64PcmToWavUrl } from "../lib/audioUtils";

export interface TimelineEvent {
  date: string;
  title: string;
  desc: string;
  impact: "high" | "medium" | "low";
  sentiment: "positive" | "negative" | "neutral";
}

export interface StoryArcData {
  title: string;
  description: string;
  sentiment: "positive" | "negative" | "mixed";
  timeline: TimelineEvent[];
  keyPlayers: { name: string; role: string; stance: string }[];
  predictions: string[];
}

export async function generateTimeline(articleTitle: string): Promise<StoryArcData> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const prompt = `Generate a detailed story arc timeline for the following news topic: "${articleTitle}".
  Use your knowledge to find real events from the last 6 months.
  Provide:
  - A title and description for the arc
  - A timeline of 4-6 key events with dates, descriptions, impact level, and sentiment
  - 3-4 key players with their roles and stances
  - 3 future predictions/things to watch`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            sentiment: { type: Type.STRING, enum: ["positive", "negative", "mixed"] },
            timeline: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.STRING },
                  title: { type: Type.STRING },
                  desc: { type: Type.STRING },
                  impact: { type: Type.STRING, enum: ["high", "medium", "low"] },
                  sentiment: { type: Type.STRING, enum: ["positive", "negative", "neutral"] }
                },
                required: ["date", "title", "desc", "impact", "sentiment"]
              }
            },
            keyPlayers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  role: { type: Type.STRING },
                  stance: { type: Type.STRING }
                },
                required: ["name", "role", "stance"]
              }
            },
            predictions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["title", "description", "sentiment", "timeline", "keyPlayers", "predictions"]
        }
      },
    });

    let text = response.text || "{}";
    return JSON.parse(text);
  } catch (error) {
    console.error("Error generating timeline:", error);
    throw error;
  }
}

export async function generateVideoSummary(
  articleTitle: string, 
  summary: string, 
  articleImage: string, 
  allImages: string[] = [], 
  aspectRatio: "16:9" | "9:16" = "9:16",
  language: string = "English",
  length: "15s" | "20s" | "30s" | "60s" = "30s"
): Promise<{ videoUrl: string; audioUrl: string; imageUrl?: string; images?: string[]; captions?: string[]; language?: string }> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  // 1. Generate better prompts using logic and reasoning
  let ttsScript = summary;
  let scenes: { prompt: string; caption: string; imageUrl?: string }[] = [];

  const sceneCount = length === "15s" ? 3 : length === "20s" ? 4 : length === "30s" ? 5 : 8;

  try {
    const promptGenResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the following news article title and summary. 
      Title: ${articleTitle}
      Summary: ${summary}
      
      Based on your analysis and the latest information from Google Search, provide a fast-paced, ${length} script for a news anchor to read. 
      Break this script down into ${sceneCount} distinct scenes. Keep the captions very brief and punchy.
      CRITICAL: The captions MUST be written in ${language}.
      For each scene, provide:
      1. A highly descriptive, visual prompt for an AI image generator (in English).
      2. The short caption (the actual words spoken in that scene, written in ${language}).
      3. A real image URL from your Google Search results that matches the scene (if you can find one in the search results or grounding data). If you cannot find a real image URL, leave it empty.
      
      Return the result strictly in JSON format with a "scenes" array containing objects with "prompt", "caption", and "imageUrl" keys. Do not include any markdown formatting or code blocks.`,
      config: {
        tools: [{ googleSearch: {} }],
        toolConfig: { includeServerSideToolInvocations: true },
        // We cannot use responseSchema with googleSearch tool, so we ask for JSON in the prompt
      }
    });

    // Extract JSON from the response text
    let text = promptGenResponse.text || "{}";
    // Clean up potential markdown formatting
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    // Try to extract just the JSON array if there's surrounding text
    const jsonMatch = text.match(/\{[\s\S]*"scenes"[\s\S]*\}/);
    if (jsonMatch) {
      text = jsonMatch[0];
    }
    
    const parsed = JSON.parse(text);
    if (parsed.scenes && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
      scenes = parsed.scenes;
      ttsScript = scenes.map(s => s.caption).join(" ");
    } else {
      throw new Error("Invalid JSON structure returned from AI");
    }
  } catch (err) {
    console.error("Failed to generate optimized video prompts, falling back to defaults", err);
    // Ensure we always have at least one scene with a caption
    const safeSummary = summary || articleTitle || "News update.";
    
    // Split by sentences to make better fallback scenes
    const sentences = safeSummary.match(/[^.!?]+[.!?]+/g) || [safeSummary];
    scenes = sentences.slice(0, 5).map((sentence, idx) => ({
      prompt: `Scene ${idx + 1}`,
      caption: sentence.trim() || "..."
    }));
    
    if (scenes.length === 0) {
      scenes = [{ prompt: "Scene 1", caption: safeSummary }];
    }
  }

  // 2. Use Real Images from the Article and Search
  let images: string[] = [];
  let captions: string[] = scenes.map(s => s.caption || "...");

  // Distribute available real images across the scenes
  const genericFallbackImage = "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop";
  const validArticleImage = articleImage && articleImage.startsWith('http') ? articleImage : genericFallbackImage;
  let validAllImages = allImages && allImages.length > 0 ? allImages.filter(img => img && img.startsWith('http')) : [];
  
  // If we don't have enough images, try to fetch from Wikipedia based on the title
  if (validAllImages.length < 3) {
    try {
      // Extract key terms from title (remove stop words)
      const stopWords = ['a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
      const terms = articleTitle.split(' ')
        .filter(w => !stopWords.includes(w.toLowerCase()) && w.length > 2)
        .slice(0, 3)
        .join(' ');
        
      if (terms) {
        const wikiRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(terms)}&gsrlimit=3&prop=pageimages&piprop=original&format=json&origin=*`);
        const wikiData = await wikiRes.json();
        
        if (wikiData.query && wikiData.query.pages) {
          const wikiImages = Object.values(wikiData.query.pages)
            .map((page: any) => page.original?.source)
            .filter(Boolean);
            
          if (wikiImages.length > 0) {
            validAllImages = [...validAllImages, ...wikiImages];
          }
        }
      }
    } catch (e) {
      console.error("Failed to fetch Wikipedia images", e);
    }
  }
  
  const availableImages = validAllImages.length > 0 ? validAllImages : [validArticleImage];
  
  for (let i = 0; i < scenes.length; i++) {
    // If the AI found a real image URL from search, use it, otherwise fallback to article images
    if (scenes[i].imageUrl && scenes[i].imageUrl!.startsWith('http')) {
      images.push(scenes[i].imageUrl!);
    } else {
      images.push(availableImages[i % availableImages.length]);
    }
  }

  // 3. Return the generated script and images (TTS will be handled by the browser)
  return { 
    videoUrl: "", 
    audioUrl: "",
    imageUrl: images[0] || articleImage,
    images,
    captions,
    language
  };
}

export async function queryNews(messages: {role: string, content: string}[]): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const formattedContents = messages.map(m => ({
    role: m.role === "ai" ? "model" : "user",
    parts: [{ text: m.content }]
  }));
  
  // Add system instruction to the last user message or as a separate config
  const systemInstruction = "You are a helpful AI news assistant. Provide clear, concise, and helpful answers. Keep your response very short (1-2 sentences maximum) unless the user explicitly asks you to elaborate or provide more details. Use your knowledge and Google Search to verify facts.";

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: formattedContents,
      config: {
        systemInstruction: systemInstruction,
        tools: [{ googleSearch: {} }],
        toolConfig: { includeServerSideToolInvocations: true }
      },
    });

    return response.text || "I couldn't find an answer to that.";
  } catch (error) {
    console.error("Error querying news:", error);
    return "Sorry, I encountered an error while processing your query.";
  }
}

export async function translateArticleContent(text: string, targetLanguage: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Translate the following news article text into ${targetLanguage}. Maintain the original formatting (paragraphs separated by double newlines). Do not add any extra commentary, just the translation.\n\nText to translate:\n${text}`,
    });
    return response.text || text;
  } catch (error) {
    console.error("Translation error:", error);
    return text;
  }
}
