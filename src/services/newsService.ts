import { GoogleGenAI, Type } from "@google/genai";

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  category: string;
  time: string;
  image: string;
  allImages?: string[];
  aiRead: boolean;
  url?: string;
  aiInsight?: string;
}

export interface ArticleDetails {
  id: string;
  title: string;
  author: string;
  publisherLogo: string;
  date: string;
  readTime: string;
  image: string;
  content: string;
  aiSummary: string[];
  elements: {
    type: string; // "video" | "instagram" | "tweet" | "image"
    url: string;
  }[];
}

export async function fetchArticleDetails(id: string): Promise<ArticleDetails | null> {
  // Try to find the article in cache to get its title and summary
  let articleTitle = "";
  let articleSummary = "";
  let articleImage = "";
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith("news_cache_")) {
      try {
        const cached = JSON.parse(localStorage.getItem(key) || "[]");
        const found = cached.find((a: any) => a.id === id);
        if (found) {
          articleTitle = found.title;
          articleSummary = found.summary;
          articleImage = found.image;
          break;
        }
      } catch (e) {}
    }
  }

  if (!articleTitle) {
    // If we can't find it, we might just have to return null or a fallback
    console.warn("Article not found in cache");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const prompt = `Fetch the full details for the news article titled: "${articleTitle}".
  Summary: "${articleSummary}"
  
  Use your knowledge to find the actual article content, publisher details, and any embedded elements.
  
  Return a JSON object with the following structure:
  - "id": "${id}"
  - "title": The full article title
  - "author": The publisher name or author name
  - "publisherLogo": A URL to the publisher's logo (use a clear, real URL. If you cannot find one, return an empty string)
  - "date": The publication date (e.g., "Oct 24, 2026")
  - "readTime": Estimated read time (e.g., "5 min read")
  - "image": The exact, real image URL from the actual news article. Extract the main article image (e.g., the og:image) from the source website. Do NOT make up URLs. Do NOT use placeholder services. If you cannot find the real image URL from the article, return an empty string "".
  - "content": The full text of the article, separated by double newlines (\\n\\n) for paragraphs.
  - "aiSummary": An array of 3-4 bullet points summarizing the article.
  - "elements": An array of objects representing embedded media in the article. If you cannot find real ones, provide at least one relevant YouTube video URL and one relevant Twitter/X post URL. Each object should have:
      - "type": One of "video", "instagram", "tweet", or "image"
      - "url": The URL of the embedded media (e.g., "https://www.youtube.com/watch?v=...", "https://twitter.com/user/status/...")`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            author: { type: Type.STRING },
            publisherLogo: { type: Type.STRING },
            date: { type: Type.STRING },
            readTime: { type: Type.STRING },
            image: { type: Type.STRING },
            content: { type: Type.STRING },
            aiSummary: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            elements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  url: { type: Type.STRING }
                },
                required: ["type", "url"]
              }
            }
          },
          required: ["id", "title", "author", "publisherLogo", "date", "readTime", "image", "content", "aiSummary", "elements"]
        }
      },
    });

    let text = response.text || "{}";
    const details = JSON.parse(text) as ArticleDetails;
    if (articleImage) {
      details.image = articleImage;
    }
    return details;
  } catch (error) {
    console.error("Error fetching article details:", error);
    return null;
  }
}

// Helper to generate a cache key based on parameters
function getCacheKey(persona: string, interests: string[], location?: string, sources?: string[], searchQuery?: string, occupation?: string, placeOfWork?: string): string {
  const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const params = [date, persona, interests.join(','), location || '', (sources || []).join(','), searchQuery || '', occupation || '', placeOfWork || ''].join('|');
  return `news_cache_v8_${btoa(params)}`;
}

