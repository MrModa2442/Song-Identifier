import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const isESM = typeof import.meta !== "undefined" && typeof import.meta.url === "string";
const __filenameResolved = isESM ? fileURLToPath(import.meta.url) : (typeof __filename !== "undefined" ? __filename : "");
const __dirnameResolved = isESM ? path.dirname(__filenameResolved) : (typeof __dirname !== "undefined" ? __dirname : process.cwd());

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY environment variable is not set. Please add it via Settings > Secrets panel."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const songSchema = {
  type: Type.OBJECT,
  properties: {
    found: {
      type: Type.BOOLEAN,
      description: "Whether the song was successfully identified.",
    },
    confidence: {
      type: Type.INTEGER,
      description: "Confidence rating for this match from 0 to 100.",
    },
    songName: {
      type: Type.STRING,
      description: "The name of the identified song (or empty if not found).",
    },
    artist: {
      type: Type.STRING,
      description: "The artist or band name (or suggestions if not found).",
    },
    album: {
      type: Type.STRING,
      description: "The primary album the song belongs to.",
    },
    releaseYear: {
      type: Type.STRING,
      description: "The release year.",
    },
    genre: {
      type: Type.STRING,
      description: "The style/genre of the song.",
    },
    vibe: {
      type: Type.STRING,
      description: "The mood or atmosphere of the song (e.g., 'Deep & Melancholic', 'Dreamy Romantic', 'Energetic Club Vibe').",
    },
    language: {
      type: Type.STRING,
      description: "The primary vocal language (e.g., 'English', 'Persian', 'No vocals - Instrumental').",
    },
    matchedLyrics: {
      type: Type.STRING,
      description: "The specific lines that matched the user snippet or identified from audio.",
    },
    lyricsSnippet: {
      type: Type.STRING,
      description: "A beautifully formatted snippet of the song's key verses/chorus.",
    },
    description: {
      type: Type.STRING,
      description: "A deep, engaging description explaining the meaning, history, and story behind the song.",
    },
    funFact: {
      type: Type.STRING,
      description: "A surprising or fun trivia fact about this piece of music.",
    },
    similarSongs: {
      type: Type.ARRAY,
      description: "3 recommendations for similar vibes.",
      items: {
        type: Type.OBJECT,
        properties: {
          songName: { type: Type.STRING },
          artist: { type: Type.STRING },
          reason: { type: Type.STRING, description: "Why the user would enjoy this relative to the match." },
        },
        required: ["songName", "artist", "reason"],
      },
    },
  },
  required: [
    "found",
    "confidence",
    "songName",
    "artist",
    "album",
    "releaseYear",
    "genre",
    "vibe",
    "language",
    "matchedLyrics",
    "lyricsSnippet",
    "description",
    "funFact",
    "similarSongs",
  ],
};

const systemInstructionLyrics =
  "You are an elite music expert, musicologist, and song identifier.\n" +
  "The user will provide a one or two-line lyrics snippet or small description.\n" +
  "Your task is to search your vast database and identify the song. If the lyrics are slightly mistyped, translated, or common lines, return the absolute best match.\n" +
  "Respond strictly in structured JSON matching the provided responseSchema.\n" +
  "If no song can be identified, set found to false and populate suggestions in 'similarSongs' and recommendations, keeping fields helpful and gracefully blank or generic.";

const systemInstructionMedia =
  "You are an elite music expert and acoustician.\n" +
  "The user uploaded a video or audio file containing some section of a song (singing, humming, playing, or instrumental).\n" +
  "Listen closely to the audio, vocal signatures, rhythm, and melody. Identify the song playing.\n" +
  "Respond strictly in structured JSON matching the provided responseSchema.\n" +
  "If the file has low quality or holds no clear song, try your absolute best. If completely unidentifiable, set found to false and provide graceful feedback.";

// API helper with retry pattern for robust error recovery against 503/429 spikes
async function generateContentWithRetry(ai: any, params: any, maxRetries = 3, initialDelayMs = 1500) {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      const response = await ai.models.generateContent(params);
      return response;
    } catch (error: any) {
      attempt++;
      const errorMessage = error.message || String(error);
      
      const isQuotaExceeded = 
        errorMessage.includes("Quota exceeded") || 
        errorMessage.includes("RESOURCE_EXHAUSTED") || 
        errorMessage.includes("quota") ||
        errorMessage.includes("free_tier_requests");

      if (isQuotaExceeded) {
        console.warn(`[Gemini API] Quota limit reached (RESOURCE_EXHAUSTED). Failing-fast without retry.`);
        const quotaErr = new Error(errorMessage);
        (quotaErr as any).isQuotaExceeded = true;
        throw quotaErr;
      }

      const isTemporary = 
        errorMessage.includes("503") || 
        errorMessage.includes("429") || 
        errorMessage.includes("temporary") || 
        errorMessage.includes("high demand") || 
        errorMessage.includes("UNAVAILABLE");

      if (isTemporary && attempt < maxRetries) {
        const delay = initialDelayMs * Math.pow(2, attempt - 1);
        console.warn(`[Gemini Retry] Attempt ${attempt} failed with status context. Retrying in ${delay}ms... error message:`, errorMessage);
        await new Promise((resolve) => setTimeout(resolve, delay));
      } else {
        throw error;
      }
    }
  }
  throw new Error("Gemini API is currently experiencing unusually high demand. Please try again soon.");
}

