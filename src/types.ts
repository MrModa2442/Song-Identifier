export interface TrackInfo {
  found: boolean;
  confidence: number;
  songName: string;
  artist: string;
  album: string;
  releaseYear: string;
  genre: string;
  vibe: string;
  language: string;
  matchedLyrics: string;
  lyricsSnippet: string;
  description: string;
  funFact: string;
  similarSongs: Array<{
    songName: string;
    artist: string;
    reason: string;
  }>;
  acousticSource?: string;
  albumArt?: string;
}

export interface IdentificationHistoryItem {
  id: string;
  timestamp: string;
  type: "lyrics" | "media";
  inputSnippet: string; // The lyrics snippet or a placeholder like "Recorded Clip / Uploaded Video"
  track: TrackInfo;
}

export interface ChatMessage {
  id: string; // Document ID
  userId: string;
  userEmail: string;
  userName: string;
  text: string;
  createdAt: any; // Timestamp or date
  trackId: string; // 'global' or track signature
  songName?: string;
  artist?: string;
}

export interface UserProfile {
  id: string; // User ID / doc ID
  userId: string;
  userEmail: string;
  userName: string;
  bio?: string;
  updatedAt: any;
}

export interface MusicLike {
  id: string; // doc ID
  userId: string;
  userEmail: string;
  userName?: string;
  songName: string;
  artist: string;
  likedAt: any;
}

export interface DirectMessage {
  id: string; // doc id
  chatId: string; // sorted combination of user ids (e.g. uid1_uid2)
  senderId: string;
  senderName: string;
  receiverId: string;
  text: string;
  createdAt: any;
}