export async function fetchRealNews(persona: string, interests: string[], location?: string, sources?: string[], searchQuery?: string, occupation?: string, placeOfWork?: string): Promise<NewsArticle[]> {
  const cacheKey = getCacheKey(persona, interests, location, sources, searchQuery, occupation, placeOfWork);
  
  // Check cache first to reduce loading time
  const cachedData = localStorage.getItem(cacheKey);
  if (cachedData) {
    try {
      const parsed = JSON.parse(cachedData);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (e) {
      console.error("Failed to parse cached news", e);
    }
  }

  try {
    // 1. Fetch real news from RSS feeds
    let rssFeeds = [
      'http://feeds.bbci.co.uk/news/rss.xml',
      'https://techcrunch.com/feed/',
      'https://www.theverge.com/rss/index.xml',
      'https://feeds.npr.org/1001/rss.xml'
    ];

    let queryParts = [];
    if (location) queryParts.push(location);
    if (interests && interests.length > 0) queryParts.push(interests.join(' OR '));
    if (persona && persona !== 'general') queryParts.push(persona);
    if (occupation) queryParts.push(occupation);
    if (placeOfWork) queryParts.push(placeOfWork);

    if (searchQuery) {
      let finalQuery = searchQuery;
      if (queryParts.length > 0) {
        finalQuery = `${searchQuery} AND (${queryParts.join(' OR ')})`;
      }
      rssFeeds = [
        `https://news.google.com/rss/search?q=${encodeURIComponent(finalQuery)}`
      ];
    } else {
      if (queryParts.length > 0) {
        const query = queryParts.join(' ');
        rssFeeds = [
          `https://news.google.com/rss/search?q=${encodeURIComponent(query)}`,
          'http://feeds.bbci.co.uk/news/rss.xml' // Keep one general feed as fallback
        ];
      }
    }
    
    let allArticles: any[] = [];
    
    // Fetch from a couple of feeds to get a good mix
    for (const feed of rssFeeds.slice(0, 3)) {
      try {
        const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed)}`);
        const data = await res.json();
        if (data.items && Array.isArray(data.items)) {
          allArticles = [...allArticles, ...data.items];
        }
      } catch (e) {
        console.error("Failed to fetch RSS feed", feed, e);
      }
    }

    // Extract images from content if thumbnail is missing
    const articlesProcessed = allArticles.map(a => {
      let imageUrl = a.thumbnail || (a.enclosure && a.enclosure.link) || "";
      let allImages: string[] = [];
      if (imageUrl) allImages.push(imageUrl);
      
      // Try to extract from description or content
      const imgRegex = /<img[^>]+src="([^">]+)"/g;
      let match;
      while ((match = imgRegex.exec(a.description || a.content || "")) !== null) {
        if (match[1] && !allImages.includes(match[1])) {
          allImages.push(match[1]);
        }
      }

      if (!imageUrl && allImages.length > 0) {
        imageUrl = allImages[0];
      }

      return { ...a, extractedImage: imageUrl, allImages };
    });

    // Filter out articles that are too short or invalid
    const validArticles = articlesProcessed.filter(a => a.title && a.title.length > 10);
    
    if (validArticles.length === 0) {
      throw new Error("No valid articles found from RSS feeds");
    }
    
    // Prepare a simplified list for the AI to analyze
    const articleListForAI = validArticles.map((a, index) => ({
      index,
      title: a.title,
      description: a.description?.replace(/<[^>]*>?/gm, '').substring(0, 200) || ""
    }));

    // 2. Use Gemini to select the best articles and generate insights
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    let prompt = `You are a personalized AI news curator. Today is ${today}.
    Here is a list of real news articles fetched right now:
    ${JSON.stringify(articleListForAI)}
    
    `;

    if (searchQuery) {
      prompt += `Select the 4-5 articles that are MOST relevant to the search query: "${searchQuery}".`;
    } else {
      prompt += `Select the 4-5 articles that are MOST relevant to this user profile:
      Persona: ${persona}
      Interests: ${interests.join(", ")}
      ${location ? `Location: ${location}` : ""}`;
    }

    prompt += `
    For each selected article, provide:
    - "index": The exact index number from the list above.
    - "category": A short category (e.g., Tech, Markets, World, Politics).
    - "aiInsight": A full-on 1-point recap or a simple, powerful quote summarizing the core message of the article. Do not personalize it.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              index: { type: Type.INTEGER },
              category: { type: Type.STRING },
              aiInsight: { type: Type.STRING }
            },
            required: ["index", "category", "aiInsight"]
          }
        }
      },
    });

    let text = response.text || "[]";
    const selectedIndices = JSON.parse(text);

    // 3. Map the AI's selection back to the real articles
    const processedNews: NewsArticle[] = selectedIndices.map((selection: any) => {
      const realArticle = validArticles[selection.index];
      if (!realArticle) return null;
      
      // Use a generic news fallback if no image is found at all
      const imageUrl = realArticle.extractedImage || "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?q=80&w=1080&auto=format&fit=crop";
      const allImages = realArticle.allImages?.length > 0 ? realArticle.allImages : [imageUrl];
      
      return {
        id: `article-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        title: realArticle.title,
        summary: realArticle.description?.replace(/<[^>]*>?/gm, '').substring(0, 150) + "...",
        category: selection.category || "News",
        time: "Just now", // RSS feeds are recent
        image: imageUrl,
        allImages: allImages,
        url: realArticle.link,
        aiRead: true,
        aiInsight: selection.aiInsight
      };
    }).filter(Boolean);

    if (processedNews.length > 0) {
      localStorage.setItem(cacheKey, JSON.stringify(processedNews));
      return processedNews;
    }
    
    throw new Error("No articles processed");
  } catch (error) {
    console.error("Error fetching real news:", error);
    // Fallback to dummy data if API fails
    return [
      {
        id: "1",
        title: "Global Markets Rally on Tech Earnings",
        summary: "Major indices hit record highs as big tech companies report better-than-expected quarterly results.",
        category: "Markets",
        time: "1h ago",
        image: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?q=80&w=1200&auto=format&fit=crop",
        aiRead: true,
        aiInsight: "As an investor, these tech earnings could impact your portfolio's growth trajectory."
      },
      {
        id: "2",
        title: "New AI Regulations Proposed in EU",
        summary: "The European Union is drafting new rules to govern the use of generative AI in critical infrastructure.",
        category: "Tech",
        time: "3h ago",
        image: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?q=80&w=1200&auto=format&fit=crop",
        aiRead: true,
        aiInsight: "This regulation might affect the compliance requirements for your tech startup."
      }
    ];
  }
}