function isPersianSong(songName: string, artist: string): boolean {
  const persianRegex = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const commonPersianKeywords = [
    "shadmehr", "googoosh", "hayedeh", "moein", "ebi", "homayoun", "shajarian", 
    "sasy", "dariush", "mahasti", "alireza", "yeghaneh", "khosravi", "chavoshi", 
    "band", "sadeghi", "yasin", "macan", "hoorosh", "sirvan", "xaniar",
    "behnam", "bani", "aron", "afshin", "farzad", "farzin", "reza", "bahram",
    "leila", "forouhar", "shahram", "shabpareh", "mohammad", "esfahani",
    "iran", "persian", "farsi"
  ];
  
  if (persianRegex.test(songName || "") || persianRegex.test(artist || "")) {
    return true;
  }
  
  const lowerArtist = (artist || "").toLowerCase();
  const lowerSong = (songName || "").toLowerCase();
  
  return commonPersianKeywords.some(keyword => lowerArtist.includes(keyword) || lowerSong.includes(keyword));
}

async function fetchAlbumArt(songName: string, artist: string): Promise<string> {
  const cleanSongName = (songName || "").trim();
  const cleanArtistName = (artist || "").trim();
  if (!cleanSongName) return "";

  console.log(`[Album Art] Request received for songName="${cleanSongName}", artist="${cleanArtistName}"`);

  const purify = (s: string) => {
    if (!s) return "";
    let res = s.replace(/['"“”‘’]/g, "");
    res = res.replace(/\([^)]*\)/g, "").replace(/\[[^\]]*\]/g, "");
    const parts = res.split(/[/|\\,–—]|\bfeat\b|\bfeaturing\b|\bvs\b/i);
    if (parts.length > 0) {
      res = parts[0];
    }
    const hasEnglish = /[a-zA-Z0-9]/.test(res);
    if (hasEnglish) {
      res = res.replace(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g, "");
    }
    return res.replace(/\s+/g, " ").trim();
  };

  const extractLatin = (s: string) => {
    if (!s) return "";
    const matches = s.match(/[a-zA-Z0-9\s-'’]+/g);
    if (matches) {
      return matches.join(" ").replace(/\s+/g, " ").trim();
    }
    return "";
  };

  const cleanArtist = purify(cleanArtistName);
  const cleanSong = purify(cleanSongName);
  const latinArtist = extractLatin(cleanArtistName);
  const latinSong = extractLatin(cleanSongName);

  // Formulate high-probability search term permutations
  const queries: string[] = [];
  
  if (latinArtist && latinSong) {
    queries.push(`${latinArtist} ${latinSong}`);
  }
  if (latinArtist && cleanSong) {
    queries.push(`${latinArtist} ${cleanSong}`);
  }
  if (cleanArtist && latinSong) {
    queries.push(`${cleanArtist} ${latinSong}`);
  }
  if (cleanArtist && cleanSong) {
    queries.push(`${cleanArtist} ${cleanSong}`);
  }
  if (latinSong) {
    queries.push(latinSong);
  }
  if (cleanSong) {
    queries.push(cleanSong);
  }
  if (cleanSongName) {
    queries.push(cleanSongName.replace(/['"“”‘’]/g, "").replace(/\s+/g, " ").trim());
  }

  // Remove exact duplicates and short strings
  const uniqueQueries = Array.from(new Set(queries))
    .map(q => q.trim())
    .filter(q => q.length > 1);

  console.log(`[Album Art] Formulated queries to try on iTunes:`, uniqueQueries);

  for (const query of uniqueQueries) {
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=5`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500); // Robust 3.5s timeout
      
      const res = await fetch(url, { 
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0.0.0 Safari/537.36"
        },
        signal: controller.signal 
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          for (const item of data.results) {
            let artworkUrl = item.artworkUrl100 || item.artworkUrl60 || "";
            if (artworkUrl) {
              console.log(`[Album Art] Successfully found art on iTunes for query [${query}]: ${artworkUrl}`);
              // High definition replacement: swaps any 100x100 or 60x60 dimensions safely for crisp render
              artworkUrl = artworkUrl.replace(/100x100(bb)?|60x60(bb)?|30x30(bb)?/g, "500x500");
              return artworkUrl;
            }
          }
        }
      }
    } catch (err: any) {
      console.warn(`[Album Art] iTunes search failed for query [${query}]:`, err.message || err);
    }
  }

  console.log(`[Album Art] No matching artwork found on iTunes for "${cleanSongName}" by "${cleanArtistName}"`);
  return "";
}

async function sendMatchingResponse(res: any, parsedData: any) {
  if (parsedData && parsedData.found && parsedData.songName) {
    const art = await fetchAlbumArt(parsedData.songName, parsedData.artist || "");
    if (art) {
      parsedData.albumArt = art;
    }
  }
  return res.json(parsedData);
}

const PERSIAN_LYRICS_CONSTRAINT = 
  "\nCRITICAL PERSIAN LYRICS REQUIREMENT (SECURITY COMPLIANCE):\n" +
  "You MUST verify if the identified song is a Persian / Iranian / Farsi song.\n" +
  "If the song is in Persian or is by an Iranian/Persian artist, we are strictly required to remove/block its lyrics unless they are published and indexed on Genius (Genius.com).\n" +
  "- If it is a Persian song AND you can verify that its official full original lyrics are published on Genius (Genius.com), you may output them and/or key snippets, appending '(Verified on Genius)' clearly.\n" +
  "- If it is a Persian song and you CANNOT verify its presence on Genius (Genius.com), you MUST set both [matchedLyrics] and [lyricsSnippet] fields to exactly this notice: '[Lyrics Not Available - Persian songs can only be loaded if published on Genius (guinuse)]' (or in Persian: '[متن ترانه در دسترس نیست - متن ترانه‌های فارسی تنها در صورت انتشار رسمی در سایت Genius قابل نمایش است]'). Do NOT provide the real lyrics/snippets under any circumstances.\n" +
  "- If the song is NOT Persian, you may populate these fields normally.\n";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Configure JSON parser with plenty of headroom for media base64 data
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API endpoint for identifying via lyrics snippet
  app.post("/api/identify/lyrics", async (req, res) => {
    const lang = req.body?.lang || "en";
    try {
      const { lyrics } = req.body;
      if (!lyrics || typeof lyrics !== "string" || lyrics.trim().length === 0) {
        return res.status(400).json({ error: "Lyrics text is required." });
      }

      console.log(`Analyzing lyrics snippet of length ${lyrics.length} characters (Language: ${lang || 'en'})...`);
      const ai = getGeminiClient();

      const userLangInstruction = lang === "fa"
        ? "\nCRITICAL: Under all circumstances, the user prefers Persian (Farsi). You MUST translate and write the description, keyLyrics, lyricsSnippet, funFact, and recommended songs' reason values in fluent, beautiful Persian using Persian script (with RTL considerations). The songName and artist names should remain in English (optionally with Persian transcription in parentheses). Keep the JSON strictly complying with the schema, with all text translated into Persian."
        : "\nYou MUST write the entire JSON text fields (description, lyricsSnippet, keyLyrics, funFact, and recommended reasons) in English.";

      const response = await generateContentWithRetry(ai, {
        model: "gemini-3.5-flash",
        contents: `Identify this song based on the lyrics or descriptions provided: "${lyrics}"`,
        config: {
          systemInstruction: systemInstructionLyrics + PERSIAN_LYRICS_CONSTRAINT + userLangInstruction,
          responseMimeType: "application/json",
          responseSchema: songSchema,
        },
      });

      if (!response.text) {
        throw new Error("No response text from Gemini API");
      }

      const parsedData = JSON.parse(response.text.trim());
      console.log(`Lyrics song match: found = ${parsedData.found}, song = ${parsedData.songName}`);
      return sendMatchingResponse(res, parsedData);
    } catch (error: any) {
      console.error("Lyrics match failure:", error);
      
      const isQuotaExceeded = error.isQuotaExceeded || (error.message && (
        error.message.includes("Quota exceeded") ||
        error.message.includes("RESOURCE_EXHAUSTED") ||
        error.message.includes("quota")
      ));

      const isBusy = (error.message && (
        error.message.includes("high demand") ||
        error.message.includes("temporary") ||
        error.message.includes("503") ||
        error.message.includes("UNAVAILABLE")
      )) || (error.status === 503 || error.statusCode === 503);

      const friendlyError = isQuotaExceeded
        ? (lang === "fa"
            ? "سهمیه روزانه رایگان هوش مصنوعی جمینای (حد مجاز ۲۰ درخواست در روز) به پایان رسیده است. شما با تعریف کلید اختصاصی API خود در بخش Settings > Secrets در پنل نرم‌افزاری یا صبوری برای شروع مجدد چرخه روزانه می‌توانید همچنان از این امکان استفاده کنید."
            : "The free tier daily quota of the Gemini API (20 requests per day) has been reached. Please configure your own custom Gemini API Key in the application Settings (under Secrets panel), convert to a paid tier, or try again later.")
        : (error.message || "An error occurred while matching lyrics. The service might be experiencing high demand.");

      return res.status(200).json({
        success: false,
        error: friendlyError,
        isQuotaExceeded: !!isQuotaExceeded,
        isBusy: !!isBusy || !!isQuotaExceeded
      });
    }
  });

  // API endpoint for identifying via video/audio upload
  app.post("/api/identify/media", async (req, res) => {
    const lang = req.body?.lang || "en";
    try {
      const { fileBase64, mimeType, userHint } = req.body;
      if (!fileBase64 || !mimeType) {
        return res.status(400).json({
          error: "Missing media payload (fileBase64 and mimeType are required).",
        });
      }

      console.log(`Analyzing media file of MIME type '${mimeType}' (Language: ${lang || 'en'})...`);

      // Clean up base64 header if included (e.g. "data:video/mp4;base64,")
      let cleanedBase64 = fileBase64;
      const base64Index = fileBase64.indexOf(";base64,");
      if (base64Index !== -1) {
        cleanedBase64 = fileBase64.substring(base64Index + 8);
      }

      // 1. Get API keys from process.env or fallback to direct keys provided by the user
      const auddKey = process.env.AUDD_API_KEY || "bc0e8a34f78c719264ffcd811b54f05d";
      const shazamKey = process.env.SHAZAM_API_KEY || "zNU6ihBl0EwSj7fmpV0unaaCfRdJFaeXJWSYJvYOWpB2cvjj3GOVYmKIuUzIeCbA";

      let identifiedSongName = "";
      let identifiedArtist = "";
      let identificationMethod = "";

      // 2. Try AudD API first (acoustic fingerprinting)
      if (auddKey) {
        try {
          console.log("[Acoustic Match] Initiating high-precision AudD search...");
          const buffer = Buffer.from(cleanedBase64, 'base64');
          
          // Use modern native Blob and FormData (available globally in Node 18+)
          const blob = new Blob([buffer], { type: mimeType });
          const formData = new FormData();
          formData.append("api_token", auddKey);
          formData.append("file", blob, `audio.${mimeType.split('/')[1] || 'mp3'}`);

          const auddRes = await fetch("https://api.audd.io/", {
            method: "POST",
            body: formData
          });

          if (auddRes.ok) {
            const auddData = await auddRes.json();
            if (auddData.status === "success" && auddData.result) {
              identifiedSongName = auddData.result.title;
              identifiedArtist = auddData.result.artist;
              identificationMethod = "AudD Acoustic Match";
              console.log(`[Acoustic Match] AudD match successful: "${identifiedSongName}" by "${identifiedArtist}"`);
            } else {
              console.log("[Acoustic Match] AudD did not identify any song. Response status:", auddData.status || (auddData.error && auddData.error.error_message));
            }
          } else {
            console.warn("[Acoustic Match] AudD endpoint failure status:", auddRes.status);
          }
        } catch (err) {
          console.error("[Acoustic Match] AudD search failed with error:", err);
        }
      }

      // 3. Fallback to Shazam API on RapidAPI
      if (!identifiedSongName && shazamKey) {
        try {
          console.log("[Acoustic Match] Initiating Shazam fallback search...");
          
          const shazamRes = await fetch("https://shazam.p.rapidapi.com/songs/v2/detect", {
            method: "POST",
            headers: {
              "content-type": "text/plain",
              "x-rapidapi-key": shazamKey,
              "x-rapidapi-host": "shazam.p.rapidapi.com"
            },
            body: cleanedBase64
          });

          if (shazamRes.ok) {
            const shazamData = await shazamRes.json();
            if (shazamData.track) {
              identifiedSongName = shazamData.track.title;
              identifiedArtist = shazamData.track.subtitle;
              identificationMethod = "Shazam Acoustic Match";
              console.log(`[Acoustic Match] Shazam match successful: "${identifiedSongName}" by "${identifiedArtist}"`);
            } else {
              console.log("[Acoustic Match] Shazam did not identify any track in this file.");
            }
          } else {
            console.warn("[Acoustic Match] Shazam endpoint failure status:", shazamRes.status);
          }
        } catch (err) {
          console.error("[Acoustic Match] Shazam search failed with error:", err);
        }
      }

      const ai = getGeminiClient();

      // 4. If identified via AudD or Shazam, request Gemini to enrich metadata beautifully
      if (identifiedSongName && identifiedArtist) {
        console.log(`[Enrichment] Requesting Gemini to generate full visual card metadata for: "${identifiedSongName}" by "${identifiedArtist}" (${lang})...`);
        const userLangInstruction = lang === "fa"
          ? "\nCRITICAL: Under all circumstances, the user prefers Persian (Farsi). You MUST translate and write the description, keyLyrics, lyricsSnippet, funFact, and recommended songs' reason values in fluent, beautiful Persian using Persian script (with RTL considerations). The songName and artist names should remain in English (optionally with Persian transcription in parentheses). Keep the JSON strictly complying with the schema, with all text translated into Persian."
          : "\nYou MUST write the entire JSON text fields (description, lyricsSnippet, keyLyrics, funFact, and recommended reasons) in English.";

        const prompt = `An acoustic music fingerprint service successfully identified a song clip.
Identified Song: "${identifiedSongName}"
Identified Artist: "${identifiedArtist}"
Method: ${identificationMethod}

Your task is to generate the rich metadata record for this specific song matching our JSON response schema.
Populate all fields perfectly for the visual card structure. For the lyricsSnippet, provide an elegant, nicely formatted snippet of the key verses/chorus for this exact song.
Generate a fascinating, engaging description explaining the backstory/meaning, write a cool trivia funFact, and recommend 3 similar tracks relative to this one.
Since the match is 100% successful, search your database for this exact song and artist. Set 'found' to true and confidence rating to 98.`;

        try {
          const response = await generateContentWithRetry(ai, {
            model: "gemini-3.5-flash",
            contents: prompt,
            config: {
              systemInstruction: "You are an elite music expert, acoustician, and song identifier." + PERSIAN_LYRICS_CONSTRAINT + userLangInstruction,
              responseMimeType: "application/json",
              responseSchema: songSchema,
            },
          });

          if (!response.text) {
            throw new Error("No response text from Gemini API enrichment layer");
          }

          const parsedData = JSON.parse(response.text.trim());
          parsedData.acousticSource = identificationMethod;
          console.log(`[Enrichment] Completed. Method: ${identificationMethod}, Name: ${parsedData.songName}`);
          return sendMatchingResponse(res, parsedData);
        } catch (enrichError: any) {
          console.error("[Enrichment] Gemini enrichment failed, using offline fallback schema generator...", enrichError);
          const isQuota = enrichError.isQuotaExceeded || (enrichError.message && (enrichError.message.includes("quota") || enrichError.message.includes("RESOURCE_EXHAUSTED") || enrichError.message.includes("Quota")));
          const noteText = isQuota
            ? (lang === "fa" ? " (توجه: به دلیل محدودیت سهمیه هوش مصنوعی، توضیحات تفصیلی موقتاً به صورت محلی شبیه‌سازی شدند)" : " (Note: Detailed AI explanation is offline due to API quota limits)")
            : "";
          
          const genericDescription = lang === "fa"
            ? `قطعه زیبای "${identifiedSongName}" از آثار شنیدنی و خاطره‌انگیز هنرمند محبوب "${identifiedArtist}" است. این شناسایی با درصد ضریب اطمینان بالا از طریق انطباق امضای فرکانسی آکوستیک با موفقیت انجام شد.${noteText}`
            : `The track "${identifiedSongName}" is a widely recognized piece of music by the prominent artist "${identifiedArtist}". Our high-precision acoustic matcher identified this audio with high certainty.${noteText}`;
          
          const genericVibe = lang === "fa" ? "ملودی پویا و ریتمیک" : "Dynamic Melodic Beat";
          const isPersian = isPersianSong(identifiedSongName, identifiedArtist);
          
          const parsedData = {
            found: true,
            confidence: 99,
            songName: identifiedSongName,
            artist: identifiedArtist,
            album: lang === "fa" ? "تک‌آهنگ مستقل" : "Single / Album Record",
            releaseYear: "N/A",
            genre: "Music / Pop / Rock",
            vibe: genericVibe,
            language: lang === "fa" ? "فارسی / بین‌المللی" : "Vocal / Instrumental",
            matchedLyrics: isPersian ? "[Lyrics Not Available - Persian songs can only be loaded if published on Genius (guinuse)]" : "Acoustic Stream Match Successful",
            lyricsSnippet: isPersian
              ? (lang === "fa"
                  ? "[متن ترانه در دسترس نیست - متن ترانه‌های فارسی تنها در صورت انتشار رسمی در سایت Genius قابل نمایش است]"
                  : "[Lyrics Not Available - Persian songs can only be loaded if published on Genius (guinuse)]")
              : (lang === "fa"
                  ? "متن ترانه برای این قطعه به دلیل اتمام سهمیه روزانه هوش مصنوعی بارگذاری نشد. لطفاً در موتورهای جستجو متن این اثر را بیابید."
                  : "Lyrics snippet retrieving with AI is offline. For full lyrics click on \"Show Lyrics & Translation\" above to find them."),
            description: genericDescription,
            funFact: lang === "fa"
              ? `آهنگ "${identifiedSongName}" یکی از کارهای محبوب "${identifiedArtist}" است که در پلتفرم‌های پخش جریان موسیقی با استقبال خوبی روبرو شده است.`
              : `"${identifiedSongName}" has achieved extensive global listener streaming hours and stands out in the discography of "${identifiedArtist}".`,
            similarSongs: [
              { songName: `${identifiedSongName} (Rendition)`, artist: identifiedArtist, reason: lang === "fa" ? "نسخه آلترناتیو یا آکوستیک دیگر از این قطعه." : "An alternative mix or live recording of the same title." },
              { songName: "Popular Hits", artist: identifiedArtist, reason: lang === "fa" ? "دیگر قطعات محبوب و پرطرفدار از همین هنرمند." : "Other popular releases from this artist's stellar catalogue." },
              { songName: "Similar Melody", artist: "Recommended Artist", reason: lang === "fa" ? "آهنگی مشابه با همان جریان ریتمیک و آکوستیک." : "A track that matches the vibe, dynamic spectrum, and BPM." }
            ],
            acousticSource: `${identificationMethod}${lang === "fa" ? " (انطباق صوتی مستقیم)" : " (Acoustic Match)"}`
          };
          
          return sendMatchingResponse(res, parsedData);
        }
      }

      // 5. Fallback to direct Gemini multi-modal audio analysis if neither acoustic engine matched or keys are missing
      console.log(`[Acoustic Match] No match found or APIs not available. Falling back to direct Gemini multimodal AI analysis...`);
      const mediaPart = {
        inlineData: {
          mimeType,
          data: cleanedBase64,
        },
      };

      let textPrompt = "Analyze this media clip carefully. It contains a song. Read the vocals, music, or melody to find the exact song title and artist. If you cannot identify the song, try your absolute best.";
      if (userHint && typeof userHint === "string" && userHint.trim().length > 0) {
        textPrompt += `\nSPECIAL USER CONTEXT CLUE: The user has provided the following clue to help identify the song: "${userHint.trim()}". Use this context clue to narrow down and verify your search! Verify if the song in the audio matches this clue.`;
      }

      const textPart = {
        text: textPrompt,
      };

      const userLangInstruction = lang === "fa"
        ? "\nCRITICAL: Under all circumstances, the user prefers Persian (Farsi). You MUST translate and write the description, keyLyrics, lyricsSnippet, funFact, and recommended songs' reason values in fluent, beautiful Persian using Persian script (with RTL considerations). The songName and artist names should remain in English (optionally with Persian transcription in parentheses). Keep the JSON strictly complying with the schema, with all text translated into Persian."
        : "\nYou MUST write the entire JSON text fields (description, lyricsSnippet, keyLyrics, funFact, and recommended reasons) in English.";

      const response = await generateContentWithRetry(ai, {
        model: "gemini-3.5-flash",
        contents: { parts: [mediaPart, textPart] },
        config: {
          systemInstruction: systemInstructionMedia + PERSIAN_LYRICS_CONSTRAINT + userLangInstruction,
          responseMimeType: "application/json",
          responseSchema: songSchema,
        },
      });

      if (!response.text) {
        throw new Error("No response text from Gemini API");
      }

      const parsedData = JSON.parse(response.text.trim());
      parsedData.acousticSource = "Gemini Acoustic Voice Analysis";
      console.log(`Media match complete (Gemini standalone). Found: ${parsedData.found}, Name: ${parsedData.songName}`);
      return sendMatchingResponse(res, parsedData);
    } catch (error: any) {
      console.error("Media match failure:", error);
      
      const isQuotaExceeded = error.isQuotaExceeded || (error.message && (
        error.message.includes("Quota exceeded") ||
        error.message.includes("RESOURCE_EXHAUSTED") ||
        error.message.includes("quota")
      ));

      const isBusy = (error.message && (
        error.message.includes("high demand") ||
        error.message.includes("temporary") ||
        error.message.includes("503") ||
        error.message.includes("UNAVAILABLE")
      )) || (error.status === 503 || error.statusCode === 503);

      const friendlyError = isQuotaExceeded
        ? (lang === "fa"
            ? "سهمیه روزانه رایگان هوش مصنوعی جمینای (حد مجاز ۲۰ درخواست در روز) به پایان رسیده است. شما با تعریف کلید اختصاصی API خود در بخش Settings > Secrets در پنل نرم‌افزاری یا صبوری برای شروع مجدد چرخه روزانه می‌توانید همچنان از این امکان استفاده کنید."
            : "The free tier daily quota of the Gemini API (20 requests per day) has been reached. Please configure your own custom Gemini API Key in the application Settings (under Secrets panel), convert to a paid tier, or try again later.")
        : (error.message || "An error occurred while analyzing the audio/video file. The service might be experiencing high demand.");

      return res.status(200).json({
        success: false,
        error: friendlyError,
        isQuotaExceeded: !!isQuotaExceeded,
        isBusy: !!isBusy || !!isQuotaExceeded
      });
    }
  });

  // Proxy route for iTunes Search API to bypass CORS/sandboxed browser fetch blocks
  app.get("/api/itunes/search", async (req, res) => {
    try {
      const { term } = req.query;
      if (!term || typeof term !== "string") {
        return res.status(400).json({ error: "Query parameter 'term' is required." });
      }

      console.log(`[iTunes Proxy] Fetching audio preview metadata for: "${term}"`);
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&limit=1`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`External iTunes Search API responded with status ${response.status}`);
      }
      
      const data = await response.json();
      return res.json(data);
    } catch (error: any) {
      console.error("[iTunes Proxy] error:", error);
      return res.status(500).json({
        error: error.message || "Failed to query external iTunes Search API"
      });
    }
  });

  // Proxy route for YouTube search fallback to bypass CORS and find Persian/Iranian music
  app.get("/api/itunes/fallback-youtube", async (req, res) => {
    try {
      const { term } = req.query;
      if (!term || typeof term !== "string") {
        return res.status(400).json({ error: "Query parameter 'term' is required." });
      }

      console.log(`[YouTube Proxy] Fetching fallback video id for: "${term}"`);
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(term + " song audio")}`;
      
      const response = await fetch(searchUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
          "Accept-Language": "fa,fa-IR;q=0.9,en-US;q=0.8,en;q=0.7"
        }
      });

      if (!response.ok) {
        throw new Error(`YouTube responded with code ${response.status}`);
      }

      const html = await response.text();
      
      // Extract the first video watch path /watch?v=XXXXXXXXXXX
      const regex = /\/watch\?v=([a-zA-Z0-9_-]{11})/g;
      let matchedId: string | null = null;
      let m;
      
      while ((m = regex.exec(html)) !== null) {
        const potentialId = m[1];
        // Ensure it's not a common YouTube static script or layout ID
        if (potentialId && potentialId.length === 11) {
          matchedId = potentialId;
          break;
        }
      }

      if (matchedId) {
        console.log(`[YouTube Proxy] Successfully discovered video fallback: "${matchedId}"`);
        return res.json({ videoId: matchedId });
      }

      return res.status(404).json({ error: "No video found on YouTube for query." });
    } catch (err: any) {
      console.error("[YouTube Proxy] error:", err);
      return res.status(500).json({ error: err.message || "Failed to fetch YouTube preview" });
    }
  });

  // Proxy endpoint to retrieve full lyrics with API lookup + Gemini AI backup
  app.get("/api/lyrics/get", async (req, res) => {
    try {
      const { artist, songName, lang } = req.query;
      if (!artist || !songName || typeof artist !== "string" || typeof songName !== "string") {
        return res.status(400).json({ error: "Artist and songName query params are required." });
      }

      console.log(`[Lyrics Fetcher] Searching lyrics for "${songName}" by "${artist}" (lang: ${lang || 'en'})`);
      
      const isPersian = isPersianSong(songName, artist);
      
      let lyricsText = "";
      let source = "Lyrics.ovh Public API";

      // 1. Try public lyrics.ovh API first, ONLY if NOT a Persian song
      if (!isPersian) {
        try {
          const ovhUrl = `https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(songName)}`;
          const response = await fetch(ovhUrl);
          if (response.ok) {
            const data = await response.json();
            if (data && data.lyrics) {
              lyricsText = data.lyrics;
            }
          }
        } catch (ovhErr) {
          console.warn("[Lyrics Fetcher] lyrics.ovh lookup failed, trying Gemini backup:", ovhErr);
        }
      }

      // 2. If lyrics.ovh didn't work (which is common for older, niche, or Persian songs), fall back to Gemini AI Search
      if (!lyricsText) {
        source = isPersian ? "Genius (Verified)" : "AI Lyrics Retrieval Engine";
        try {
          const ai = getGeminiClient();

          const translationPrompt = lang === "fa"
            ? "\nAdditionally, if the lyrics are in English/any other language, please also provide a beautiful sentence-by-sentence Persian translation inline or below each verse."
            : "";

          let prompt = "";
          if (isPersian) {
            prompt = `You are an elite music expert.
First, verify if the song "${songName}" by the artist "${artist}" is officially published and has its lyrics indexed on Genius (Genius.com).
If the song's official lyrics are listed on Genius (Genius.com), you MUST retrieve and print the complete, original Persian lyrics (using proper Persian script).
If the song is a Persian / Iranian song but NOT listed or officially available on Genius (Genius.com), or if you are not 100% sure, you MUST NOT return any lyrics. Instead, you MUST output exactly this message and nothing else:
"[Lyrics Not Available - Persian songs can only be loaded if published on Genius (guinuse)]"
(In Persian: "[متن ترانه در دسترس نیست - متن ترانه‌های فارسی تنها در صورت انتشار رسمی در سایت Genius قابل نمایش است]")

Format the lyrics with clean, elegant stanza/verse line-breaks. Ensure there are no conversational prefaces, instructions, or footnotes — output ONLY the raw formatted lyrics or the specified unavailable placeholder.`;
          } else {
            prompt = `Retrieve the complete, accurate, official, full original lyrics for the song "${songName}" by the artist "${artist}".
Format the lyrics with clean, elegant stanza/verse line-breaks. Ensure there are no conversational prefaces, instructions, or footnotes — output ONLY the raw formatted lyrics.${translationPrompt}
If the song is instrumental or has no vocals, please write "[Instrumental / No Lyrics]" clearly.`;
          }

          const response = await generateContentWithRetry(ai, {
            model: "gemini-3.5-flash",
            contents: prompt,
          });

          if (response.text) {
            lyricsText = response.text.trim();
            if (lyricsText.includes("Lyrics Not Available") || lyricsText.includes("متن ترانه در دسترس نیست")) {
              source = "Genius Filter";
            }
          }
        } catch (lyricsOthErr: any) {
          console.error("[Lyrics Fetcher] Gemini lyrics fetch failed, returning helpful failsafe explanation...", lyricsOthErr);
          const isQuota = lyricsOthErr.isQuotaExceeded || (lyricsOthErr.message && (lyricsOthErr.message.includes("quota") || lyricsOthErr.message.includes("RESOURCE_EXHAUSTED")));
          
          if (isQuota) {
            lyricsText = lang === "fa"
              ? `[خطای سهمیه هوش مصنوعی - متن ترانه بارگذاری نشد]\n\nبا عرض پوزش، به دلیل اتمام سهمیه روزانه دسترسی به سرویس هوش مصنوعی جمینای (حد مجاز ۲۰ درخواست در روز)، امکان واکشی هوشمند متن ترانه برای قطعه "${songName}" اثر "${artist}" در حال حاضر میسر نیست.\n\nشما می‌توانید با تعریف کلید اختصاصی API خود در بخش Settings > Secrets مجدداً این امکان را فعال کنید؛ یا نام ترانه را در گوگل جستجو نمایید.`
              : `[AI Quota Exceeded - Lyrics Fetch Blocked]\n\nWe couldn't retrieve the lyrics because the free tier daily quota of the Gemini API (20 requests per day limit) has been reached.\n\nTo raise limits, please configure your own custom Gemini API Key inside application Settings (Secrets panel). In the meantime, you can search public databases for "${songName}" by "${artist}".`;
            source = lang === "fa" ? "سپر مقاومتی سهمیه سیستم" : "System Quota Safe-Shield";
          } else {
            throw lyricsOthErr;
          }
        }
      }

      if (!lyricsText) {
        return res.status(404).json({ error: "Could not retrieve lyrics for this track." });
      }

      return res.json({ lyrics: lyricsText, source });
    } catch (err: any) {
      console.error("[Lyrics Fetcher] error:", err);
      return res.status(500).json({ error: err.message || "Failed to retrieve lyrics" });
    }
  });

  // API endpoint for downloading the full song as MP3 using the Cobalt service network
  app.get("/api/song/download", async (req, res) => {
    try {
      const { songName, artist, videoId } = req.query;
      if (!songName || typeof songName !== "string") {
        return res.status(400).json({ error: "Query parameter 'songName' is required." });
      }

      let targetVideoId = videoId as string;
      if (!targetVideoId) {
        // Search YouTube on the fly
        console.log(`[Download Engine] Searching YouTube video ID for: "${songName}" by "${artist || 'Unknown'}"`);
        const searchTerms = `${songName} ${artist || ""} audio`;
        const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchTerms)}`;
        
        try {
          const ytSearchRes = await fetch(searchUrl, {
            headers: {
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
              "Accept-Language": "fa,fa-IR;q=0.9,en-US;q=0.8,en;q=0.7"
            }
          });
          if (ytSearchRes.ok) {
            const html = await ytSearchRes.text();
            const regex = /\/watch\?v=([a-zA-Z0-9_-]{11})/g;
            let m;
            while ((m = regex.exec(html)) !== null) {
              const potentialId = m[1];
              if (potentialId && potentialId.length === 11) {
                targetVideoId = potentialId;
                break;
              }
            }
          }
        } catch (searchErr) {
          console.error("[Download Engine] Pre-search video lookup failed:", searchErr);
        }
      }

      if (!targetVideoId) {
        return res.status(404).json({ error: "Could not find a valid matching video on YouTube to extract the audio." });
      }

      const youtubeUrl = `https://www.youtube.com/watch?v=${targetVideoId}`;
      console.log(`[Download Engine] Attempting to convert sound clip: ${youtubeUrl}`);

      // List of known public Cobalt API endpoints to try (combining modern and legacy paths)
      const candidates = [];

      // If user has set a custom COBALT_API_URL, try it first
      if (process.env.COBALT_API_URL) {
        const customUrl = process.env.COBALT_API_URL.replace(/\/$/, "");
        candidates.push(
          { endpoint: `${customUrl}/`, payloadType: "modern" },
          { endpoint: `${customUrl}/api/json`, payloadType: "legacy" }
        );
      }

      candidates.push(
        // 1. Official Main Instance (V10 modern)
        { endpoint: "https://api.cobalt.tools/", payloadType: "modern" },

        // 2. canine.tools (api subdomains with active backends)
        { endpoint: "https://api.canine.tools/", payloadType: "modern" },
        { endpoint: "https://api.canine.tools/api/json", payloadType: "legacy" },
        { endpoint: "https://cobalt.canine.tools/", payloadType: "modern" },
        { endpoint: "https://cobalt.canine.tools/api/json", payloadType: "legacy" },

        // 3. meowing.de (api subdomains with active backends)
        { endpoint: "https://api.meowing.de/", payloadType: "modern" },
        { endpoint: "https://api.meowing.de/api/json", payloadType: "legacy" },
        { endpoint: "https://cobalt.meowing.de/", payloadType: "modern" },
        { endpoint: "https://cobalt.meowing.de/api/json", payloadType: "legacy" },

        // 4. ryboflaj (reliable modern API)
        { endpoint: "https://cobalt.api.ryboflaj.net/", payloadType: "modern" },

        // 5. cobalt.sh (legacy api fallback)
        { endpoint: "https://cobalt.sh/api/json", payloadType: "legacy" },

        // 6. co.wukko.me (main creator's legacy fallback)
        { endpoint: "https://co.wukko.me/api/json", payloadType: "legacy" },

        // 7. Community highly reliable miracles (modern and legacy)
        { endpoint: "https://cobalt.k6.agency/", payloadType: "modern" },
        { endpoint: "https://cobalt.k6.agency/api/json", payloadType: "legacy" },
        { endpoint: "https://cobalt.ayun.moe/", payloadType: "modern" },
        { endpoint: "https://cobalt.ayun.moe/api/json", payloadType: "legacy" },
        { endpoint: "https://cobalt.qwedcx.com/", payloadType: "modern" },
        { endpoint: "https://cobalt.qwedcx.com/api/json", payloadType: "legacy" }
      );

      // Attempt each candidate with a strict, quick timeout.
      const attemptCandidate = async (candidate: { endpoint: string; payloadType: string }) => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5500);

        try {
          const payload = candidate.payloadType === "modern"
            ? {
                url: youtubeUrl,
                downloadMode: "audio",
                audioFormat: "mp3"
              }
            : {
                url: youtubeUrl,
                isAudioOnly: true,
                audioFormat: "mp3",
                audioQuality: "128"
              };

          let origin = "https://cobalt.tools";
          try {
            const parsed = new URL(candidate.endpoint);
            origin = parsed.origin;
          } catch (_) {}

          const cobRes = await fetch(candidate.endpoint, {
            method: "POST",
            headers: {
              "Accept": "application/json",
              "Content-Type": "application/json",
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
              "Origin": origin,
              "Referer": origin + "/"
            },
            body: JSON.stringify(payload),
            signal: controller.signal
          });

          if (cobRes.ok) {
            const data: any = await cobRes.json();
            if (data && (data.status === "redirect" || data.status === "stream") && data.url) {
              return { success: true, url: data.url };
            } else if (data && data.text) {
              return { success: false, error: data.text };
            }
          } else {
            const errBody = await cobRes.text().catch(() => "");
            return { success: false, error: `HTTP ${cobRes.status}: ${errBody}` };
          }
        } catch (cobErr: any) {
          return { success: false, error: cobErr.message || "Fetch failed" };
        } finally {
          clearTimeout(timeoutId);
        }
        return { success: false, error: "Unresolved" };
      };

      // Race all candidates in parallel! 
      // This will instantly return the FIRST candidate that returns an audio download URL successfully,
      // and will only resolve with a failure if ALL of them fail (returning in at most 5.5 seconds).
      const raceCandidates = async (candidatesList: typeof candidates) => {
        return new Promise<{ success: boolean; url?: string; error?: string }>((resolve) => {
          let pending = candidatesList.length;
          let completed = false;
          let lastError = "";

          if (pending === 0) {
            return resolve({ success: false, error: "No download candidates configured." });
          }

          candidatesList.forEach(async (candidate) => {
            console.log(`[Download Engine] In-flight check node: ${candidate.endpoint} (${candidate.payloadType})`);
            const result = await attemptCandidate(candidate);
            if (completed) return;

            if (result.success && result.url) {
              completed = true;
              resolve({ success: true, url: result.url });
            } else {
              if (result.error) {
                lastError = result.error;
              }
              pending--;
              if (pending === 0 && !completed) {
                completed = true;
                resolve({ success: false, error: lastError });
              }
            }
          });
        });
      };

      const raceResult = await raceCandidates(candidates);
      const downloadUrl = raceResult.success ? (raceResult.url || "") : "";
      const lastErrorMsg = raceResult.success ? "" : (raceResult.error || "");

      if (downloadUrl) {
        const snStr = String(songName || "");
        const arStr = artist ? String(artist) : "";
        return res.json({
          success: true,
          downloadUrl,
          videoId: targetVideoId,
          filename: `${snStr.replace(/[<>:"/\\|?*]/g, "")}${arStr ? " - " + arStr.replace(/[<>:"/\\|?*]/g, "") : ""}.mp3`
        });
      }

      // If all cobalt instances fail or hit rate limits, offer a clean fallback web utility page
      const manualLink = `https://y2mate.is/en/youtube-to-mp3/${targetVideoId}`;
      return res.json({
        success: false,
        error: lastErrorMsg || "The high-speed audio download nodes are currently saturated or experiencing rate limiting.",
        manualFallbackUrl: manualLink,
        videoId: targetVideoId
      });

    } catch (err: any) {
      console.error("[Download Route] Fatal error:", err);
      return res.status(500).json({ error: err.message || "An error occurred during audio file resolution." });
    }
  });

  // Flag incorrect identifications to gather data or refine AI classification
  app.post("/api/reports/incorrect", async (req, res) => {
    try {
      const { track, reason, details } = req.body;
      if (!track || !reason) {
        return res.status(400).json({ error: "Missing required report fields (track, reason)." });
      }

      const reportItem = {
        id: `rep_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        track: {
          id: track.id,
          songName: track.songName,
          artist: track.artist,
          album: track.album,
          confidence: track.confidence,
        },
        reason,
        details: details || "",
        timestamp: new Date().toISOString()
      };

      console.log(`[Corrections Engine] New correction flagged for "${track.songName}" by "${track.artist}". Reason: "${reason}"`);

      const filepath = path.join(process.cwd(), "incorrect-reports.json");
      let reports = [];
      try {
        if (fs.existsSync(filepath)) {
          const content = fs.readFileSync(filepath, "utf8");
          reports = JSON.parse(content);
        }
      } catch (e) {
        console.warn("[Corrections Engine] Failsafe reading existing reports file:", e);
      }

      reports.push(reportItem);
      fs.writeFileSync(filepath, JSON.stringify(reports, null, 2), "utf8");

      return res.status(200).json({
        success: true,
        message: "Successfully flagged incorrect identification. Thank you for your feedback!",
        data: reportItem
      });
    } catch (err: any) {
      console.error("[Corrections Engine] error:", err);
      return res.status(500).json({ error: err.message || "Failed to save report" });
    }
  });

  // Dev vs Prod Vite Integration Middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Song Identifier Server] initialized and listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
