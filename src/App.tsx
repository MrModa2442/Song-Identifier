import React, { useState, useEffect, useRef } from "react";
import {
  Music,
  Search,
  FileVideo,
  FileAudio,
  Upload,
  Mic,
  Square,
  RefreshCw,
  History,
  Sparkles,
  Clock,
  Compass,
  BookOpen,
  Book,
  HelpCircle,
  Info,
  ExternalLink,
  Check,
  Copy,
  Trash2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  ArrowRight,
  Disc,
  X,
  AlertCircle,
  Zap,
  Sun,
  Moon,
  User,
  Flame,
  Award,
  Edit2,
  Share2,
  Download,
  Heart,
  MessageSquare,
  Users,
  ArrowLeft,
  Send
} from "lucide-react";
import { TrackInfo, IdentificationHistoryItem, ChatMessage, UserProfile, MusicLike, DirectMessage } from "./types";
import { motion } from "motion/react";
import { auth, db, googleAuthProvider, handleFirestoreError, OperationType } from "./firebase";
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInAnonymously } from "firebase/auth";
import { collection, query, orderBy, limit, addDoc, onSnapshot, serverTimestamp, where, doc, setDoc, deleteDoc } from "firebase/firestore";

// Dynamic translation dictionary supporting English and Persian (Farsi)
const TRANSLATIONS = {
  en: {
    title: "Song Identifier",
    subtitle: "Created by melvin",
    statusBadge: "Acoustic Neural Parsing Active",
    lyricsTab: "Identify lyrics",
    mediaTab: "Sound or Video clip",
    mediaHintLabel: "Acoustic Hints (Optional Clues)",
    mediaHintPlaceholder: "e.g. Female vocals, 80s Rock, heard in movie x, lyrics containing 'sunset'...",
    mediaHintTips: "Providing text hints helps the AI verify exact tracks during fallback deep-analysis.",
    lyricsLabel: "Enter a phrase or some lines",
    lyricsPlaceholder: "e.g. 'I wanna dynamic, rock with ya, late night jam...' or describing the atmosphere...",
    lyricsTips: "Provide as many words as you remember",
    lyricsChars: "chars",
    lyricsBtn: "Identify Song",
    lyricsBtnAnalyzing: "Analyzing Lyrics...",
    mediaLiveTitle: "Record audio clip live",
    mediaLiveDesc: "Hum, record the song playing in your room, or speak the lyrics clearly. Singing works best.",
    mediaLiveClick: "Click to record mic audio",
    mediaLiveRecording: "Recording: ",
    mediaLiveStop: "Stop Recording",
    mediaLiveReady: "Recorded Clip ready",
    mediaLiveAnalyze: "Analyze Recording",
    mediaOrFile: "Or upload video/audio file",
    mediaDragText: "Drag & drop or browse files",
    mediaUploadSpecs: "Max 22MB • Supported: MP4, WebM, MP3, WAV, M4A",
    tipsHeader: "Tips for identification:",
    tips1: "Lyrics search works great even with slightly typed typos.",
    tips2: "When recording, try isolating background noise for best voice rendering.",
    tips3: "Video files will have their audio channel parsed and identified directly by Gemini.",
    historyTitle: "Your Session History",
    historyEmpty: "Your past queries and successfully identified tracks will appear right here.",
    historyClear: "Clear",
    analyzingTitleLyrics: "Analyzing Lyrics Input...",
    analyzingTitleMedia: "Analyzing Voice or Video...",
    analyzingTaskLyrics: "Parsing lyrics indexes...",
    analyzingTaskMedia: "Parsing the audio wavelengths...",
    analyzingStepLyrics: "Cross-referencing matching texts against rhyme patterns with Gemini AI.",
    analyzingStepMedia: "Decoding vocal signatures, ambient hums, or instrumentals from this media clip.",
    noSongTitle: "No Identified Song",
    noSongDesc: "Type a line or two of lyrics or upload/record a short clip. The Gemini parser will evaluate and display the identified song name instantly.",
    vibe: "Vibe & Mood",
    language: "Language",
    year: "Year",
    confidence: "Confidence",
    matchedLyricsLabel: "Acoustic/Lyrics Match:",
    keyLyricsLabel: "Key Lyrics Verse / Chorus",
    watchStudyLabel: "Watch or study the track:",
    storyHeader: "About this Song & Musical Backstory",
    triviaHeader: "Trivia Fact:",
    recHeader: "We recommend these similar tracks",
    footerText: "Song Identifier Tool • Generative Acoustics via Gemini Audio Telemetry.",
    footerCredits: "© 2026 Cosmic Musicologists. All lyrics indices parsed offline and validated live.",
    matchFound: "Match FOUND",
    closeBtn: "Close and Identify Another",
    untraceableMelody: "Untraceable Melody",
    suggestedAlternatives: "Suggested Alternatives",
    ambientUnidentified: "Ambient / Unidentified Melody",
    acousticSpecimenShort: "Acoustic specimen is too short or obscured",
    albumLabel: "Album",
    retryNow: "Retry Now",
    backendAutotry: "The backend has built-in automatic retries, but clicking here triggers an immediate retry request.",
    busyErrorTitle: "Gemini Service is Temporarily Busy",
    analysisInterrupted: "Analysis Interrupted",
    optionLabel: "Option",
    byLabel: "by",
    lyricsInputError: "Please type a phrase, chorus line, or some description of the song lyrics.",
    lightTheme: "Light Mode",
    darkTheme: "Dark Mode",
    limitationsHeader: "AI Service & Model Limitations",
    limitationsRateTitle: "API Rate limits & Plans",
    limitationsRateDesc: "The Free API tier enforces a limit of 15 queries per minute (RPM). If you hit this limit, please wait a moment before trying again.",
    limitationsAudioTitle: "Acoustic / Media Boundaries",
    limitationsAudioDesc: "Audio or video uploads must be under 20MB and less than 60 seconds. Ambient recordings require clear sound with low background noise.",
    limitationsModelTitle: "Model Speculations",
    limitationsModelDesc: "Gemini utilizes deep acoustic neural matching. It provides intelligent recommendations but may speculate on obscure tunes or songs lacking lyrics.",
    profileHeading: "User Profile Dashboard",
    profileNameLabel: "Your Explorer Name",
    profileNamePlaceholder: "Enter your name...",
    profileVibeLabel: "Your Favorite Genre/Vibe",
    profileVibePlaceholder: "e.g. Synthwave, Rock, Chill...",
    profileEditBtn: "Edit Profile",
    profileSaveBtn: "Save Profile",
    profileStatsHeader: "Explorer Statistics",
    profileStatTotalQueried: "Total Queries",
    profileStatSuccessMatches: "Successful Matches",
    profileStatStreak: "Visit Streak",
    profileStatJoined: "Joined On",
    profileDays: "Days",
    profileActiveExplorerStatus: "Acoustic Rank",
    profileRankNovice: "Novice Listener",
    profileRankIntermediate: "Sound Pioneer",
    profileRankExpert: "Grand Musicologist",
    profileAvatarLabel: "Select Musical Mascot Avatar",
    defaultProfileName: "Profile",
    defaultProfileVibe: "Not set",
    profileToggleTooltip: "Toggle Profile Dashboard",
    dataWarningTitle: "Local Sandbox Storage & Data Loss Alert",
    dataWarningIntro: "Because this app respects your absolute privacy, all search histories, personalized Explorer profiles, badges, and streaks are stored entirely inside your browser's Local Storage sandbox, not on external server databases.",
    dataWarningOccasionsTitle: "Your custom stats and history will be cleared on these occasions:",
    dataWarningPointIncognito: "Incognito or Private Windows: Once you close the tab or browser, standard browser parameters wipe all local caching instantly.",
    dataWarningPointClearCache: "Clearing Site / Browser Cache: Removing your history or selecting 'Clear active cookie and site data' triggers local storage resets.",
    dataWarningPointDeviceBrowser: "Device/Browser Isolation: Since entries are localized to this browser, they won't carry over if you open the app on another phone or computer.",
    dataWarningPointManualReset: "Manual Log Deletion: Manually clicking the trash icon to clear your local session logs.",
    dataWarningButtonDismiss: "I Understand & Accept",
    shareBtn: "Share Result",
    shareCopied: "Copied!",
    playPreview: "Play Preview",
    pausePreview: "Pause Preview",
    previewTitle: "Song Preview (30s)",
    previewNotFound: "No Apple Music / iTunes audio preview found for this track.",
    previewLoading: "Loading audio preview...",
    youtubeTitle: "Video Preview (YouTube Match)",
    youtubeNotFound: "No video preview play stream found.",
    youtubeLoading: "Searching YouTube fallback preview...",
    showFullLyricsBtn: "Show Full Lyrics",
    hideFullLyricsBtn: "Hide Full Lyrics",
    lyricsSourceLabel: "Source: ",
    lyricsFetchLoading: "Retrieving full song lyrics from external servers...",
    lyricsFetchError: "Failed to load full lyrics. Please try again.",
    networkFetchError: "Connection failure (Failed to fetch). The backend server may be offline, restarting, or your uploaded file may be too large. Please try again in a few seconds.",
    reportIncorrectBtn: "Report Incorrect",
    reportTitle: "Flag Inaccurate Identification",
    reportReasonLabel: "What seems to be incorrect?",
    reportReasonWrongSong: "Wrong Song Name",
    reportReasonWrongArtist: "Incorrect Artist",
    reportReasonWrongLyrics: "Inaccurate Lyrics Snippet",
    reportReasonBadPreview: "Broken or Wrong Video Preview",
    reportReasonOther: "Other Mismatches / Feedback",
    reportDetailsPlaceholder: "Provide correct song/artist info or streaming links (optional)...",
    reportSubmitBtn: "Submit Feedback",
    reportSubmitting: "Saving correction telemetry...",
    reportSuccess: "Thank you! Your feedback has been logged to improve acoustic model training dataset.",
    reportCancelBtn: "Cancel",
    downloadTitle: "Download Full Song",
    downloadInstructions: "To download this song, copy the YouTube link below and paste it in Y2mate (or any YouTube converter of your choice).",
    copyLinkBtn: "Copy YouTube Link",
    copiedLinkBtn: "Copied!",
    openY2mateBtn: "Open Y2mate Converter",
    chatTab: "Live Lounges 💬",
    chatLoungeTitle: "Cosmic Music Lounges",
    chatGlobalRoom: "Global Fan Lounge",
    chatTrackRoom: "Track Room: ",
    chatSignInPrompt: "Unlock Cosmic Music Lounges",
    chatSignInDesc: "Sign in securely with Google to chat in real-time with other music discoverers globally and inside track-specific rooms.",
    chatSignInBtn: "Sign In with Google",
    chatSignOutBtn: "Sign Out",
    chatInputPlaceholder: "Share song vibes, chat, or request tracks...",
    chatSendBtn: "Send Message",
    chatNoMessages: "No cosmic messages yet in this lounge. Be the first to start the vibe!",
    chatShareTrack: "Share active song to this lounge",
    socialProfileTitle: "Explorer Profile",
    socialDiscoveryTitle: "Music Explorers Directory",
    socialEditProfile: "Edit My Profile",
    socialSaveProfile: "Save Profile",
    socialBioPlaceholder: "Write something about your music taste...",
    socialLikeSongBtn: "Like this Song ❤️",
    socialUnlikeSongBtn: "Unlike this Song 💔",
    socialNoLikes: "No liked songs added to this profile yet.",
    socialLikesCount: "Likes",
    socialDirectMessage: "Direct Message",
    socialDmWith: "Chatting with ",
    socialDmPlaceholder: "Type a private message...",
    socialDmNoMessages: "No private messages yet. Say hello and find matching music tastes!",
    socialBackToDirectory: "Back to Directory",
    socialOnlineStatus: "Active",
    authEmailLabel: "Email Address",
    authPasswordLabel: "Password",
    authSignInWithEmail: "Sign In with Email",
    authSignUpWithEmail: "Create Account (Email)",
    authOrSeparator: "OR",
    authAnonymousBtn: "Enter as Guest (Instant)",
    authToggleToSignUp: "Don't have an email account? Sign up here",
    authToggleToSignIn: "Already have an email account? Sign in here",
  },
  fa: {
    title: "شناساگر ترانه و آهنگ",
    subtitle: "ساخته شده توسط ملوین (Created by melvin)",
    statusBadge: "رسیور شنیداری با فرکانس زنده فعال است",
    lyricsTab: "شناسایی با شعر و متن ترانه",
    mediaTab: "بارگذاری فیلم یا کلیپ صوتی",
    mediaHintLabel: "سرنخ‌های فرعی (دلخواه)",
    mediaHintPlaceholder: "مثلا: صدای خواننده زن، پاپ ملایم جدید، آهنگ ترند اینستاگرام، متن 'دوستت دارم'...",
    mediaHintTips: "ارائه سرنخ متنی به هوش مصنوعی کمک می‌کند در صورت یافت نشدن اثر چاپی، قطعه را حدس بزند.",
    lyricsLabel: "متن شعر یا بیتی از ترانه‌ای که بلدید را بنویسید",
    lyricsPlaceholder: "مثلا: 'تو از چشمای من خوندی...' یا اتمسفر و هم‌خوانی آهنگ را بنویسید...",
    lyricsTips: "هر بخش یا کلمه‌ای که یادتان هست را تایپ کنید",
    lyricsChars: "حرف",
    lyricsBtn: "آنالیز و جستجوی آهنگ",
    lyricsBtnAnalyzing: "در حال پردازش ترانه...",
    mediaLiveTitle: "ضبط صدای محیط یا زمزمه",
    mediaLiveDesc: "آهنگ را پخش کنید، یا خودتان زمزمه کنید یا بخوانید. با صدای رسا بخوانید تا تحلیل صدای خوانده‌شده بهتر باشد.",
    mediaLiveClick: "کلیک کنید تا از میکروفون ضبط کنید",
    mediaLiveRecording: "مدت زمان ضبط: ",
    mediaLiveStop: "توقف ضبط صدا",
    mediaLiveReady: "ترک صوتی با موفقیت ضبط شد",
    mediaLiveAnalyze: "تحلیل سریع ترک صوتی",
    mediaOrFile: "یا فایل صوتی/ویدیو آپلود کنید",
    mediaDragText: "فایل تصویری یا صوتی را به اینجا بکشید یا انتخاب کنید",
    mediaUploadSpecs: "حداکثر ۲۲ مگابایت • فرمت‌ها: MP4، WebM، MP3، WAV، M4A",
    tipsHeader: "راهکارهای بهینه‌سازی جستجو:",
    tips1: "می‌توانید کلمات را به صورت فینگلیش یا فارسی بنویسید، جمینای هر دو را آنالیز می‌کند.",
    tips2: "هنگام ضبط صدا سعی کنید صدای اضافی فضا و نویز محیط را به حداقل برسانید.",
    tips3: "شما می‌توانید ویدیوها را مستقیم بفرستید؛ هوش مصنوعی صوت را استخراج و مقایسه می‌کند.",
    historyTitle: "تاریخچه کل کاوش‌های اخیر",
    historyEmpty: "آهنگ‌ها و سوابق شناسایی شده شما در این بخش تاریخچه ثبت می‌شوند.",
    historyClear: "پاکسازی",
    analyzingTitleLyrics: "درحال بررسی متن شعر ترانه...",
    analyzingTitleMedia: "درحال اسکن صدای فایل صوتی یا تصویری شما...",
    analyzingTaskLyrics: "بایت‌های الگوهای قافیه‌ای...",
    analyzingTaskMedia: "طول موجهای صوتی و آکوستیک زنده...",
    analyzingStepLyrics: "انطباق متن شعر با بانک ترانه‌های جهان در موتور گوگل جمینای.",
    analyzingStepMedia: "بررسی فرکانسهای خواننده، تارهای صوتی، سازها و نوانس صوتی از کلیپ فرستاده‌شده.",
    noSongTitle: "آهنگی شناسایی نشد",
    noSongDesc: "کافیست خطی از ترانه را در تب مجاور بنویسید یا یک فایل کوتاه آپلود/ضبط کنید تا جمینای فوراً کل موزیک را پیدا کند.",
    vibe: "حس و حال و اتمسفر (Vibe)",
    language: "زبان اثر (Language)",
    year: "سال عرضه",
    confidence: "ضریب اطمینان تطبیق",
    matchedLyricsLabel: "تطابق بخش صوتی و شعر:",
    keyLyricsLabel: "بخش انتخابی از شعر و متن ترانه اصلی",
    watchStudyLabel: "شنیدن یا خرید آهنگ در بسترها:",
    storyHeader: "داستان ساخت آهنگ و معنای هنری پشت آن",
    triviaHeader: "دانستنیهای جالب:",
    recHeader: "آهنگ‌های مشابه و هم‌خانواده پیشنهادی",
    footerText: "سامانه پایش هوشمند موسیقی • آنالیز نغمه‌ها فرکانس‌محور با جمینای ۳.۵.",
    footerCredits: "© ۲۰۲۶ موسیقی‌شناسان کاسمیک. تمامی اطلاعات ترانه‌ها به روز واکشی می‌شوند.",
    matchFound: "آهنگ پیدا شد",
    closeBtn: "بستن و شناسایی آهنگ دیگر",
    untraceableMelody: "آهنگ قابل ردیابی نیست",
    suggestedAlternatives: "جایگزین‌های پیشنهادی",
    ambientUnidentified: "موزیک بی‌کلام یا غیرقابل شناسایی",
    acousticSpecimenShort: "طول اثر ضبط‌شده بسیار کوتاه یا ناواضح است",
    albumLabel: "آلبوم",
    retryNow: "تلاش مجدد فوری",
    backendAutotry: "سیستم دارای قابلیت شبیه‌سازی مجدد خودکار با تاخیر است؛ اما این دکمه سریعاً ارتباط مجدد برقرار می‌سازد.",
    busyErrorTitle: "سرور جمینای موقتاً پر بار و شلوغ است",
    analysisInterrupted: "عملیات شناسایی متوقف شد",
    optionLabel: "آهنگ پیشنهادی",
    byLabel: "اثری از",
    lyricsInputError: "لطفا چند کلمه، خط یا مطلع ترانه را بنویسید تا جستجو آغاز شود.",
    lightTheme: "پوسته روشن",
    darkTheme: "پوسته تیره",
    limitationsHeader: "محدودیت‌های سرویس و مدل هوش مصنوعی",
    limitationsRateTitle: "محدودیت نرخ درخواست‌ها (Rate Limits)",
    limitationsRateDesc: "پوسته رایگان API محدودیت ۱۵ درخواست در دقیقه (RPM) را اعمال می‌کند. در صورت مواجهه با محدودیت، چند ثانیه صبوری کنید.",
    limitationsAudioTitle: "محدودیت‌های صوت و رسانه",
    limitationsAudioDesc: "فایل‌های صوتی یا تصویری ارسالی باید کمتر از ۲۰ مگابایت و زیر ۶۰ ثانیه باشند. ضبط زنده نیز به بستر کم‌نویز نیاز دارد.",
    limitationsModelTitle: "برآورد و گمانه‌زنی مدل",
    limitationsModelDesc: "جمینای از انطباق مایکرو-فرکانس عمیق استفاده می‌کند؛ لذا بسیار دقیق است اما در ترانه‌های بسیار گمنام ممکن است گمانه‌زنی کند.",
    profileHeading: "داشبورد حساب کاربری",
    profileNameLabel: "نام کاوشگر موسیقی شما",
    profileNamePlaceholder: "نام خود را اینجا بنویسید...",
    profileVibeLabel: "سبک و حس‌وحال مورد علاقه",
    profileVibePlaceholder: "مثلا راک، سنتی، پاپ، الکترونیک...",
    profileEditBtn: "ویرایش حساب",
    profileSaveBtn: "ذخیره تغییرات",
    profileStatsHeader: "آمار و ارقام کاوشگری",
    profileStatTotalQueried: "مجموع دفعات جستجو",
    profileStatSuccessMatches: "تطابق‌های موفق",
    profileStatStreak: "پیوستگی حضور (Streak)",
    profileStatJoined: "عضویت از",
    profileDays: "روز",
    profileActiveExplorerStatus: "درجه شنیداری شما",
    profileRankNovice: "شنونده‌ی تازه‌کار",
    profileRankIntermediate: "پیشگام نغمه‌ها",
    profileRankExpert: "استاد بزرگ موسیقی‌شناس",
    profileAvatarLabel: "انتخاب آواتار موزیکال",
    defaultProfileName: "پروفایل",
    defaultProfileVibe: "ثبت نشده",
    profileToggleTooltip: "تغییر وضعیت نمایش پروفایل",
    dataWarningTitle: "یادآوری ماندگاری داده‌ها و حفظ حریم خصوصی مستقل",
    dataWarningIntro: "به جهت احترام کامل به حریم خصوصی شما، تمام لاگ‌های مربوط به آهنگ‌ها، نشان‌ها و اطلاعات نمایه کاربری شما صرفاً درون حافظه محلی مرورگر فعلی شما (Local Storage) ذخیره می‌شود و هیچ پایگاه داده ابری مجزایی وجود ندارد.",
    dataWarningOccasionsTitle: "اطلاعات، آمار و تاریخچه‌ی شما در هر یک از شرایط زیر مفقود یا پاک خواهد شد:",
    dataWarningPointIncognito: "پنجره‌های وب‌گردی ناشناس (Incognito/Private): تب‌های ناشناس تمام حافظه موقت و کش فضا را بلافاصله پس از بستن شدن تب یا پنجره مرورگر، به کل پاکسازی می‌کنند.",
    dataWarningPointClearCache: "پاک‌سازی حافظه کش و کوکی‌های مرورگر: اقدام به پاک کردن کوکی‌ها یا اطلاعات وب‌سایت‌ها از تنظیمات مرورگر، کل حافظه را صفر خواهد کرد.",
    dataWarningPointDeviceBrowser: "تغییر دستگاه یا نرم‌افزار مرورگر: داده‌ها به این مرورگر قفل هستند؛ لذا در صورت باز کردن سایت با گوشی، تبلت یا مرورگر دیگر، اطلاعات لود نخواهند شد.",
    dataWarningPointManualReset: "پاک‌سازی تایید شده دستی: استفاده فیزیکی از دکمه‌ی پاک‌سازی تاریخچه کاوش‌های اخیر در پنل کناری.",
    dataWarningButtonDismiss: "متوجه شدم و تایید می‌کنم",
    shareBtn: "اشتراک‌گذاری نتیجه",
    shareCopied: "کپی شد!",
    playPreview: "پخش دمو",
    pausePreview: "توقف دمو",
    previewTitle: "پیش‌نمایش ترانه (۳۰ ثانیه)",
    previewNotFound: "پیش‌نمایش صوتی برای این ترانه در آیتیونز پیدا نشد.",
    previewLoading: "در حال دریافت دمو ترانه...",
    youtubeTitle: "پیش‌نمایش ویدیو (یافت شده در یوتیوب)",
    youtubeNotFound: "ویدیو یا دمو مناسبی در یوتیوب یافت نشد.",
    youtubeLoading: "در حال جستجوی موزیک‌ویدیو یا دمو در یوتیوب...",
    showFullLyricsBtn: "نمایش متن کامل شعر و ترانه",
    hideFullLyricsBtn: "پنهان کردن متن کامل ترانه",
    lyricsSourceLabel: "منبع دریافت: ",
    lyricsFetchLoading: "در حال استعلام و دریافت متن کامل ترانه از پایگاه دادگان...",
    lyricsFetchError: "امکان دریافت متن ترانه در حال حاضر میسر نشد. لطفا دوباره تلاش کنید.",
    networkFetchError: "خطا در اتصال شبکه (عدم برقراری ارتباط). ممکن است سرور موقتاً خاموش یا در حال راه‌اندازی باشد، یا حجم فایل ارسالی بسیار زیاد است. لطفاً چند لحظه دیگر تمرکز کنید یا فایل کوچکتری انتخاب کنید.",
    reportIncorrectBtn: "گزارش اشتباه",
    reportTitle: "ثبت گزارش اشکال در شناسایی",
    reportReasonLabel: "چه تغییری یا مغایرتی نیاز است؟",
    reportReasonWrongSong: "عنوان آهنگ اشتباه است",
    reportReasonWrongArtist: "خواننده/هنرمند اشتباه است",
    reportReasonWrongLyrics: "متن شعر یا بخش انتخابی اشتباه است",
    reportReasonBadPreview: "پخش پیش‌نمایش ویدیو معیوب یا نادرست است",
    reportReasonOther: "سایر مغایرت‌ها و نیاز به اصلاح کلی",
    reportDetailsPlaceholder: "مشخصات صحیح، لینک‌های صحیح آهنگ را وارد کنید (اختیاری)...",
    reportSubmitBtn: "ثبت و ارسال گزارش",
    reportSubmitting: "در حال ثبت اطلاعات گزارش در سرور مرکزی...",
    reportSuccess: "با تشکر فراوان! گزارش شما ذخیره شد و مستقیما برای کالیبره کردن مدل تطبیق صوتی به فید داده‌ها اضافه شد.",
    reportCancelBtn: "انصراف",
    downloadTitle: "دانلود آهنگ کامل",
    downloadInstructions: "برای دانلود آهنگ، لینک یوتیوب زیر را کپی کنید و در سایت Y2mate (یا هر مبدل دلخواه دیگر) وارد کنید.",
    copyLinkBtn: "کپی لینک یوتیوب",
    copiedLinkBtn: "کپی شد!",
    openY2mateBtn: "ورود به سایت Y2mate",
    chatTab: "تالار گفتگو 💬",
    chatLoungeTitle: "تالارهای گفتگوی موسیقی کاسمیک",
    chatGlobalRoom: "تالار گفتگوی عمومی",
    chatTrackRoom: "اتاق گفتگوی آهنگ: ",
    chatSignInPrompt: "ورود به تالارهای گفتگوی زنده",
    chatSignInDesc: "برای شروع گپ زدن زنده با علاقه‌مندان موسیقی و پیوستن به اتاق‌های اختصاصی آهنگ‌ها، با حساب گوگل وارد شوید.",
    chatSignInBtn: "ورود آسان با حساب گوگل",
    chatSignOutBtn: "خروج از حساب",
    chatInputPlaceholder: "حس و حال موسیقی را بنویسید یا گپ بزنید...",
    chatSendBtn: "ارسال پیام",
    chatNoMessages: "هنوز پیامی در این تالار ارسال نشده است. اولین نفری باشید که پیام می‌دهد!",
    chatShareTrack: "اشتراک‌گذاری آهنگ فعال در این تالار",
    socialProfileTitle: "پروفایل کاوشگر موسیقی",
    socialDiscoveryTitle: "بخش کاوشگران موسیقی",
    socialEditProfile: "ویرایش پروفایل من",
    socialSaveProfile: "ذخیره تغییرات",
    socialBioPlaceholder: "کمی درباره سلیقه موسیقی خود بنویسید...",
    socialLikeSongBtn: "پسندیدن این آهنگ ❤️",
    socialUnlikeSongBtn: "حذف از پسندیده‌ها 💔",
    socialNoLikes: "هنوز هیچ آهنگی به علاقه‌مندی‌ها اضافه نشده است.",
    socialLikesCount: "آهنگ‌های پسندیده",
    socialDirectMessage: "پیام خصوصی",
    socialDmWith: "گفتگو با ",
    socialDmPlaceholder: "پیام خصوصی بنویسید...",
    socialDmNoMessages: "هنوز پیام خصوصی ارسال نشده است. گفتگو را شروع کنید!",
    socialBackToDirectory: "بازگشت به کاوشگران",
    socialOnlineStatus: "فعال",
    authEmailLabel: "آدرس ایمیل",
    authPasswordLabel: "رمز عبور",
    authSignInWithEmail: "ورود با ایمیل",
    authSignUpWithEmail: "ساخت حساب جدید با ایمیل",
    authOrSeparator: "یا",
    authAnonymousBtn: "ورود فوری به عنوان کاوشگر مهمان",
    authToggleToSignUp: "حساب کاربری ایمیل ندارید؟ ثبت‌نام",
    authToggleToSignIn: "حساب کاربری ایمیل دارید؟ ورود",
  }
};

export default function App() {
  // App Language State: Defaults to English ('en')
  const [lang, setLang] = useState<"en" | "fa">("en");

  // Melvin's Magic Creator features
  const [melvinSecretCount, setMelvinSecretCount] = useState(0);
  const [warpVinyl, setWarpVinyl] = useState(false);
  const warpTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [activeVisualizerBars, setActiveVisualizerBars] = useState<number[]>(Array(18).fill(25));
  const melvinCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mParticlesRef = useRef<Array<{
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    alpha: number;
    rotation: number;
    spin: number;
    text: string;
    color: string;
  }>>([]);

  const playMelvinChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 880.00, 1046.50, 1318.51];
      
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gainNode.gain.setValueAtTime(0, now + idx * 0.08);
        gainNode.gain.linearRampToValueAtTime(0.08, now + idx * 0.08 + 0.04);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.6);
        
        if (panner) {
          const panVal = -1 + (idx / (freqs.length - 1)) * 2;
          panner.pan.setValueAtTime(panVal, now + idx * 0.08);
          osc.connect(panner);
          panner.connect(gainNode);
        } else {
          osc.connect(gainNode);
        }
        
        gainNode.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.65);
      });
    } catch (e) {
      console.warn("Melvin chime failed:", e);
    }
  };

  const triggerMelvinBlast = (e: React.MouseEvent) => {
    setMelvinSecretCount(prev => prev + 1);
    playMelvinChime();
    
    // Play with high rotating warp speed on vinyl disc
    setWarpVinyl(true);
    if (warpTimeoutRef.current) clearTimeout(warpTimeoutRef.current);
    warpTimeoutRef.current = setTimeout(() => setWarpVinyl(false), 3000);
    
    // Position of input click, or fallback
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    
    const chars = ["🎵", "🎶", "✨", "🎸", "🎹", "🥁", "🎛️", "👑", "🎧", "🔊", "🔮", "⚡"];
    const colors = ["#818cf8", "#6366f1", "#a78bfa", "#22d3ee", "#34d399", "#fb7185", "#fbbf24"];
    
    for (let i = 0; i < 35; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 4;
      mParticlesRef.current.push({
        id: Math.random(),
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (Math.random() * 4 + 3),
        size: Math.random() * 14 + 14,
        alpha: 1.0,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.25,
        text: chars[Math.floor(Math.random() * chars.length)],
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
  };

  // Canvas render animation loop
  useEffect(() => {
    const canvas = melvinCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    
    let animId: number;
    
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const particles = mParticlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.vx *= 0.98;
        p.rotation += p.spin;
        p.alpha -= 0.015;
        
        if (p.alpha <= 0 || p.y > canvas.height + 50) {
          particles.splice(i, 1);
          continue;
        }
        
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        
        ctx.font = `bold ${p.size}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.fillText(p.text, 0, 0);
        ctx.restore();
      }
      animId = requestAnimationFrame(draw);
    };
    
    animId = requestAnimationFrame(draw);
    
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  const s = TRANSLATIONS[lang]; // active language strings shorthand

  // App Theme State: Defaults to dark
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    const savedTheme = localStorage.getItem("song_id_theme") as "light" | "dark" | null;
    if (savedTheme) {
      setTheme(savedTheme);
    }
  }, []);

  const handleToggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    localStorage.setItem("song_id_theme", nextTheme);
  };

  const isLight = theme === "light";

  // Light/Dark responsive styles
  const styleBgMain = isLight ? "bg-[#f8fafc] text-slate-800" : "bg-[#070913] text-[#f1f3f9]";
  const styleCard = isLight ? "bg-white border-slate-200/80 shadow-md" : "bg-[#0b0d1e] border-white/10 shadow-2xl";
  const styleSubCard = isLight ? "bg-slate-50 border-slate-200/50 text-slate-700" : "bg-[#05060d] border-white/5 text-white";
  const styleTextTitle = isLight ? "text-slate-900" : "text-white";
  const styleTextDesc = isLight ? "text-slate-600" : "text-white/70";
  const styleTextMuted = isLight ? "text-slate-400" : "text-white/40";
  const styleTextLabel = isLight ? "text-slate-500" : "text-white/30";
  const styleBorder = isLight ? "border-slate-200/70" : "border-white/5";
  const styleInput = isLight ? "bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:ring-1 focus:ring-indigo-500" : "bg-[#05060d] border-white/10 text-white placeholder-white/20 focus:ring-1 focus:ring-indigo-500";
  const stylePillBg = isLight ? "bg-slate-100 border border-slate-200/90" : "bg-[#0b0c1b] border border-white/5";
  const styleTabActive = isLight ? "text-indigo-600 bg-white border-b-2 border-indigo-600 font-semibold" : "text-white bg-[#0b0d1e] border-b-2 border-indigo-500";
  const styleTabInactive = isLight ? "text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100/50" : "text-white/40 hover:text-white/70 bg-[#090b18]/60";

  // Active UI tabs
  const [activeTab, setActiveTab] = useState<"lyrics" | "audio" | "chat">("lyrics");

  // --- FIREBASE LIVE CHAT & AUTH ---
  const [fbUser, setFbUser] = useState<any | null>(null);
  const [fbAuthLoading, setFbAuthLoading] = useState(true);
  const [selectedChatRoom, setSelectedChatRoom] = useState<"global" | "track" | "social">("global");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInputText, setChatInputText] = useState("");
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showAuthTroubleshooting, setShowAuthTroubleshooting] = useState(false);

  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [isAuthSignUpMode, setIsAuthSignUpMode] = useState(false);
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);

  // --- SOCIAL NETWORKING, LIKES, PROFILES & DIRECT MESSAGING ---
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [viewedProfile, setViewedProfile] = useState<UserProfile | null>(null);
  const [allLikes, setAllLikes] = useState<MusicLike[]>([]);
  const [myLikes, setMyLikes] = useState<MusicLike[]>([]);
  
  const [activeDmRecipient, setActiveDmRecipient] = useState<UserProfile | null>(null);
  const [dmMessages, setDmMessages] = useState<DirectMessage[]>([]);
  const [dmInputText, setDmInputText] = useState("");
  const [isSendingDm, setIsSendingDm] = useState(false);

  const [isEditingDbProfile, setIsEditingDbProfile] = useState(false);
  const [editUserName, setEditUserName] = useState("");
  const [editBio, setEditBio] = useState("");

  const getSanitizedTrackId = (track: TrackInfo | null): string => {
    if (!track || !track.found) return "global";
    const raw = `${track.artist}_${track.songName}`;
    return raw.replace(/[^a-zA-Z0-9_\-]/g, "_").slice(0, 100).toLowerCase() || "unknown";
  };


  // Input states
  const [lyricsInput, setLyricsInput] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mediaHint, setMediaHint] = useState("");
  const [fileError, setFileError] = useState("");

  // Recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordingError, setRecordingError] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Application general workflows
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisType, setAnalysisType] = useState<"lyrics" | "media">("lyrics");
  const [analysisStep, setAnalysisStep] = useState("");
  const [apiError, setApiError] = useState("");
  const [isBusyError, setIsBusyError] = useState(false);
  const [lastAction, setLastAction] = useState<{ type: "lyrics" | "media"; data?: Blob | File; name?: string } | null>(null);
  const [activeTrack, setActiveTrack] = useState<TrackInfo | null>(null);
  const [activeInputSnippet, setActiveInputSnippet] = useState("");
  const [copiedSongId, setCopiedSongId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // iTunes Preview player states
  const [itunesPreviewUrl, setItunesPreviewUrl] = useState<string | null>(null);
  const [itunesIsPlaying, setItunesIsPlaying] = useState<boolean>(false);
  const [itunesIsLoading, setItunesIsLoading] = useState<boolean>(false);
  const [itunesProgress, setItunesProgress] = useState<number>(0);
  const [itunesDuration, setItunesDuration] = useState<number>(0);
  const [itunesCurrentTime, setItunesCurrentTime] = useState<number>(0);
  const [itunesVolume, setItunesVolume] = useState<number>(0.8);
  const [itunesMuted, setItunesMuted] = useState<boolean>(false);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Equalizer spectrum update loop linked to itunesIsPlaying
  useEffect(() => {
    let animId: number;
    let lastTime = 0;
    
    const updateBars = (time: number) => {
      if (itunesIsPlaying) {
        if (time - lastTime > 60) {
          setActiveVisualizerBars(() => 
            Array.from({ length: 18 }, () => Math.floor(Math.random() * 85) + 15)
          );
          lastTime = time;
        }
        animId = requestAnimationFrame(updateBars);
      } else {
        // Slow decay to static standby heights
        setActiveVisualizerBars((prev) => 
          prev.map(b => Math.max(8, b - 3))
        );
        animId = requestAnimationFrame(updateBars);
      }
    };
    
    animId = requestAnimationFrame(updateBars);
    return () => cancelAnimationFrame(animId);
  }, [itunesIsPlaying]);

  // --- FIREBASE SYNC EFFECTS & ACTIONS ---
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeTab === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, activeTab]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      setFbAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!fbUser) {
      setChatMessages([]);
      return;
    }

    const currentRoomId = selectedChatRoom === "global" ? "global" : getSanitizedTrackId(activeTrack);
    const messagesCol = collection(db, "chat_messages");
    
    // Listen to real-time chat messages. We fetch the last 150 messages and do in-memory
    // room filtering to completely avoid "Query requires an index" errors for developers.
    const q = query(
      messagesCol,
      orderBy("createdAt", "desc"),
      limit(150)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetched: ChatMessage[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          fetched.push({
            id: docSnap.id,
            userId: data.userId || "",
            userEmail: data.userEmail || "",
            userName: data.userName || "",
            text: data.text || "",
            createdAt: data.createdAt ? data.createdAt.toDate() : new Date(),
            trackId: data.trackId || "global",
            songName: data.songName,
            artist: data.artist,
          });
        });
        
        // Filter room in-memory, order from oldest to newest (chronological chat flow)
        const sorted = fetched
          .filter((msg) => msg.trackId === currentRoomId)
          .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

        setChatMessages(sorted);
      },
      (error) => {
        console.error("Firestore real-time snapshot listener error:", error);
        handleFirestoreError(error, OperationType.LIST, "chat_messages");
      }
    );

    return () => unsubscribe();
  }, [fbUser, selectedChatRoom, activeTrack]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (e: any) {
      console.error("Sign-in failed:", e);
      let errMsg = "unknown_error";
      if (e && typeof e === "object") {
        if (e.code === "auth/unauthorized-domain") {
          errMsg = "unauthorized_domain";
        } else if (e.code === "auth/popup-blocked") {
          errMsg = "popup_blocked";
        } else if (e.code === "auth/popup-closed-by-user") {
          errMsg = "popup_closed";
        } else if (e.message && e.message.includes("unauthorized")) {
          errMsg = "unauthorized_domain";
        } else {
          errMsg = e.code || e.message || "unknown_error";
        }
      }
      setAuthError(errMsg);
      setShowAuthTroubleshooting(true);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail || !authPassword) return;
    setAuthError(null);
    setIsAuthSubmitting(true);
    try {
      if (isAuthSignUpMode) {
        await createUserWithEmailAndPassword(auth, authEmail, authPassword);
      } else {
        await signInWithEmailAndPassword(auth, authEmail, authPassword);
      }
      setAuthEmail("");
      setAuthPassword("");
    } catch (err: any) {
      console.error("Email authentication failed:", err);
      let errMsg = err.code || err.message || "unknown_error";
      if (err.code === "auth/weak-password") {
        errMsg = lang === "fa" ? "رمز عبور باید حداقل ۶ کاراکتر باشد" : "Password should be at least 6 characters";
      } else if (err.code === "auth/email-already-in-use") {
        errMsg = lang === "fa" ? "این ایمیل قبلاً ثبت نام شده است" : "This email is already in use";
      } else if (err.code === "auth/invalid-email") {
        errMsg = lang === "fa" ? "آدرس ایمیل نامعتبر است" : "Invalid email address";
      } else if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
        errMsg = lang === "fa" ? "ایمیل یا رمز عبور اشتباه است" : "Invalid email or wrong password";
      }
      setAuthError(errMsg);
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleAnonymousAuth = async () => {
    setAuthError(null);
    setIsAuthSubmitting(true);
    try {
      await signInAnonymously(auth);
    } catch (err: any) {
      console.error("Anonymous sign-in failed:", err);
      const errMsg = err.code || err.message || "unknown_error";
      setAuthError(errMsg);
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Sign-out failed:", e);
    }
  };

  const handleSendMessage = async (customShareTrack?: { songName: string; artist: string }) => {
    if (!fbUser) return;
    
    const isShare = !!customShareTrack;
    const currentRoomId = selectedChatRoom === "global" ? "global" : getSanitizedTrackId(activeTrack);
    
    const textToSend = isShare 
      ? `🎶 [Shared Identified Song] "${customShareTrack!.songName}" by ${customShareTrack!.artist}`
      : chatInputText.trim();
      
    if (!textToSend && !isShare) return;
    
    setIsSendingMessage(true);
    const pathForWrite = "chat_messages";
    try {
      const payload: any = {
        userId: fbUser.uid,
        userEmail: fbUser.email || "anonymous@cosmusic.net",
        userName: myProfile?.userName || fbUser.displayName || fbUser.email?.split("@")[0] || "Explorer",
        text: textToSend,
        createdAt: serverTimestamp(),
        trackId: currentRoomId,
      };
      
      if (isShare && customShareTrack) {
        payload.songName = customShareTrack.songName;
        payload.artist = customShareTrack.artist;
      }
      
      const messagesCol = collection(db, "chat_messages");
      await addDoc(messagesCol, payload);
      
      if (!isShare) {
        setChatInputText("");
      }
    } catch (error) {
      console.error("Failed to write to chat_messages collection:", error);
      handleFirestoreError(error, OperationType.CREATE, pathForWrite);
    } finally {
      setIsSendingMessage(false);
    }
  };

  // --- SOCIAL MUTUAL LIKES, PROFILES & PEER DM EFFECTS ---

  // 1. Sync & Bootstrap Current User's Profile
  useEffect(() => {
    if (!fbUser) {
      setMyProfile(null);
      return;
    }
    
    const profileRef = doc(db, "user_profiles", fbUser.uid);
    const unsubscribeMyProfile = onSnapshot(profileRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setMyProfile({
          id: snapshot.id,
          userId: data.userId || "",
          userEmail: data.userEmail || "",
          userName: data.userName || "",
          bio: data.bio || "",
          updatedAt: data.updatedAt,
        });
      } else {
        // Auto-create initial profile for the first time
        const initialProfile = {
          userId: fbUser.uid,
          userEmail: fbUser.email || "anonymous@cosmusic.net",
          userName: fbUser.displayName || fbUser.email?.split("@")[0] || "Explorer",
          bio: "Fascinated by Cosmic Melodies 🌌",
          updatedAt: serverTimestamp(),
        };
        setDoc(profileRef, initialProfile).catch((err) => {
          console.error("Error creating initial profile:", err);
        });
      }
    }, (error) => {
      console.error("Error listening to profile:", error);
    });

    return () => unsubscribeMyProfile();
  }, [fbUser]);

  // 2. Sync Profiles Directory
  useEffect(() => {
    if (!fbUser) {
      setAllProfiles([]);
      return;
    }

    const profilesCol = collection(db, "user_profiles");
    const q = query(profilesCol, limit(100));
    
    const unsubscribeAllProfiles = onSnapshot(q, (snapshot) => {
      const profiles: UserProfile[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        profiles.push({
          id: docSnap.id,
          userId: data.userId || "",
          userEmail: data.userEmail || "",
          userName: data.userName || "",
          bio: data.bio || "",
          updatedAt: data.updatedAt,
        });
      });
      setAllProfiles(profiles);
    }, (error) => {
      console.error("Error loading profiles directory:", error);
      handleFirestoreError(error, OperationType.LIST, "user_profiles");
    });

    return () => unsubscribeAllProfiles();
  }, [fbUser]);

  // 3. Sync Liked Music Collection
  useEffect(() => {
    if (!fbUser) {
      setAllLikes([]);
      setMyLikes([]);
      return;
    }

    const likesCol = collection(db, "music_likes");
    const q = query(likesCol, orderBy("likedAt", "desc"), limit(150));
    
    const unsubscribeAllLikes = onSnapshot(q, (snapshot) => {
      const fetchedLikes: MusicLike[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        fetchedLikes.push({
          id: docSnap.id,
          userId: data.userId || "",
          userEmail: data.userEmail || "",
          userName: data.userName || "",
          songName: data.songName || "",
          artist: data.artist || "",
          likedAt: data.likedAt ? data.likedAt.toDate() : new Date(),
        });
      });
      setAllLikes(fetchedLikes);
      setMyLikes(fetchedLikes.filter((l) => l.userId === fbUser.uid));
    }, (error) => {
      console.error("Error syncing music likes:", error);
      handleFirestoreError(error, OperationType.LIST, "music_likes");
    });

    return () => unsubscribeAllLikes();
  }, [fbUser]);

  // 4. Sync Peer Direct Messages
  useEffect(() => {
    if (!fbUser || !activeDmRecipient) {
      setDmMessages([]);
      return;
    }

    const chatId = [fbUser.uid, activeDmRecipient.userId].sort().join("_");
    const dmsCol = collection(db, "direct_messages");
    const q = query(
      dmsCol, 
      where("chatId", "==", chatId), 
      orderBy("createdAt", "asc"), 
      limit(100)
    );

    const unsubscribeDms = onSnapshot(q, (snapshot) => {
      const msgs: DirectMessage[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        msgs.push({
          id: docSnap.id,
          chatId: data.chatId || "",
          senderId: data.senderId || "",
          senderName: data.senderName || "",
          receiverId: data.receiverId || "",
          text: data.text || "",
          createdAt: data.createdAt ? data.createdAt.toDate() : new Date(),
        });
      });
      setDmMessages(msgs);
    }, (error) => {
      console.error("Error listing direct messages:", error);
      handleFirestoreError(error, OperationType.LIST, "direct_messages");
    });

    return () => unsubscribeDms();
  }, [fbUser, activeDmRecipient]);

  // --- SOCIAL ACTION HANDLERS ---

  const handleSendDm = async () => {
    if (!fbUser || !activeDmRecipient || !dmInputText.trim()) return;
    
    setIsSendingDm(true);
    const chatId = [fbUser.uid, activeDmRecipient.userId].sort().join("_");
    const dmsCol = collection(db, "direct_messages");
    
    const payload = {
      chatId,
      senderId: fbUser.uid,
      senderName: myProfile?.userName || fbUser.displayName || fbUser.email?.split("@")[0] || "Explorer",
      receiverId: activeDmRecipient.userId,
      text: dmInputText.trim(),
      createdAt: serverTimestamp(),
    };

    try {
      await addDoc(dmsCol, payload);
      setDmInputText("");
    } catch (error) {
      console.error("Error creating direct message:", error);
      handleFirestoreError(error, OperationType.CREATE, "direct_messages");
    } finally {
      setIsSendingDm(false);
    }
  };

  const handleLikeSong = async (songName: string, artist: string) => {
    if (!fbUser) return;
    
    const isAlreadyLiked = myLikes.some(
      (l) => l.songName.toLowerCase() === songName.toLowerCase() && l.artist.toLowerCase() === artist.toLowerCase()
    );
    if (isAlreadyLiked) return;

    const likesCol = collection(db, "music_likes");
    const likeId = `${fbUser.uid}_${songName.replace(/[^a-zA-Z0-9_\-]/g, "_")}_${artist.replace(/[^a-zA-Z0-9_\-]/g, "_")}`.slice(0, 120).toLowerCase();

    const payload = {
      userId: fbUser.uid,
      userEmail: fbUser.email || "anonymous@cosmusic.net",
      userName: myProfile?.userName || fbUser.displayName || fbUser.email?.split("@")[0] || "Explorer",
      songName,
      artist,
      likedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, "music_likes", likeId), payload);
    } catch (error) {
      console.error("Error adding song like:", error);
      handleFirestoreError(error, OperationType.CREATE, "music_likes");
    }
  };

  const handleUnlikeSong = async (songName: string, artist: string) => {
    if (!fbUser) return;
    
    const existingLike = myLikes.find(
      (l) => l.songName.toLowerCase() === songName.toLowerCase() && l.artist.toLowerCase() === artist.toLowerCase()
    );
    if (!existingLike) return;

    try {
      await deleteDoc(doc(db, "music_likes", existingLike.id));
    } catch (error) {
      console.error("Error deleting song like:", error);
      handleFirestoreError(error, OperationType.DELETE, "music_likes");
    }
  };

  const handleUpdateProfile = async () => {
    if (!fbUser) return;
    try {
      const profileRef = doc(db, "user_profiles", fbUser.uid);
      const payload = {
        userId: fbUser.uid,
        userEmail: fbUser.email || "anonymous@cosmusic.net",
        userName: editUserName.trim() || fbUser.displayName || "Explorer",
        bio: editBio.trim() || "",
        updatedAt: serverTimestamp(),
      };
      await setDoc(profileRef, payload, { merge: true });
      setIsEditingDbProfile(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      handleFirestoreError(error, OperationType.UPDATE, "user_profiles");
    }
  };

  // YouTube Fallback states for Persian/Iranian or niche tracks
  const [youtubeVideoId, setYoutubeVideoId] = useState<string | null>(null);
  const [youtubeIsLoading, setYoutubeIsLoading] = useState<boolean>(false);

  // Full Lyrics States
  const [fullLyrics, setFullLyrics] = useState<string | null>(null);
  const [fullLyricsLoading, setFullLyricsLoading] = useState<boolean>(false);
  const [fullLyricsError, setFullLyricsError] = useState<string | null>(null);
  const [showFullLyrics, setShowFullLyrics] = useState<boolean>(false);
  const [fullLyricsSource, setFullLyricsSource] = useState<string | null>(null);

  // Correction feedback states
  const [showReportForm, setShowReportForm] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState<string>("wrong_song");
  const [reportDetails, setReportDetails] = useState<string>("");
  const [reportLoading, setReportLoading] = useState<boolean>(false);
  const [reportSuccessMessage, setReportSuccessMessage] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  // History state loaded from LocalStorage
  const [history, setHistory] = useState<IdentificationHistoryItem[]>([]);

  // Music Mascots Avatars
  const MASCOTS = [
    { emoji: "🎧", label: { en: "Audiophile", fa: "علاقه‌مند صدا" } },
    { emoji: "🎤", label: { en: "Vocalist", fa: "خواننده" } },
    { emoji: "🎸", label: { en: "Rocker", fa: "دوست‌دار راک" } },
    { emoji: "🎹", label: { en: "Pianist", fa: "پیانیست" } },
    { emoji: "🥁", label: { en: "Beatmaker", fa: "ضرب‌آهنگ‌ساز" } },
    { emoji: "🎵", label: { en: "Melodist", fa: "ملودی‌پرداز" } },
  ];

  // User Profile details
  const [profileName, setProfileName] = useState("");
  const [profileVibe, setProfileVibe] = useState("");
  const [profileAvatarIdx, setProfileAvatarIdx] = useState(0);
  const [profileJoinedDate, setProfileJoinedDate] = useState("");
  const [profileTotalQueries, setProfileTotalQueries] = useState(0);
  const [profileTotalMatches, setProfileTotalMatches] = useState(0);
  const [profileStreak, setProfileStreak] = useState(1);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showDataWarning, setShowDataWarning] = useState(false);

  // Initialize data loss disclaimer visibility
  useEffect(() => {
    const dismissed = localStorage.getItem("song_id_disclaimer_dismissed");
    if (!dismissed) {
      setShowDataWarning(true);
    }
  }, []);

  const handleDismissWarning = () => {
    setShowDataWarning(false);
    localStorage.setItem("song_id_disclaimer_dismissed", "true");
  };

  // Live calculation of acoustic rank/level
  const calculatedRank = () => {
    const score = profileTotalMatches;
    if (score >= 12) return s.profileRankExpert;
    if (score >= 4) return s.profileRankIntermediate;
    return s.profileRankNovice;
  };

  // Helper to format track seconds beautifully
  const formatTime = (secs: number) => {
    if (isNaN(secs)) return "0:00";
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  // Toggle iTunes 30-second audio clip preview
  const toggleItunesPlay = () => {
    if (!itunesPreviewUrl) return;

    if (!audioPlayerRef.current) {
      const audio = new Audio(itunesPreviewUrl);
      audio.volume = itunesMuted ? 0 : itunesVolume;
      audioPlayerRef.current = audio;

      // Listeners
      audio.addEventListener("play", () => setItunesIsPlaying(true));
      audio.addEventListener("pause", () => setItunesIsPlaying(false));
      audio.addEventListener("ended", () => {
        setItunesIsPlaying(false);
        setItunesProgress(0);
        setItunesCurrentTime(0);
      });
      audio.addEventListener("timeupdate", () => {
        if (audio.duration) {
          setItunesCurrentTime(audio.currentTime);
          setItunesProgress((audio.currentTime / audio.duration) * 100);
        }
      });
      audio.addEventListener("loadedmetadata", () => {
        setItunesDuration(audio.duration || 30);
      });
    }

    if (itunesIsPlaying) {
      audioPlayerRef.current.pause();
    } else {
      audioPlayerRef.current.play().catch((err) => {
        console.error("iTunes audio playback failed:", err);
      });
    }
  };

  // Set iTunes audio preview volume
  const handleItunesVolumeChange = (vol: number) => {
    setItunesVolume(vol);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.volume = itunesMuted ? 0 : vol;
    }
  };

  // Toggle Mute on audio preview
  const handleItunesToggleMute = () => {
    const nextMuted = !itunesMuted;
    setItunesMuted(nextMuted);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.volume = nextMuted ? 0 : itunesVolume;
    }
  };

  // Skip progress
  const handleItunesScrub = (percent: number) => {
    if (audioPlayerRef.current && audioPlayerRef.current.duration) {
      const targetTime = (percent / 100) * audioPlayerRef.current.duration;
      audioPlayerRef.current.currentTime = targetTime;
      setItunesCurrentTime(targetTime);
      setItunesProgress(percent);
    }
  };

  // Synchronize iTunes Preview URL whenever activeTrack changes
  useEffect(() => {
    // 1. Clean up and halt any existing audio playback
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    setItunesPreviewUrl(null);
    setItunesIsPlaying(false);
    setItunesIsLoading(false);
    setItunesProgress(0);
    setItunesDuration(0);
    setItunesCurrentTime(0);

    // Reset YouTube fallback state
    setYoutubeVideoId(null);
    setYoutubeIsLoading(false);

    // Reset Full Lyrics state
    setFullLyrics(null);
    setFullLyricsLoading(false);
    setFullLyricsError(null);
    setShowFullLyrics(false);
    setFullLyricsSource(null);

    // Reset Report Feedback states
    setShowReportForm(false);
    setReportReason("wrong_song");
    setReportDetails("");
    setReportLoading(false);
    setReportSuccessMessage(null);
    setReportError(null);

    // 2. Clear out if there's no active track or track wasn't identified
    if (!activeTrack || !activeTrack.found) {
      return;
    }

    // 3. Query the client-side iTunes search endpoint to find the preview
    let isSubscribed = true;
    setItunesIsLoading(true);

    const term = `${activeTrack.artist} ${activeTrack.songName}`;
    const url = `/api/itunes/search?term=${encodeURIComponent(term)}`;

    const fetchYoutubeFallback = () => {
      if (!isSubscribed) return;
      setYoutubeIsLoading(true);
      const ytUrl = `/api/itunes/fallback-youtube?term=${encodeURIComponent(term)}`;
      fetch(ytUrl)
        .then((res) => {
          if (!res.ok) throw new Error("YouTube fallback API error status: " + res.status);
          return res.json();
        })
        .then((data) => {
          if (!isSubscribed) return;
          if (data && data.videoId) {
            setYoutubeVideoId(data.videoId);
          } else {
            setYoutubeVideoId(null);
          }
        })
        .catch((err) => {
          console.error("YouTube fallback preview search failed:", err);
        })
        .finally(() => {
          if (isSubscribed) {
            setYoutubeIsLoading(false);
          }
        });
    };

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error("iTunes API error code " + res.status);
        return res.json();
      })
      .then((data) => {
        if (!isSubscribed) return;
        
        // Active song album art fallback resolver on the client-side
        let foundArt = "";
        if (data?.results && data.results.length > 0) {
          for (const item of data.results) {
            const art = item.artworkUrl100 || item.artworkUrl60 || item.artworkUrl30;
            if (art) {
              foundArt = art.replace(/100x100(bb)?|60x60(bb)?|30x30(bb)?/g, "500x500");
              break;
            }
          }
        }

        if (foundArt && activeTrack && !activeTrack.albumArt) {
          const artUrl = foundArt;
          setActiveTrack((prev) => {
            if (prev) {
              const updated = { ...prev, albumArt: artUrl };
              // Also update this record in the local history and save to localStorage
              setHistory((oldHistory) => {
                const refreshed = oldHistory.map((h) => {
                  if (h.track && h.track.songName === prev.songName && h.track.artist === prev.artist) {
                    return { ...h, track: { ...h.track, albumArt: artUrl } };
                  }
                  return h;
                });
                localStorage.setItem("song_id_history", JSON.stringify(refreshed));
                return refreshed;
              });
              return updated;
            }
            return prev;
          });
        }

        const result = data?.results?.[0];
        if (result && result.previewUrl) {
          setItunesPreviewUrl(result.previewUrl);
        } else {
          // No iTunes preview found (Iranian/Persian or niche tracks). Try YouTube Fallback.
          fetchYoutubeFallback();
        }
      })
      .catch((err) => {
        console.error("iTunes search API query failed, falling back to YouTube:", err);
        fetchYoutubeFallback();
      })
      .finally(() => {
        if (isSubscribed) {
          setItunesIsLoading(false);
        }
      });

    return () => {
      isSubscribed = false;
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
    };
  }, [activeTrack?.songName, activeTrack?.artist]);

  // Web Audio API Identification Success Chime Effect
  const playSuccessSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const playTone = (freq: number, startTime: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, startTime);
        
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.12, startTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      const now = ctx.currentTime;
      playTone(523.25, now, 0.4);      // C5
      playTone(659.25, now + 0.08, 0.5); // E5
      playTone(783.99, now + 0.16, 0.6); // G5
      playTone(1046.50, now + 0.24, 0.85); // C6
    } catch (e) {
      console.warn("AudioContext tone playback failed:", e);
    }
  };

  // Initialize and load storage
  useEffect(() => {
    const saved = localStorage.getItem("song_id_history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (err) {
        console.error("Failed to parse history from localStorage", err);
      }
    }
  }, []);

  // Load and sync user profile information
  useEffect(() => {
    const pName = localStorage.getItem("song_id_p_name") || "";
    setProfileName(pName);

    const pVibe = localStorage.getItem("song_id_p_vibe") || "";
    setProfileVibe(pVibe);

    const pAvatar = localStorage.getItem("song_id_p_avatar") || "0";
    setProfileAvatarIdx(parseInt(pAvatar, 10));

    let pJoined = localStorage.getItem("song_id_p_joined") || "";
    if (!pJoined) {
      const todayString = new Date().toLocaleDateString(lang === "fa" ? "fa-IR" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      pJoined = todayString;
      localStorage.setItem("song_id_p_joined", todayString);
    }
    setProfileJoinedDate(pJoined);

    const pQueries = localStorage.getItem("song_id_p_queries") || "0";
    setProfileTotalQueries(parseInt(pQueries, 10));

    const pMatches = localStorage.getItem("song_id_p_matches") || "0";
    setProfileTotalMatches(parseInt(pMatches, 10));

    // Streak calculation
    const lastVisit = localStorage.getItem("song_id_p_last_visit") || "";
    const streakStr = localStorage.getItem("song_id_p_streak") || "1";
    let calculatedStreak = parseInt(streakStr, 10);

    const todayStr = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

    if (lastVisit) {
      if (lastVisit !== todayStr) {
        const lastVisitDate = new Date(lastVisit);
        const todayDate = new Date(todayStr);
        const diffTime = Math.abs(todayDate.getTime() - lastVisitDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
          calculatedStreak += 1;
        } else if (diffDays > 1) {
          calculatedStreak = 1;
        }
        localStorage.setItem("song_id_p_streak", calculatedStreak.toString());
      }
    } else {
      calculatedStreak = 1;
      localStorage.setItem("song_id_p_streak", "1");
    }
    setProfileStreak(calculatedStreak);
    localStorage.setItem("song_id_p_last_visit", todayStr);
  }, [lang]);

  // Handle saving the user profile
  const handleSaveProfile = (name: string, vibe: string, avatarIdx: number) => {
    setProfileName(name);
    setProfileVibe(vibe);
    setProfileAvatarIdx(avatarIdx);
    localStorage.setItem("song_id_p_name", name);
    localStorage.setItem("song_id_p_vibe", vibe);
    localStorage.setItem("song_id_p_avatar", avatarIdx.toString());
    setIsEditingProfile(false);
  };

  // Save history helper
  const saveHistory = (newHistory: IdentificationHistoryItem[]) => {
    setHistory(newHistory);
    localStorage.setItem("song_id_history", JSON.stringify(newHistory));
  };

  // Add search item to history
  const addToHistory = (track: TrackInfo, type: "lyrics" | "media", inputSnippet: string) => {
    const newItem: IdentificationHistoryItem = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type,
      inputSnippet: inputSnippet || (lang === "fa" ? "فایل ضبط‌شده / آپلود شده" : "Recorded Audio / Uploaded File"),
      track,
    };
    const updated = [newItem, ...history].slice(0, 15); // limit to last 15 items
    saveHistory(updated);

    // Increment profile stats & persist in localStorage
    setProfileTotalQueries((prev) => {
      const nextQ = prev + 1;
      localStorage.setItem("song_id_p_queries", nextQ.toString());
      return nextQ;
    });

    if (track.found) {
      setProfileTotalMatches((prev) => {
        const nextM = prev + 1;
        localStorage.setItem("song_id_p_matches", nextM.toString());
        return nextM;
      });
    }
  };

  // Recording Timer
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 60) {
            handleStopRecording(); // auto-stop after 60s
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingSeconds(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  // Handle live voice recording
  const handleStartRecording = async () => {
    setIsRecording(false);
    setRecordingError("");
    setRecordedBlob(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Determine preferred MimeType
      let mimeType = "audio/webm";
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = "audio/ogg";
      }
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = "audio/mp4";
      }
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = ""; // Fallback
      }

      const recorder = mimeType 
        ? new MediaRecorder(stream, { mimeType }) 
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setRecordedBlob(audioBlob);
        
        // Stop all track streams so microphone icon is cleared in browser
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start(200); // chunk every 200ms
      setIsRecording(true);
    } catch (err: any) {
      console.error("Mic access failed", err);
      setRecordingError(
        err.message || "Microphone access was denied. Please allow microhphone access to record clips."
      );
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Convert files to base64 utility
  const fileToBase64 = (file: File | Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Failed to read file into base64."));
        }
      };
      reader.onerror = (error) => reject(error);
    });
  };

  // Analyze lyrics search
  const handleIdentifyLyrics = async (lyricsText?: string) => {
    const textToSearch = lyricsText || lyricsInput;
    if (!textToSearch.trim()) {
      setApiError(s.lyricsInputError);
      return;
    }

    setAnalysisType("lyrics");
    setApiError("");
    setIsAnalyzing(true);
    setAnalysisStep(s.analyzingTextLyrics);

    try {
      const steps = lang === "fa" ? [
        "در حال آنالیز کلمات و ساختار شعر...",
        "بررسی پایگاه ترانه‌های فارسی و جهانی...",
        "ارزیابی پله‌های فرکانسی ملودی...",
        "سرهم‌بندی شناسنامه نهایی ترانه..."
      ] : [
        "Analyzing rhyme markers and keywords...",
        "Querying cosmic lyrics registry...",
        "Evaluating melody probability indexes...",
        "Assembling track profile..."
      ];

      // Simulate step visual rhythm
      const interval = setInterval(() => {
        if (steps.length > 0) {
          const step = steps.shift();
          if (step) setAnalysisStep(step);
        }
      }, 700);

      const response = await fetch("/api/identify/lyrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lyrics: textToSearch, lang }),
      });

      clearInterval(interval);

      let data;
      try {
        data = await response.json();
      } catch (e) {
        throw new Error(lang === "fa" ? "سرور پاسخ نامعتبری ارسال کرد. لطفا دوباره تلاش کنید." : `Server returned an invalid format or error page (${response.status} ${response.statusText || "Service Unavailable"}). Please try again.`);
      }

      if (!response.ok || data.success === false) {
        if (data && data.isBusy) {
          const busyErr = new Error(data.error || (lang === "fa" ? "موتور هوش مصنوعی جمینای در حال حاضر پر ترافیک است. لطفا دوباره تلاش کنید." : "The AI is currently busy under heavy load. Please try again soon."));
          (busyErr as any).isBusy = true;
          throw busyErr;
        }
        throw new Error((data && data.error) || "Lyric match request failed");
      }

      const info: TrackInfo = data;
      setActiveTrack(info);
      setActiveInputSnippet(`"${textToSearch}"`);
      addToHistory(info, "lyrics", textToSearch);
      setIsBusyError(false);
      setLastAction(null);
      if (info.found) {
        playSuccessSound();
      }
    } catch (err: any) {
      console.error(err);
      const isBusy = err.isBusy || (err.message && (
        err.message.includes("demand") ||
        err.message.includes("busy") ||
        err.message.includes("503") ||
        err.message.includes("UNAVAILABLE") ||
        err.message.includes("temporary")
      ));
      setIsBusyError(!!isBusy);
      setLastAction({ type: "lyrics" });
      
      const isNetworkError = err.message && (
        err.message.toLowerCase().includes("failed to fetch") || 
        err.message.toLowerCase().includes("networkerror") ||
        err.message.toLowerCase().includes("fetch failed")
      );
      
      setApiError(
        isNetworkError 
          ? s.networkFetchError 
          : (err.message || (lang === "fa" ? "خطایی رخ داد. مجدداً امتحان کنید." : "Something went wrong during lyrics matching. Please try again."))
      );
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep("");
    }
  };

  // Analyze media file or recorded slice
  const handleIdentifyMedia = async (blobOrFile: Blob | File, sourceName: string) => {
    setAnalysisType("media");
    setApiError("");
    setIsAnalyzing(true);
    setAnalysisStep(s.analyzingTextMedia);

    try {
      const steps = lang === "fa" ? [
        "بخش‌بندی کدهای باینری فایل آکوستیک...",
        "تجزیه فرکانس صدای خواننده و سازها...",
        "نرمال‌سازی فرکانس‌ها براساس مدل‌های صوتی...",
        "تطبیق امضای صوتی با آرشیو جهانی جمینای...",
        "تنظیم لیست توصیف‌ها و آهنگ‌های پیشنهادی..."
      ] : [
        "Sampling raw acoustic markers...",
        "Deconstructing vocal frequencies and key signature...",
        "Running waveform analysis in musicological model...",
        "Identifying specific song records...",
        "Formulating track recommendations..."
      ];

      const interval = setInterval(() => {
        if (steps.length > 0) {
          const step = steps.shift();
          if (step) setAnalysisStep(step);
        }
      }, 1200);

      const base64Data = await fileToBase64(blobOrFile);
      const mimeType = blobOrFile.type || "audio/webm";

      const response = await fetch("/api/identify/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileBase64: base64Data,
          mimeType: mimeType,
          lang,
          userHint: mediaHint,
        }),
      });

      clearInterval(interval);

      let data;
      try {
        data = await response.json();
      } catch (e) {
        throw new Error(lang === "fa" ? "پاسخ نامعتبری از سرور دریافت شد. لطفا فایل دیگری آپلود کنید." : `Server returned an invalid format or error page (${response.status} ${response.statusText || "Service Unavailable"}). Please try again.`);
      }

      if (!response.ok || data.success === false) {
        if (data && data.isBusy) {
          const busyErr = new Error(data.error || (lang === "fa" ? "سرور هوش مصنوعی فعلا شلوغ است. لطفا دوباره امتحان کنید." : "The AI is currently busy under heavy load. Please try again soon."));
          (busyErr as any).isBusy = true;
          throw busyErr;
        }
        throw new Error((data && data.error) || "Acoustic detection request failed");
      }

      const info: TrackInfo = data;
      setActiveTrack(info);
      setActiveInputSnippet(sourceName);
      addToHistory(info, "media", sourceName);
      setIsBusyError(false);
      setLastAction(null);
      if (info.found) {
        playSuccessSound();
      }
    } catch (err: any) {
      console.error(err);
      const isBusy = err.isBusy || (err.message && (
        err.message.includes("demand") ||
        err.message.includes("busy") ||
        err.message.includes("503") ||
        err.message.includes("UNAVAILABLE") ||
        err.message.includes("temporary")
      ));
      setIsBusyError(!!isBusy);
      setLastAction({ type: "media", data: blobOrFile, name: sourceName });
      
      const isNetworkError = err.message && (
        err.message.toLowerCase().includes("failed to fetch") || 
        err.message.toLowerCase().includes("networkerror") ||
        err.message.toLowerCase().includes("fetch failed")
      );
      
      setApiError(
        isNetworkError 
          ? s.networkFetchError 
          : (err.message || (lang === "fa" ? "شناسایی آهنگ ناموفق بود. مطمئن شوید فایل حاوی صدای آهنگ واضح است." : "Acoustic song identification failed. Ensure the audio is audible, recognizable or the format is valid."))
      );
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep("");
    }
  };

  // Upload trigger
  const handleFileUploadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError("");
    const file = e.target.files?.[0];
    if (file) {
      const isValid = file.type.startsWith("audio/") || file.type.startsWith("video/");
      if (!isValid) {
        setFileError("We support standard video (e.g., .mp4, .webm) and audio (e.g., .mp3, .wav) files.");
        setSelectedFile(null);
        return;
      }

      // Check file size (suggest under 20MB for speedy base64 transmission)
      if (file.size > 22 * 1024 * 1024) {
        setFileError("File is too large. Keep audio/video clips under 20MB for fastest analysis.");
        setSelectedFile(null);
        return;
      }

      setSelectedFile(file);
    }
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setFileError("");
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSongId(id);
    setTimeout(() => setCopiedSongId(null), 2000);
  };

  const fetchFullLyrics = async () => {
    if (!activeTrack || !activeTrack.found) return;
    if (fullLyrics) {
      setShowFullLyrics(true);
      return;
    }

    setFullLyricsLoading(true);
    setFullLyricsError(null);
    setShowFullLyrics(true);

    try {
      const qArtist = activeTrack.artist;
      const qSong = activeTrack.songName;
      const url = `/api/lyrics/get?artist=${encodeURIComponent(qArtist)}&songName=${encodeURIComponent(qSong)}&lang=${lang}`;

      const res = await fetch(url);
      if (!res.ok) {
        throw new Error("Failed to fetch full lyrics");
      }

      const data = await res.json();
      if (data && data.lyrics) {
        setFullLyrics(data.lyrics);
        setFullLyricsSource(data.source || "External Database");
      } else {
        throw new Error("No lyrics returned in payload");
      }
    } catch (err: any) {
      console.error("fetchFullLyrics error:", err);
      setFullLyricsError(s.lyricsFetchError);
    } finally {
      setFullLyricsLoading(false);
    }
  };

  const handleToggleFullLyrics = () => {
    if (showFullLyrics) {
      setShowFullLyrics(false);
    } else {
      fetchFullLyrics();
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrack) return;

    setReportLoading(true);
    setReportError(null);
    setReportSuccessMessage(null);

    try {
      const response = await fetch("/api/reports/incorrect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          track: {
            id: activeTrack.id || `${activeTrack.artist}-${activeTrack.songName}`,
            songName: activeTrack.songName,
            artist: activeTrack.artist,
            album: activeTrack.album || "",
            confidence: activeTrack.confidence || 100,
          },
          reason: reportReason,
          details: reportDetails,
        }),
      });

      if (!response.ok) {
        throw new Error(lang === "fa" ? "ارسال گزارش با خطا مواجه شد." : "Failed to submit feedback report");
      }

      const data = await response.json();
      if (data && data.success) {
        setReportSuccessMessage(s.reportSuccess);
        setReportDetails("");
        
        // Auto-close form after visual delay
        setTimeout(() => {
          setShowReportForm(false);
          setReportSuccessMessage(null);
        }, 5000);
      } else {
        throw new Error(data.error || "Server feedback submission failed");
      }
    } catch (err: any) {
      console.error("Report incorrect submission failed:", err);
      const isNetworkError = err.message && (
        err.message.toLowerCase().includes("failed to fetch") || 
        err.message.toLowerCase().includes("networkerror") ||
        err.message.toLowerCase().includes("fetch failed")
      );
      setReportError(
        isNetworkError 
          ? s.networkFetchError 
          : (err.message || (lang === "fa" ? "خطا در ثبت اطلاعات در سرور. لطفا دوباره تلاش کنید." : "Failed to submit report. Please try again."))
      );
    } finally {
      setReportLoading(false);
    }
  };

  const handleShareResult = async (track: TrackInfo) => {
    if (!track) return;
    const shareTitle = lang === "fa"
      ? `آهنگ پیدا شده: ${track.songName} اثری از ${track.artist}`
      : `Song Found: ${track.songName} by ${track.artist}`;

    const spotifyLink = `https://open.spotify.com/search/${encodeURIComponent(track.artist + " " + track.songName)}`;

    const shareText = lang === "fa"
      ? `🎵 آهنگ پیدا شده به کمک هوش مصنوعی!\n\n📌 نام اثر: ${track.songName}\n👤 هنرمند: ${track.artist}\n💿 آلبوم: ${track.album || "ثبت نشده"}\n🌐 لینک شنیدن (اسپاتیفای): ${spotifyLink}`
      : `🎵 Song identified via AI!\n\n📌 Title: ${track.songName}\n👤 Artist: ${track.artist}\n💿 Album: ${track.album || "N/A"}\n🌐 Listen on Spotify: ${spotifyLink}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: spotifyLink,
        });
      } catch (err) {
        try {
          await navigator.clipboard.writeText(shareText);
          setCopiedSongId("copiedShare");
          setTimeout(() => setCopiedSongId(null), 2500);
        } catch (_) {}
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareText);
        setCopiedSongId("copiedShare");
        setTimeout(() => setCopiedSongId(null), 2500);
      } catch (_) {}
    }
  };

  return (
    <div 
      className={`min-h-screen ${styleBgMain} font-sans antialiased selection:bg-indigo-600/20 transition-colors duration-300`} 
      dir={lang === "fa" ? "rtl" : "ltr"}
    >
      {/* Dynamic Ambient Background Glows */}
      <div className={`absolute top-0 left-1/4 w-[40rem] h-[30rem] ${isLight ? "bg-indigo-200/15" : "bg-indigo-900/10"} rounded-full blur-[120px] pointer-events-none -z-10`} />
      <div className={`absolute bottom-10 right-1/4 w-[35rem] h-[35rem] ${isLight ? "bg-emerald-100/15" : "bg-emerald-950/10"} rounded-full blur-[150px] pointer-events-none -z-10`} />

      {/* Primary Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Humble and Craft-focused Header */}
        <header className={`flex flex-col sm:flex-row items-center justify-between border-b ${styleBorder} pb-6 mb-8 gap-4`}>
          <div className="flex items-center gap-3">
            <div className="relative p-2.5 bg-gradient-to-tr from-indigo-600 to-indigo-500 rounded-xl shadow-lg ring-1 ring-white/10">
              <Music className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <h1 className={`text-xl font-bold tracking-tight ${isLight ? "bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent" : "bg-gradient-to-r from-white via-[#cbd5e1] to-[#64748b] bg-clip-text text-transparent"}`}>
                {s.title}
              </h1>
              <div className={`text-xs ${styleTextMuted} flex items-center gap-1.5 flex-wrap`}>
                {s.subtitle.includes("melvin") ? (
                  <span 
                    onClick={triggerMelvinBlast}
                    className="relative inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase bg-gradient-to-r from-violet-650 via-indigo-600 to-cyan-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.55)] hover:shadow-[0_0_28px_rgba(99,102,241,0.95)] hover:scale-110 active:scale-90 cursor-pointer transition-all duration-300 select-none animate-[pulse_2s_infinite]"
                    title="Created by melvin ✦ Click to play magic synths & blast particles!"
                  >
                    <span className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 opacity-35 blur-xs"></span>
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-cyan-400"></span>
                    </span>
                    <span className="relative lowercase font-extrabold text-[#f1f5f9] tracking-normal">melvin</span>
                    <span className="relative text-[9px] opacity-95 font-normal">✦ creator</span>
                  </span>
                ) : (
                  s.subtitle
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Elegant Language Switcher Pill */}
            <div className={`${isLight ? "bg-slate-100 border border-slate-200" : "bg-[#0b0c1b] border border-white/5"} p-1 rounded-xl flex items-center gap-1 text-[11px]`}>
              <button
                onClick={() => setLang("en")}
                className={`px-2.5 py-1.5 rounded-lg transition-all font-medium ${
                  lang === "en"
                    ? "bg-indigo-600 text-white shadow"
                    : isLight
                    ? "text-slate-500 hover:text-slate-800"
                    : "text-white/40 hover:text-white/70"
                }`}
              >
                English
              </button>
              <button
                onClick={() => setLang("fa")}
                className={`px-2.5 py-1.5 rounded-lg transition-all font-medium font-sans ${
                  lang === "fa"
                    ? "bg-indigo-600 text-white shadow"
                    : isLight
                    ? "text-slate-500 hover:text-slate-800"
                    : "text-white/40 hover:text-white/70"
                }`}
              >
                فارسی
              </button>
            </div>

            {/* Premium Theme Switcher Button */}
            <button
              onClick={handleToggleTheme}
              className={`p-2 rounded-xl border transition-all hover:scale-105 active:scale-95 flex items-center justify-center cursor-pointer ${
                isLight 
                  ? "bg-white border-slate-200 text-slate-700 shadow-sm" 
                  : "bg-[#0c0e20] border-white/5 text-indigo-300 hover:bg-[#12152f]"
              }`}
              title={isLight ? s.darkTheme : s.lightTheme}
            >
              {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {/* Elegant User Profile Toggle Badge */}
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className={`flex items-center gap-2 p-1.5 px-3 rounded-xl border transition-all hover:scale-[1.03] active:scale-[0.97] cursor-pointer ${
                isProfileOpen
                  ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/10"
                  : isLight
                  ? "bg-white border-slate-200 text-slate-700 shadow-sm hover:bg-slate-50"
                  : "bg-[#0c0e20] border-white/5 text-[#c7d2fe] hover:bg-[#12152f]"
              }`}
              title={s.profileToggleTooltip}
            >
              <div className="text-sm shrink-0 flex items-center justify-center w-5 h-5 bg-indigo-500/15 rounded-md">
                <span>{MASCOTS[profileAvatarIdx]?.emoji || "🎧"}</span>
              </div>
              <span className="text-xs font-semibold max-w-[100px] truncate">
                {profileName || s.defaultProfileName}
              </span>
              <User className={`w-3.5 h-3.5 transition-transform duration-200 ${isProfileOpen ? "rotate-180 scale-110" : ""}`} />
            </button>

            <div className={`flex items-center gap-2 ${isLight ? "bg-slate-100 border border-slate-200/80" : "bg-[#0c0e20] border border-white/5"} py-1.5 px-3 rounded-xl text-xs ${isLight ? "text-indigo-600 font-medium" : "text-indigo-300"}`}>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>{s.statusBadge}</span>
            </div>
          </div>
        </header>

        {/* COLLAPSIBLE USER PROFILE DASHBOARD */}
        {isProfileOpen && (
          <div className={`mb-8 border rounded-2xl p-6 relative overflow-hidden transition-all duration-300 animate-slide-down ${styleCard}`}>
            {/* Ambient Profile Glow */}
            <div className={`absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none`} />
            
            <div className="flex items-center justify-between border-b pb-4 mb-5 border-dashed border-slate-200 dark:border-white/5">
              <div className="flex items-center gap-2">
                <span className="text-xl">👤</span>
                <h2 className={`font-bold text-base ${styleTextTitle}`}>{s.profileHeading}</h2>
              </div>
              <button
                onClick={() => setIsProfileOpen(false)}
                className={`p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 ${styleTextMuted} transition cursor-pointer`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Profile Details Edit Card (Cols: 5) */}
              <div className="md:col-span-5 space-y-4">
                <div className={`p-4 rounded-xl border ${styleSubCard}`}>
                  <h3 className={`text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-1.5 ${styleTextTitle}`}>
                    <Edit2 className="w-3.5 h-3.5 text-indigo-500" />
                    {lang === "fa" ? "تنظیمات نمایه" : "Profile Settings"}
                  </h3>
                  
                  {isEditingProfile ? (
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const name = (form.elements.namedItem("profileNameInput") as HTMLInputElement).value.trim();
                      const vibe = (form.elements.namedItem("profileVibeInput") as HTMLInputElement).value.trim();
                      handleSaveProfile(name, vibe, profileAvatarIdx);
                    }} className="space-y-4 font-sans">
                      {/* Name input */}
                      <div>
                        <label className={`block text-[11px] font-semibold uppercase tracking-wider ${styleTextLabel} mb-1`}>
                          {s.profileNameLabel}
                        </label>
                        <input
                          type="text"
                          name="profileNameInput"
                          defaultValue={profileName}
                          placeholder={s.profileNamePlaceholder}
                          maxLength={30}
                          className={`w-full text-xs p-2 rounded-lg border focus:outline-none transition ${styleInput}`}
                        />
                      </div>

                      {/* Vibe / Fav Genre Input */}
                      <div>
                        <label className={`block text-[11px] font-semibold uppercase tracking-wider ${styleTextLabel} mb-1`}>
                          {s.profileVibeLabel}
                        </label>
                        <input
                          type="text"
                          name="profileVibeInput"
                          defaultValue={profileVibe}
                          placeholder={s.profileVibePlaceholder}
                          maxLength={40}
                          className={`w-full text-xs p-2 rounded-lg border focus:outline-none transition ${styleInput}`}
                        />
                      </div>

                      {/* Avatar Picker */}
                      <div>
                        <label className={`block text-[11px] font-semibold uppercase tracking-wider ${styleTextLabel} mb-1.5`}>
                          {s.profileAvatarLabel}
                        </label>
                        <div className="grid grid-cols-6 gap-2">
                          {MASCOTS.map((m, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setProfileAvatarIdx(idx)}
                              className={`p-2 rounded-lg border text-lg transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                                profileAvatarIdx === idx
                                  ? "bg-indigo-600 border-indigo-500 text-white scale-105"
                                  : isLight
                                  ? "bg-white border-slate-200 hover:bg-slate-50 text-slate-700 font-sans"
                                  : "bg-[#05060d] border-white/5 hover:bg-white/5 text-white font-sans"
                              }`}
                              title={lang === "fa" ? m.label.fa : m.label.en}
                            >
                              <span>{m.emoji}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <button
                          type="submit"
                          className="flex-1 cursor-pointer text-center text-xs px-3 py-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-semibold rounded-lg shadow transition"
                        >
                          {s.profileSaveBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingProfile(false)}
                          className={`flex-1 cursor-pointer text-center text-xs px-3 py-2 rounded-lg border ${
                            isLight
                              ? "border-slate-300 text-slate-600 bg-white hover:bg-slate-50"
                              : "border-white/10 hover:bg-white/5 text-white/70"
                          } transition`}
                        >
                          {lang === "fa" ? "انصراف" : "Cancel"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-3.5">
                      <div className="flex items-center gap-3">
                        <div className="text-3xl p-2.5 bg-indigo-500/10 rounded-2xl ring-1 ring-indigo-500/20">
                          {MASCOTS[profileAvatarIdx]?.emoji || "🎧"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className={`font-bold text-sm truncate ${styleTextTitle}`}>
                            {profileName || s.defaultProfileName}
                          </h4>
                          <p className={`text-xs flex items-center gap-1.5 mt-0.5 ${styleTextMuted}`}>
                            <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
                            {profileVibe || s.defaultProfileVibe}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => setIsEditingProfile(true)}
                        className={`w-full py-1.5 cursor-pointer rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                          isLight
                            ? "bg-slate-100 border-slate-200/85 hover:bg-slate-200/60 text-slate-700 hover:scale-[1.01]"
                            : "bg-white/5 border-white/5 hover:bg-white/10 text-white hover:scale-[1.01]"
                        }`}
                      >
                        <Edit2 className="w-3 h-3 text-indigo-400" />
                        {s.profileEditBtn}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Statistics & Achievements Dashboard (Cols: 7) */}
              <div className="md:col-span-7 space-y-4">
                <div className={`p-4 rounded-xl border h-full flex flex-col justify-between ${styleSubCard}`}>
                  <div>
                    <h3 className={`text-xs font-bold uppercase tracking-wider mb-3.5 flex items-center gap-1.5 ${styleTextTitle}`}>
                      <Award className="w-3.5 h-3.5 text-indigo-400" />
                      {s.profileStatsHeader}
                    </h3>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-sans">
                      {/* STAT 1: Total Queries */}
                      <div className={`p-3 rounded-lg border text-center ${isLight ? "bg-white border-slate-200/60 shadow-sm" : "bg-[#090b1c]/60 border-white/5"}`}>
                        <span className={`block text-[10px] uppercase tracking-wider font-semibold ${styleTextMuted}`}>
                          {s.profileStatTotalQueried}
                        </span>
                        <span className={`block text-lg font-bold mt-1 ${styleTextTitle}`}>
                          {profileTotalQueries}
                        </span>
                      </div>

                      {/* STAT 2: Successful matches */}
                      <div className={`p-3 rounded-lg border text-center ${isLight ? "bg-white border-slate-200/60 shadow-sm" : "bg-[#090b1c]/60 border-white/5"}`}>
                        <span className={`block text-[10px] uppercase tracking-wider font-semibold ${styleTextMuted}`}>
                          {s.profileStatSuccessMatches}
                        </span>
                        <span className="block text-lg font-bold text-emerald-500 mt-1">
                          {profileTotalMatches}
                        </span>
                      </div>

                      {/* STAT 3: Visiting Streak */}
                      <div className={`p-3 rounded-lg border text-center relative overflow-hidden ${isLight ? "bg-white border-slate-200/60 shadow-sm" : "bg-[#090b1c]/60 border-white/5"}`}>
                        <span className={`block text-[10px] uppercase tracking-wider font-semibold ${styleTextMuted} flex items-center justify-center gap-1`}>
                          <Flame className="w-3 h-3 text-amber-500 fill-amber-500 animate-pulse" />
                          {s.profileStatStreak}
                        </span>
                        <span className="block text-lg font-bold text-amber-500 mt-1">
                          {profileStreak} {s.profileDays}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Level & Rank summary progression details */}
                  <div className={`mt-4 p-3.5 rounded-lg border flex flex-col sm:flex-row items-center justify-between gap-3 ${
                    isLight ? "bg-indigo-50/50 border-indigo-100/50" : "bg-[#0b0c1b] border-white/5"
                  }`}>
                    <div className="flex items-center gap-3">
                      <div className="p-2 sm:p-2.5 bg-indigo-500/10 rounded-xl relative">
                        <Award className="w-5 h-5 text-indigo-500" />
                        <span className="absolute -top-1 -right-1 flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                        </span>
                      </div>
                      <div className="text-left">
                        <span className={`block text-[10px] uppercase tracking-wider ${styleTextLabel}`}>
                          {s.profileActiveExplorerStatus}
                        </span>
                        <span className="text-xs font-bold text-indigo-500">
                          {calculatedRank()}
                        </span>
                      </div>
                    </div>

                    <div className="text-right text-[11px] max-w-xs space-y-1 font-sans">
                      <div className="flex justify-between items-center text-xs gap-4 font-semibold">
                        <span className={styleTextDesc}>
                          {lang === "fa" ? "پیشرفت سطح بعدی:" : "Next Rank Progress:"}
                        </span>
                        <span className="text-indigo-500 font-bold">
                          {profileTotalMatches}/12
                        </span>
                      </div>
                      {/* Progress bar */}
                      <div className="w-40 sm:w-48 bg-slate-200 dark:bg-white/10 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-indigo-600 h-1.5 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min((profileTotalMatches / 12) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* First-time Data Loss Disclaimer Reminder Banner */}
        {showDataWarning && (
          <div className={`mb-8 border rounded-2xl p-5 md:p-6 transition-all duration-300 relative overflow-hidden shadow-xl border-amber-500/20 bg-gradient-to-r ${
            isLight 
              ? "from-amber-50 to-orange-50/45 text-slate-800" 
              : "from-amber-950/20 to-orange-950/10 text-white"
          }`}>
            {/* Ambient Background Glow for Alert */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
            
            <div className="flex flex-col md:flex-row gap-5 items-start justify-between relative z-10">
              <div className="space-y-3 max-w-4xl">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-amber-500/10 text-amber-500 rounded-xl">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                  </div>
                  <h3 className="font-bold text-sm sm:text-base tracking-tight text-amber-500">
                    {s.dataWarningTitle}
                  </h3>
                </div>
                
                <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? "text-slate-650" : "text-slate-300"}`}>
                  {s.dataWarningIntro}
                </p>

                <div className="space-y-2 mt-2 font-sans text-left">
                  <p className={`text-xs font-bold uppercase tracking-wider ${isLight ? "text-slate-500" : "text-white/40"}`}>
                    {s.dataWarningOccasionsTitle}
                  </p>
                  
                  <ul className="space-y-1.5 pl-1 pr-1">
                    <li className="text-xs flex items-start gap-2 leading-relaxed">
                      <span className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-1.5 shrink-0" />
                      <div>
                        <strong className="text-amber-500 font-semibold">{s.dataWarningPointIncognito.split(":")[0]}:</strong>
                        <span className={isLight ? "text-slate-600" : "text-slate-300"}>{s.dataWarningPointIncognito.split(":")[1] || s.dataWarningPointIncognito}</span>
                      </div>
                    </li>
                    <li className="text-xs flex items-start gap-2 leading-relaxed">
                      <span className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-1.5 shrink-0" />
                      <div>
                        <strong className="text-amber-500 font-semibold">{s.dataWarningPointClearCache.split(":")[0]}:</strong>
                        <span className={isLight ? "text-slate-600" : "text-slate-300"}>{s.dataWarningPointClearCache.split(":")[1] || s.dataWarningPointClearCache}</span>
                      </div>
                    </li>
                    <li className="text-xs flex items-start gap-2 leading-relaxed">
                      <span className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-1.5 shrink-0" />
                      <div>
                        <strong className="text-amber-500 font-semibold">{s.dataWarningPointDeviceBrowser.split(":")[0]}:</strong>
                        <span className={isLight ? "text-slate-600" : "text-slate-300"}>{s.dataWarningPointDeviceBrowser.split(":")[1] || s.dataWarningPointDeviceBrowser}</span>
                      </div>
                    </li>
                    <li className="text-xs flex items-start gap-2 leading-relaxed">
                      <span className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-1.5 shrink-0" />
                      <div>
                        <strong className="text-amber-500 font-semibold">{s.dataWarningPointManualReset.split(":")[0]}:</strong>
                        <span className={isLight ? "text-slate-600" : "text-slate-300"}>{s.dataWarningPointManualReset.split(":")[1] || s.dataWarningPointManualReset}</span>
                      </div>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="w-full md:w-auto shrink-0 pt-2 md:pt-0 self-end md:self-center">
                <button
                  onClick={handleDismissWarning}
                  className="w-full md:w-auto cursor-pointer text-center text-xs font-bold px-5 py-2.5 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-[#070913] rounded-xl shadow-lg transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                >
                  {s.dataWarningButtonDismiss}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Global Error Banner */}
        {apiError && (
          <div className="mb-6 flex items-start p-4 bg-red-950/25 border border-red-900/50 rounded-xl text-red-200 gap-3 text-sm animate-fade-in relative z-20">
            {isBusyError ? (
              <Zap className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5 animate-bounce" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <h4 className="font-semibold text-red-200">
                {isBusyError ? s.busyErrorTitle : s.analysisInterrupted}
              </h4>
              <p className="text-red-300/85 text-xs mt-1 leading-relaxed">{apiError}</p>
              
              {isBusyError && lastAction && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      setApiError("");
                      setIsBusyError(false);
                      if (lastAction.type === "lyrics") {
                        handleIdentifyLyrics();
                      } else if (lastAction.type === "media" && lastAction.data) {
                        handleIdentifyMedia(lastAction.data, lastAction.name || "Media Clip");
                      }
                    }}
                    className="cursor-pointer px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 hover:scale-[1.02] active:scale-[0.98] active:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-all flex items-center gap-1.5 shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0 animate-spin" style={{ animationDuration: "3s" }} />
                    {s.retryNow}
                  </button>
                  <span className="text-[10px] text-white/40">
                    {s.backendAutotry}
                  </span>
                </div>
              )}
            </div>
            <button 
              onClick={() => { setApiError(""); setIsBusyError(false); }} 
              className="p-1 hover:bg-white/5 rounded text-red-400 hover:text-red-200 transition"
              title="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Input Forms (lyrics or media) */}
          <section className="lg:col-span-5 space-y-6">
            
            <div className={`border rounded-2xl overflow-hidden shadow-2xl ${styleCard}`}>
              {/* Tabs header */}
              <div className={`flex border-b ${styleBorder} ${isLight ? "bg-slate-50/80" : "bg-[#090b18]"}`}>
                <button
                  id="tab-btn-lyrics"
                  onClick={() => { setActiveTab("lyrics"); setFileError(""); setRecordingError(""); }}
                  className={`flex-1 py-4 text-center font-medium text-xs transition-all focus:outline-none flex justify-center items-center gap-1.5 ${
                    activeTab === "lyrics" ? styleTabActive : styleTabInactive
                  }`}
                >
                  <Search className="w-3.5 h-3.5" />
                  {s.lyricsTab}
                </button>
                <button
                  id="tab-btn-media"
                  onClick={() => { setActiveTab("audio"); setFileError(""); setRecordingError(""); }}
                  className={`flex-1 py-4 text-center font-medium text-xs transition-all focus:outline-none flex justify-center items-center gap-1.5 ${
                    activeTab === "audio" ? styleTabActive : styleTabInactive
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  {s.mediaTab}
                </button>
                <button
                  id="tab-btn-chat"
                  onClick={() => { setActiveTab("chat"); setFileError(""); setRecordingError(""); }}
                  className={`flex-1 py-4 text-center font-medium text-xs transition-all focus:outline-none flex justify-center items-center gap-1.5 ${
                    activeTab === "chat" ? styleTabActive : styleTabInactive
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-yellow-500 animate-pulse" />
                  {s.chatTab}
                </button>
              </div>

              {/* Panels */}
              <div className="p-6">
                
                {/* PANEL A: LYRICS */}
                {activeTab === "lyrics" && (
                  <div className="space-y-4 animate-fade-in" id="panel-lyrics">
                    <div>
                      <label className={`block text-xs uppercase tracking-wider ${styleTextMuted} font-semibold mb-2`}>
                        {s.lyricsLabel}
                      </label>
                      <textarea
                        id="lyrics-textarea"
                        placeholder={s.lyricsPlaceholder}
                        value={lyricsInput}
                        onChange={(e) => setLyricsInput(e.target.value)}
                        rows={4}
                        className={`w-full border rounded-xl py-3 px-4 text-sm transition resize-none leading-relaxed font-sans outline-none ${styleInput}`}
                        disabled={isAnalyzing}
                      />
                    </div>

                    <div className={`flex items-center justify-between text-xs ${styleTextMuted}`}>
                      <span>{s.lyricsTips}</span>
                      <span>{lyricsInput.length} {s.lyricsChars}</span>
                    </div>

                    <button
                      id="identify-lyrics-button"
                      onClick={() => handleIdentifyLyrics()}
                      disabled={isAnalyzing || !lyricsInput.trim()}
                      className="w-full mt-4 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:from-indigo-950 disabled:to-indigo-950 disabled:text-white/20 disabled:border-white/[0.02] py-3 px-4 rounded-xl font-medium text-sm transition text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed focus:ring-2 focus:ring-indigo-500/50"
                    >
                      {isAnalyzing ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          {s.lyricsBtnAnalyzing}
                        </>
                      ) : (
                        <>
                          <Search className="w-4 h-4" />
                          {s.lyricsBtn}
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* PANEL B: MEDIA */}
                {activeTab === "audio" && (
                  <div className="space-y-6 animate-fade-in" id="panel-media">
                    
                    {/* Recording section */}
                    <div className={`border p-5 rounded-xl space-y-4 text-center ${styleSubCard}`}>
                      <h3 className={`text-sm font-semibold ${styleTextTitle} flex items-center justify-center gap-2`}>
                        <Mic className="w-4 h-4 text-indigo-500" />
                        {s.mediaLiveTitle}
                      </h3>
                      <p className={`text-xs ${styleTextMuted} leading-relaxed max-w-sm mx-auto`}>
                        {s.mediaLiveDesc}
                      </p>

                      <div className="flex flex-col items-center justify-center pt-2">
                        {isRecording ? (
                          <div className="space-y-3">
                            {/* Simple Equalizer wave bars during record visual */}
                            <div className="flex items-end justify-center gap-1.5 h-12 py-1">
                              <span className="w-1 bg-red-500 rounded-full animate-eq-1" />
                              <span className="w-1 bg-red-400 rounded-full animate-eq-3" />
                              <span className="w-1 bg-red-500 rounded-full animate-eq-5" />
                              <span className="w-1 bg-red-400 rounded-full animate-eq-2" />
                              <span className="w-1 bg-red-500 rounded-full animate-eq-7" />
                            </div>
                            <div className="text-sm font-semibold text-red-500 animate-pulse flex items-center justify-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-red-500 inline-block animate-ping"></span>
                              {s.mediaLiveRecording} {recordingSeconds}s / 60s
                            </div>
                            <button
                              id="stop-recording-button"
                              onClick={handleStopRecording}
                              className="bg-red-500 hover:bg-red-400 hover:scale-105 active:scale-95 text-white font-medium text-xs px-4 py-2 rounded-full transition flex items-center gap-1.5 mx-auto cursor-pointer"
                            >
                              <Square className="w-3.5 h-3.5 fill-current" />
                              {s.mediaLiveStop}
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <button
                              id="start-recording-button"
                              onClick={handleStartRecording}
                              disabled={isAnalyzing}
                              className={`h-16 w-16 ${isLight ? "bg-indigo-600/5 hover:bg-indigo-600 hover:text-white border-indigo-400/30 text-indigo-600" : "bg-indigo-600/10 hover:bg-indigo-600 hover:text-white border-indigo-500/30 text-indigo-400"} border rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer shadow-sm mx-auto`}
                              title="Begin microphone recording"
                            >
                              <Mic className="w-6 h-6" />
                            </button>
                            <span className="text-[11px] text-indigo-500 block">{s.mediaLiveClick}</span>
                          </div>
                        )}

                        {recordingError && (
                          <p className="text-xs text-red-400 mt-2 font-medium leading-relaxed">{recordingError}</p>
                        )}

                        {recordedBlob && !isRecording && (
                          <div className={`mt-4 pt-4 border-t ${styleBorder} w-full space-y-3 animate-fade-in`}>
                            <div className={`text-xs ${isLight ? "text-slate-700 bg-slate-100 border-slate-200" : "text-white/70 bg-[#121528]"} border py-2 px-3 rounded-lg flex items-center justify-between`}>
                              <span className="font-medium inline-flex items-center gap-1.5 text-emerald-500">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-550"></span>
                                {s.mediaLiveReady} ({Math.round(recordedBlob.size / 1024)} KB)
                              </span>
                              <button
                                onClick={() => setRecordedBlob(null)}
                                className={`${styleTextMuted} hover:${styleTextTitle}`}
                                title="Delete recorded snippet"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <button
                              id="analyze-recording-button"
                              onClick={() => handleIdentifyMedia(recordedBlob, lang === "fa" ? "سکانس صدای ضبط‌شده" : "Live Recorded Clip")}
                              disabled={isAnalyzing}
                              className={`w-full ${isLight ? "bg-indigo-600 text-white hover:bg-indigo-500 text-xs py-2.5 rounded-lg font-semibold" : "bg-[#111827] text-white hover:bg-[#1f2937] text-xs font-semibold py-2 px-3 rounded-lg border border-white/10"} transition inline-flex items-center justify-center gap-1.5 shadow-sm`}
                            >
                              <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                              {s.mediaLiveAnalyze}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Or Separator */}
                    <div className="relative">
                      <div className="absolute inset-0 flex items-center" aria-hidden="true">
                        <div className={`w-full border-t ${styleBorder}`}></div>
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className={`px-3 tracking-wider font-semibold ${isLight ? "bg-white text-slate-400" : "bg-[#0b0d1e] text-white/30"}`}>{s.mediaOrFile}</span>
                      </div>
                    </div>

                    {/* Drag and Drop Zone */}
                    <div className="space-y-4">
                      <div className={`relative border-2 border-dashed ${isLight ? "border-slate-200 hover:border-indigo-500/50 bg-slate-50/50" : "border-white/10 hover:border-indigo-500/30 bg-white/[0.01] hover:bg-white/[0.02]"} p-8 rounded-xl text-center transition cursor-pointer group`}>
                        <input
                          type="file"
                          accept="audio/*,video/*"
                          onChange={handleFileUploadChange}
                          disabled={isAnalyzing}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div className="space-y-2">
                          <div className="flex justify-center gap-2">
                            <FileVideo className={`w-7 h-7 ${styleTextMuted} group-hover:text-indigo-500 transition`} />
                            <FileAudio className={`w-7 h-7 ${styleTextMuted} group-hover:text-indigo-500 transition`} />
                          </div>
                          <p className={`text-xs font-medium ${isLight ? "text-slate-700" : "text-white/60"}`}>
                            {lang === "fa" ? (
                              <span>فایل صوتی/تصویری را بکشید یا <span className="text-indigo-600 font-semibold underline decoration-indigo-400/30 group-hover:decoration-indigo-600">جستجو کنید</span></span>
                            ) : (
                              <span>Drag & drop or <span className="text-indigo-600 font-semibold underline decoration-indigo-400/30 group-hover:decoration-indigo-600">browse files</span></span>
                            )}
                          </p>
                          <p className={`text-[10px] ${styleTextMuted}`}>
                            {s.mediaUploadSpecs}
                          </p>
                        </div>
                      </div>

                      {fileError && (
                        <p className="text-xs text-red-400 font-medium leading-relaxed">{fileError}</p>
                      )}

                      {/* Selected File Details */}
                      {selectedFile && (
                        <div className={`p-3 border rounded-xl flex items-center justify-between text-xs animate-fade-in animate-scale-up ${isLight ? "bg-slate-50 border-slate-200" : "bg-white/[0.02] border-white/5"}`}>
                          <div className="flex items-center gap-2 max-w-[80%]">
                            <FileAudio className="w-4 h-4 text-indigo-500 shrink-0" />
                            <div className="truncate">
                              <span className={`block font-medium truncate ${isLight ? "text-slate-800" : "text-white/80"}`}>{selectedFile.name}</span>
                              <span className={`text-[10px] ${styleTextMuted}`}>{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • {selectedFile.type}</span>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleIdentifyMedia(selectedFile, selectedFile.name)}
                              disabled={isAnalyzing}
                              className="bg-indigo-600 hover:bg-indigo-500 font-semibold px-2.5 py-1.5 rounded-lg text-[11px] text-white transition cursor-pointer"
                              title="Analyze uploaded asset file"
                            >
                              {lang === "fa" ? "شناسایی" : "Identify"}
                            </button>
                            <button
                              onClick={clearSelectedFile}
                              className={`p-1.5 rounded ${isLight ? "text-slate-400 hover:text-slate-700 hover:bg-slate-100" : "text-white/40 hover:text-white hover:bg-white/5"}`}
                              title="Remove uploaded file"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Acoustic Clues field */}
                    <div className={`mt-4 border p-4 rounded-xl space-y-2.5 ${isLight ? "bg-slate-50/50 border-slate-200" : "bg-white/[0.01] border-white/5"}`}>
                      <div className="flex items-center justify-between">
                        <label className={`text-xs font-semibold ${styleTextTitle} flex items-center gap-1.5`}>
                          <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
                          {s.mediaHintLabel}
                        </label>
                        {mediaHint && (
                          <button
                            onClick={() => setMediaHint("")}
                            className={`text-[10px] underline hover:no-underline transition ${styleTextMuted}`}
                          >
                            {lang === "fa" ? "امضا مجدد" : "Clear hint"}
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={mediaHint}
                        onChange={(e) => setMediaHint(e.target.value)}
                        placeholder={s.mediaHintPlaceholder}
                        disabled={isAnalyzing}
                        className={`w-full text-xs py-2 px-3 rounded-lg border outline-none transition focus:ring-1 ${styleInput}`}
                      />
                      <p className={`text-[10px] leading-normal ${styleTextMuted}`}>
                        {s.mediaHintTips}
                      </p>
                    </div>

                  </div>
                )}

                {/* PANEL C: LIVE MUSIC LOUNGES */}
                {activeTab === "chat" && (
                  <div className="space-y-4 animate-fade-in" id="panel-chat">
                    
                    {/* Room toggle: Global vs Current Track vs Explorers Directory */}
                    <div className={`p-1 flex rounded-lg ${isLight ? "bg-slate-100/80" : "bg-[#05060d]"}`}>
                      <button
                        onClick={() => {
                          setSelectedChatRoom("global");
                          setActiveDmRecipient(null);
                          setViewedProfile(null);
                        }}
                        className={`flex-1 py-1.5 text-center text-[10px] sm:text-xs font-semibold rounded-md transition ${
                          selectedChatRoom === "global"
                            ? (isLight ? "bg-white text-slate-900 shadow-sm" : "bg-white/10 text-white")
                            : `${styleTextMuted} hover:${styleTextTitle}`
                        }`}
                      >
                        {s.chatGlobalRoom}
                      </button>
                      <button
                        onClick={() => {
                          if (activeTrack?.found) {
                            setSelectedChatRoom("track");
                            setActiveDmRecipient(null);
                            setViewedProfile(null);
                          }
                        }}
                        disabled={!activeTrack?.found}
                        className={`flex-1 py-1.5 text-center text-[10px] sm:text-xs font-semibold rounded-md transition ${
                          !activeTrack?.found 
                            ? "opacity-40 cursor-not-allowed" 
                            : selectedChatRoom === "track"
                              ? (isLight ? "bg-white text-slate-900 shadow-sm" : "bg-white/10 text-white")
                              : `${styleTextMuted} hover:${styleTextTitle}`
                        }`}
                        title={!activeTrack?.found ? "Identify a song first to unlock its track room!" : ""}
                      >
                        {lang === "fa" ? "اتاق ترانه" : "Track Room"} {activeTrack?.found ? "🔑" : "🔒"}
                      </button>
                      <button
                        onClick={() => {
                          setSelectedChatRoom("social");
                        }}
                        className={`flex-1 py-1.5 text-center text-[10px] sm:text-xs font-semibold rounded-md transition ${
                          selectedChatRoom === "social"
                            ? (isLight ? "bg-white text-slate-900 shadow-sm" : "bg-white/10 text-white")
                            : `${styleTextMuted} hover:${styleTextTitle}`
                        }`}
                      >
                        👥 {lang === "fa" ? "کاوشگران" : "Explorers"}
                      </button>
                    </div>

                    {/* Chat Box Wrapper */}
                    {fbAuthLoading ? (
                      <div className="h-64 flex flex-col items-center justify-center space-y-2">
                        <RefreshCw className="w-5 h-5 animate-spin text-indigo-500" />
                        <span className="text-[10px] text-white/50">Warming up live connections...</span>
                      </div>
                     ) : !fbUser ? (
                      /* Authenticate screen */
                      <div className="space-y-4">
                        <div className={`border p-6 rounded-xl text-center space-y-4 shadow-inner ${styleSubCard}`}>
                          <div className="w-10 h-10 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto">
                            <Compass className="w-5 h-5 text-indigo-500 animate-spin" style={{ animationDuration: "12s" }} />
                          </div>
                          <div className="space-y-1">
                            <h4 className={`text-xs font-bold ${styleTextTitle}`}>{s.chatSignInPrompt}</h4>
                            <p className={`text-[10px] ${styleTextMuted} leading-relaxed max-w-xs mx-auto`}>
                              {s.chatSignInDesc}
                            </p>
                          </div>

                          {/* 1. Google sign-in button */}
                          <button
                            onClick={handleSignIn}
                            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2 px-3 rounded-lg inline-flex items-center justify-center gap-1.5 transition shadow-sm active:scale-95 cursor-pointer font-sans"
                          >
                            <Award className="w-3.5 h-3.5 text-amber-400" />
                            {s.chatSignInBtn}
                          </button>

                          {/* OR separator */}
                          <div className="flex items-center my-3 text-[10px] uppercase font-bold tracking-wider text-white/20">
                            <div className="flex-1 border-t border-white/5"></div>
                            <span className="px-2">{s.authOrSeparator}</span>
                            <div className="flex-1 border-t border-white/5"></div>
                          </div>

                          {/* 2. Email & Password registration/login form */}
                          <form onSubmit={handleEmailAuth} className="space-y-3 text-left">
                            <div className="text-center font-bold text-[10.5px] tracking-wide text-indigo-400 mb-1">
                              {isAuthSignUpMode ? s.authSignUpWithEmail : s.authSignInWithEmail}
                            </div>
                            
                            <div>
                              <label className="block text-[10px] font-semibold text-white/50 mb-1">{s.authEmailLabel}</label>
                              <input
                                type="email"
                                required
                                value={authEmail}
                                onChange={(e) => setAuthEmail(e.target.value)}
                                className={`w-full p-2 rounded-lg text-xs outline-none transition ${styleInput}`}
                                placeholder="name@example.com"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-semibold text-white/50 mb-1">{s.authPasswordLabel}</label>
                              <input
                                type="password"
                                required
                                minLength={6}
                                value={authPassword}
                                onChange={(e) => setAuthPassword(e.target.value)}
                                className={`w-full p-2 rounded-lg text-xs outline-none transition ${styleInput}`}
                                placeholder="••••••••"
                              />
                            </div>

                            <button
                              type="submit"
                              disabled={isAuthSubmitting}
                              className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition text-center flex items-center justify-center gap-1.5 cursor-pointer ${
                                isAuthSubmitting ? "bg-indigo-600/50 cursor-not-allowed text-white/50" : "bg-indigo-700 hover:bg-indigo-600 text-white"
                              }`}
                            >
                              {isAuthSubmitting && <RefreshCw className="w-3 h-3 animate-spin" />}
                              {isAuthSignUpMode ? s.authSignUpWithEmail : s.authSignInWithEmail}
                            </button>

                            {/* Toggle sign-up / sign-in */}
                            <button
                              type="button"
                              onClick={() => {
                                setIsAuthSignUpMode(!isAuthSignUpMode);
                                setAuthError(null);
                              }}
                              className="w-full text-center text-[10px] text-indigo-400 hover:underline pt-1 font-semibold cursor-pointer"
                            >
                              {isAuthSignUpMode ? s.authToggleToSignIn : s.authToggleToSignUp}
                            </button>
                          </form>

                          {/* OR separator */}
                          <div className="flex items-center my-3 text-[10px] uppercase font-bold tracking-wider text-white/20">
                            <div className="flex-1 border-t border-white/5"></div>
                            <span className="px-2">{s.authOrSeparator}</span>
                            <div className="flex-1 border-t border-white/5"></div>
                          </div>

                          {/* 3. Instant Anonymous Authentication key */}
                          <button
                            type="button"
                            onClick={handleAnonymousAuth}
                            disabled={isAuthSubmitting}
                            className="w-full border border-indigo-500/30 hover:border-indigo-500 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 font-semibold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5" />
                            {s.authAnonymousBtn}
                          </button>

                          {/* Error displaying area */}
                          {authError && !showAuthTroubleshooting && (
                            <div className="p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10.5px] font-semibold text-center leading-normal">
                              ⚠️ {authError}
                            </div>
                          )}

                          {/* Troubleshooting toggle button */}
                          <button
                            onClick={() => setShowAuthTroubleshooting(!showAuthTroubleshooting)}
                            className="text-[10px] text-indigo-400 hover:underline hover:text-indigo-300 font-semibold block mx-auto pt-1 cursor-pointer"
                          >
                            ⚙️ {lang === "fa" ? "مشکلی در ورود/عضویت دارید؟ راهنمای رفع مشکل" : "Having issues signing in/up? 10-Second Fix"}
                          </button>
                        </div>

                        {showAuthTroubleshooting && (
                          <div className={`border p-4 rounded-xl text-left space-y-3 animate-fade-in text-[11.5px] ${
                            isLight ? "bg-amber-50/80 border-amber-200 text-slate-800" : "bg-indigo-950/20 border-indigo-500/10 text-slate-100"
                          }`} style={{ direction: lang === "fa" ? "rtl" : "ltr" }}>
                            <div className="flex justify-between items-center border-b border-indigo-500/10 pb-2">
                              <span className="font-extrabold text-indigo-400 flex items-center gap-1">
                                🛡️ {lang === "fa" ? "راهنمای فعال‌سازی ورود و عضویت" : "Auth Domain Troubleshooting"}
                              </span>
                              <button
                                onClick={() => setShowAuthTroubleshooting(false)}
                                className="text-[10px] px-1.5 py-0.5 rounded border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 cursor-pointer font-bold"
                              >
                                {lang === "fa" ? "بستن" : "Close"}
                              </button>
                            </div>

                            {/* Detected Error Info */}
                            {authError && (
                              <div className="p-2 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10.5px] font-semibold font-mono">
                                {lang === "fa" ? "کد خطای سیستم: " : "Error Code: "} [{authError}]
                              </div>
                            )}

                            <div className="space-y-2 leading-relaxed text-xs">
                              <p className="opacity-90">
                                {lang === "fa" 
                                  ? "فایربیس به صورت پیش‌فرض ورود کاربران را صرفاً از دامنه‌های ثبت‌شده قبول می‌کند. پس از انتشار یا در پیش‌نمایش، دامنه جدید نیز باید ثبت شود:"
                                  : "Firebase restricts logins to registered domains. Once published, your new custom domain must be registered in the Firebase settings:"}
                              </p>

                              <ol className="list-decimal pl-4 pr-4 space-y-2 font-medium">
                                <li>
                                  {lang === "fa" ? (
                                    <span>
                                      وارد لینک زیر شوید تا به کنسول پروژه هدایت شوید:{" "}
                                      <a
                                        href="https://console.firebase.google.com/project/possible-yew-qszp9/authentication/settings"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-indigo-400 hover:underline font-extrabold"
                                      >
                                        تنظیمات گوگل فایربیس
                                      </a>
                                    </span>
                                  ) : (
                                    <span>
                                      Open your dashboard:{" "}
                                      <a
                                        href="https://console.firebase.google.com/project/possible-yew-qszp9/authentication/settings"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-indigo-400 hover:underline font-extrabold"
                                      >
                                        Firebase Console settings
                                      </a>
                                    </span>
                                  )}
                                </li>
                                <li>
                                  {lang === "fa"
                                    ? "به تب Settings (سهم تنظیمات در بالا) رفته و روی بخش Authorized domains بزنید."
                                    : "Click on 'Settings' tab (next to Users/Templates), then 'Authorized domains'."}
                                </li>
                                <li>
                                  {lang === "fa"
                                    ? "روی افزودن دامنه (Add domain) کلیک کنید و دامنه فعلی زیر را جای‌گذاری کنید:"
                                    : "Add a new domain and paste this exact domain URL hostname:"}
                                  
                                  <div className="flex gap-1.5 mt-1.5 items-center">
                                    <input
                                      type="text"
                                      readOnly
                                      value={typeof window !== "undefined" ? window.location.hostname : "ais-build-app.run.app"}
                                      className={`p-1 px-2.5 font-mono text-[10px] rounded border flex-1 outline-none text-center ${
                                        isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#0b0c1b] border-white/10 text-slate-100"
                                      }`}
                                    />
                                    <button
                                      onClick={() => {
                                        if (typeof window !== "undefined") {
                                          navigator.clipboard.writeText(window.location.hostname);
                                          alert(lang === "fa" ? "دامنه با موفقیت کپی شد!" : "Completed! Domain copied to clipboard!");
                                        }
                                      }}
                                      className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] py-1 px-2.5 rounded font-bold cursor-pointer shrink-0"
                                    >
                                      {lang === "fa" ? "کپی" : "Copy"}
                                    </button>
                                  </div>
                                </li>
                              </ol>

                              <div className="pt-2.5 border-t border-indigo-500/10 space-y-2">
                                <p className="text-[10px] opacity-75 italic leading-normal">
                                  {lang === "fa"
                                    ? "⚠️ نکته حریم خصوصی مرورگرها: برخی اوقات مرورگرها به دلیل مسدود بودن کوکی‌های شخص ثالث در آی‌فریم، پاپ‌آپ‌ها را مسدود می‌کنند. باز کردن برنامه در تب مجزا این مشکل را کاملاً حل می‌کند."
                                    : "⚠️ Cross-Origin Note: Third-party cookie blocking inside iframes can sometimes block the login window. Opening the app in a standalone window bypasses this constraint."}
                                </p>
                                <button
                                  onClick={() => {
                                    if (typeof window !== "undefined") {
                                      window.open(window.location.href, "_blank");
                                    }
                                  }}
                                  className="w-full py-1.5 text-[10px] font-bold text-center bg-indigo-500/10 text-indigo-400 border border-indigo-400/20 rounded hover:bg-indigo-500/20 cursor-pointer"
                                >
                                  🚀 {lang === "fa" ? "باز کردن در پنجره مجزای بزرگ" : "Open App in Separate Tab"}
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Authenticated and sync'ed space */
                      <div className="space-y-3">
                        
                        {/* Compact user header with Edit Profile and Sign Out */}
                        <div className="flex items-center justify-between text-[10px] px-1 border-b pb-1.5 border-white/5">
                          <div className={`flex items-center gap-1.5 max-w-[70%] ${styleTextMuted}`}>
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shrink-0" />
                            <span className="truncate font-semibold text-indigo-400 cursor-pointer hover:underline" onClick={() => {
                              if (myProfile) {
                                setViewedProfile(myProfile);
                                setSelectedChatRoom("social");
                                setActiveDmRecipient(null);
                              }
                            }}>
                              {myProfile?.userName || fbUser.displayName || fbUser.email?.split("@")[0]}
                            </span>
                            <span className="opacity-60 truncate">({fbUser.email})</span>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                if (myProfile) {
                                  setViewedProfile(myProfile);
                                  setSelectedChatRoom("social");
                                  setActiveDmRecipient(null);
                                }
                              }}
                              className={`hover:text-amber-400 font-semibold cursor-pointer ${styleTextMuted}`}
                            >
                              ⚙️ {lang === "fa" ? "تنظیمات" : "My Card"}
                            </button>
                            <button
                              onClick={handleSignOut}
                              className={`hover:text-red-400 transition underline font-semibold cursor-pointer ${styleTextMuted}`}
                            >
                              {s.chatSignOutBtn}
                            </button>
                          </div>
                        </div>

                        {/* --- SOCIAL EXPLORERS SCREEN --- */}
                        {selectedChatRoom === "social" ? (
                          <div className="space-y-3">
                            
                            {/* Sub-view A: Peer 1v1 Direct Message Chat */}
                            {activeDmRecipient ? (
                              <div className="space-y-2 animate-fade-in">
                                <div className="flex items-center justify-between bg-indigo-950/20 p-2 rounded-lg border border-indigo-505/10">
                                  <button
                                    onClick={() => setActiveDmRecipient(null)}
                                    className={`flex items-center gap-1 text-[10px] font-bold ${styleTextMuted} hover:${styleTextTitle}`}
                                  >
                                    <ArrowLeft className="w-3.5 h-3.5" />
                                    {s.socialBackToDirectory}
                                  </button>
                                  <span className={`text-[11px] font-bold ${styleTextTitle} flex items-center gap-1`}>
                                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                                    {activeDmRecipient.userName}
                                  </span>
                                  <button
                                    onClick={() => setViewedProfile(activeDmRecipient)}
                                    className="text-[10px] font-semibold text-indigo-400 hover:underline cursor-pointer"
                                  >
                                    {lang === "fa" ? "دیدن پروفایل" : "View Profile"}
                                  </button>
                                </div>

                                {/* DM Message logger */}
                                <div className={`h-[240px] overflow-y-auto p-3 rounded-lg border space-y-3.5 ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#05060d] border-white/5"}`}>
                                  {dmMessages.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center p-4">
                                      <MessageSquare className={`w-6 h-6 mb-1.5 animate-pulse text-indigo-500`} />
                                      <p className={`text-[10px] ${styleTextMuted} leading-normal max-w-[180px]`}>
                                        {s.socialDmNoMessages}
                                      </p>
                                    </div>
                                  ) : (
                                    dmMessages.map((msg) => {
                                      const isMe = msg.senderId === fbUser.uid;
                                      return (
                                        <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"} space-y-1`}>
                                          <div className="flex items-center gap-1 text-[8px] text-white/40">
                                            <span className="font-semibold text-white/50">{msg.senderName}</span>
                                            <span>•</span>
                                            <span>
                                              {msg.createdAt instanceof Date 
                                                ? msg.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                                : "now"
                                              }
                                            </span>
                                          </div>
                                          <div className={`py-1.5 px-2.5 rounded-xl max-w-[85%] text-[11px] border leading-normal break-words ${
                                            isMe
                                              ? "bg-indigo-600 border-indigo-500 text-white rounded-tr-none"
                                              : (isLight 
                                                ? "bg-white border-slate-200 text-slate-800 rounded-tl-none shadow-sm"
                                                : "bg-[#0e1026] border-white/5 text-slate-100 rounded-tl-none")
                                          }`}>
                                            {msg.text}
                                          </div>
                                        </div>
                                      );
                                    })
                                  )}
                                  <div ref={messagesEndRef} />
                                </div>

                                {/* DM Composing input */}
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    value={dmInputText}
                                    onChange={(e) => setDmInputText(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter" && !isSendingDm) {
                                        handleSendDm();
                                      }
                                    }}
                                    placeholder={s.socialDmPlaceholder}
                                    disabled={isSendingDm}
                                    className={`flex-1 text-xs py-1.5 px-3 rounded-lg border outline-none transition focus:ring-1 ${styleInput}`}
                                  />
                                  <button
                                    onClick={handleSendDm}
                                    disabled={isSendingDm || !dmInputText.trim()}
                                    className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold px-3 rounded-lg transition shrink-0 inline-flex items-center justify-center"
                                  >
                                    {isSendingDm ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                                  </button>
                                </div>
                              </div>
                            ) : viewedProfile ? (
                              /* Sub-view B: Profile Details & Liked Songs Shelf */
                              <div className="space-y-3 animate-fade-in">
                                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                                  <button
                                    onClick={() => setViewedProfile(null)}
                                    className={`flex items-center gap-1 text-[10px] font-bold ${styleTextMuted} hover:${styleTextTitle}`}
                                  >
                                    <ArrowLeft className="w-3.5 h-3.5" />
                                    {s.socialBackToDirectory}
                                  </button>
                                  <span className={`text-[10px] font-extrabold uppercase tracking-wide text-indigo-400`}>
                                    {s.socialProfileTitle}
                                  </span>
                                  <div className="w-4" />
                                </div>

                                {/* Profile info rendering */}
                                <div className={`p-3.5 border rounded-xl space-y-3 ${styleSubCard}`}>
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-indigo-600 text-white flex items-center justify-center text-xs font-extrabold">
                                      {viewedProfile.userName.slice(0, 2).toUpperCase()}
                                    </div>
                                    <div className="flex-1 truncate">
                                      <h4 className={`text-xs font-bold leading-tight ${styleTextTitle}`}>{viewedProfile.userName}</h4>
                                      <p className="text-[9px] text-white/40 truncate">{viewedProfile.userEmail}</p>
                                    </div>
                                  </div>

                                  {/* Bio section */}
                                  {isEditingDbProfile && viewedProfile.userId === fbUser.uid ? (
                                    <div className="space-y-2 pt-1">
                                      <input
                                        type="text"
                                        value={editUserName}
                                        onChange={(e) => setEditUserName(e.target.value)}
                                        placeholder="Display Name"
                                        maxLength={40}
                                        className={`w-full text-xs py-1 px-2.5 rounded border outline-none ${styleInput}`}
                                      />
                                      <textarea
                                        value={editBio}
                                        onChange={(e) => setEditBio(e.target.value)}
                                        placeholder={s.socialBioPlaceholder}
                                        maxLength={240}
                                        rows={3}
                                        className={`w-full text-xs py-1 px-2.5 rounded border outline-none ${styleInput}`}
                                      />
                                      <div className="flex gap-2">
                                        <button
                                          onClick={handleUpdateProfile}
                                          className="bg-indigo-600 hover:bg-indigo-500 text-xs text-white px-3 py-1 rounded font-bold transition cursor-pointer"
                                        >
                                          {s.socialSaveProfile}
                                        </button>
                                        <button
                                          onClick={() => setIsEditingDbProfile(false)}
                                          className={`text-xs px-3 py-1 rounded font-semibold border ${styleBorder} hover:${styleTextTitle}`}
                                        >
                                          {lang === "fa" ? "لغو" : "Cancel"}
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="space-y-2">
                                      <p className={`text-[11px] leading-relaxed italic ${styleTextDesc}`}>
                                        "{viewedProfile.bio || (lang === "fa" ? "هنوز بیوگرافی اضافه نشده است." : "Living a quiet cosmic music life...")}"
                                      </p>
                                      
                                      {/* If own profile, show edit trigger */}
                                      {viewedProfile.userId === fbUser.uid && (
                                        <button
                                          onClick={() => {
                                            setEditUserName(viewedProfile.userName);
                                            setEditBio(viewedProfile.bio || "");
                                            setIsEditingDbProfile(true);
                                          }}
                                          className="text-[10px] text-amber-500 hover:text-amber-400 font-bold inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <Edit2 className="w-3 h-3" />
                                          {s.socialEditProfile}
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {/* Music Likes Shelf (People can like musics, shown on profile) */}
                                <div className="space-y-2">
                                  <h4 className={`text-[10px] font-bold uppercase tracking-wider ${styleTextLabel} flex items-center justify-between`}>
                                    <span>💖 {s.socialLikesCount}</span>
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 font-bold">
                                      {allLikes.filter(l => l.userId === viewedProfile.userId).length}
                                    </span>
                                  </h4>

                                  <div className={`max-h-[140px] overflow-y-auto border p-2 rounded-lg space-y-1.5 ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#05060d] border-white/5"}`}>
                                    {allLikes.filter(l => l.userId === viewedProfile.userId).length === 0 ? (
                                      <p className={`text-[10px] text-center py-4 ${styleTextMuted}`}>
                                        {s.socialNoLikes}
                                      </p>
                                    ) : (
                                      allLikes.filter(l => l.userId === viewedProfile.userId).map((like) => (
                                        <div
                                          key={like.id}
                                          className={`flex items-center justify-between p-1.5 rounded-md border text-[11px] hover:border-indigo-500/20 transition ${
                                            isLight ? "bg-white border-slate-100/60" : "bg-white/[0.01] border-white/5"
                                          }`}
                                        >
                                          <div className="truncate flex-1 pr-1">
                                            <p className={`font-semibold truncate ${styleTextTitle}`}>{like.songName}</p>
                                            <p className={`text-[9px] truncate ${styleTextMuted}`}>{like.artist}</p>
                                          </div>
                                          <button
                                            onClick={() => {
                                              // Instantly load this liked song into the analyzer view of the active user for playback/search
                                              setActiveTrack({
                                                found: true,
                                                songName: like.songName,
                                                artist: like.artist,
                                                confidence: 100,
                                                album: "",
                                                releaseYear: "",
                                                genre: "",
                                                vibe: "",
                                                language: "Google Music",
                                                matchedLyrics: "",
                                                lyricsSnippet: "",
                                                description: "A cosmic music lover’s favorite song from their shelf.",
                                                funFact: "",
                                                similarSongs: []
                                              });
                                              alert(lang === "fa" ? `آهنگ "${like.songName}" برای جستجو به پلیر بارگذاری شد!` : `Loaded "${like.songName}" into the identifier analyzer!`);
                                            }}
                                            className="text-[9px] font-bold text-indigo-400 hover:text-indigo-300 py-0.5 px-1.5 rounded bg-indigo-500/10 cursor-pointer"
                                            title="Load this song into core view search"
                                          >
                                            💿 {lang === "fa" ? "بررسی" : "Inspect"}
                                          </button>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                </div>

                                {/* Direct chat option from profile */}
                                {viewedProfile.userId !== fbUser.uid && (
                                  <button
                                    onClick={() => {
                                      setActiveDmRecipient(viewedProfile);
                                      setViewedProfile(null);
                                    }}
                                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2 rounded-xl inline-flex items-center justify-center gap-1 shadow-sm transition active:scale-95 cursor-pointer"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                    {s.socialDirectMessage} {viewedProfile.userName}
                                  </button>
                                )}

                              </div>
                            ) : (
                              /* Sub-view C: Explorers Directory Index */
                              <div className="space-y-3 animate-fade-in">
                                <div className="space-y-1">
                                  <h4 className={`text-xs font-bold ${styleTextTitle}`}>{s.socialDiscoveryTitle}</h4>
                                  <p className={`text-[9px] ${styleTextMuted}`}>{lang === "fa" ? "با دیگر شنوندگان و کاوشگران ارتباط برقرار کنید و سلیقه هم را ببینید." : "Find other music minds, direct message them, and browse their music favorites shelf."}</p>
                                </div>

                                {/* profiles directory scroller */}
                                <div className="space-y-2 max-h-[290px] overflow-y-auto pr-0.5">
                                  {allProfiles.length <= 1 ? (
                                    <div className="text-center py-6 text-[10px] text-white/30">
                                      {lang === "fa" ? "کاوشگر دیگری هنوز آنلاین نیست..." : "Searching the galaxies for other music lovers..."}
                                    </div>
                                  ) : (
                                    allProfiles.map((p) => {
                                      // Skip our own card in directory
                                      if (p.userId === fbUser.uid) return null;
                                      
                                      const likesCount = allLikes.filter(l => l.userId === p.userId).length;
                                      return (
                                        <div
                                          key={p.id}
                                          className={`p-3 border rounded-xl space-y-2 flex flex-col justify-between transition-all hover:scale-[1.01] ${isLight ? "bg-white border-slate-200" : "bg-[#0b0c1b]/60 border-white/5 hover:border-white/10"}`}
                                        >
                                          <div className="flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2 max-w-[70%]">
                                              <div className="w-6 h-6 rounded-full bg-indigo-500 text-white flex items-center justify-center text-[10px] font-extrabold shrink-0">
                                                {p.userName.slice(0, 2).toUpperCase()}
                                              </div>
                                              <span className={`font-bold truncate ${styleTextTitle}`}>
                                                {p.userName}
                                              </span>
                                            </div>
                                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 font-bold flex items-center gap-0.5">
                                              ❤️ {likesCount} {s.socialLikesCount}
                                            </span>
                                          </div>

                                          {p.bio && (
                                            <p className={`text-[10px] italic line-clamp-2 pl-1 ${styleTextMuted}`}>
                                              "{p.bio}"
                                            </p>
                                          )}

                                          <div className="flex gap-2 justify-end pt-1 border-t border-white/[0.03]">
                                            <button
                                              onClick={() => setViewedProfile(p)}
                                              className={`text-[9px] font-bold py-1 px-2.5 rounded border transition cursor-pointer flex items-center gap-1 ${
                                                isLight ? "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700" : "bg-white/5 border-white/5 hover:bg-white/10 text-white/80"
                                              }`}
                                            >
                                              <User className="w-2.5 h-2.5" />
                                              {lang === "fa" ? "مشاهده کارت" : "View profile"}
                                            </button>
                                            <button
                                              onClick={() => {
                                                setActiveDmRecipient(p);
                                                setViewedProfile(null);
                                              }}
                                              className="text-[9px] font-bold py-1 px-2.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer flex items-center gap-1"
                                            >
                                              <MessageSquare className="w-2.5 h-2.5" />
                                              {s.socialDirectMessage}
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                            )}

                          </div>
                        ) : (
                          /* --- NORMAL GLOBAL/TRACK ROOM LIVE CHAT WINDOW --- */
                          <div className="space-y-3">
                            {/* Message log */}
                            <div className={`h-[280px] overflow-y-auto p-3 rounded-lg border space-y-3.5 ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#05060d] border-white/5"}`}>
                              {chatMessages.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center p-4">
                                  <Music className={`w-6 h-6 mb-1.5 animate-pulse ${styleTextMuted}`} />
                                  <p className={`text-[10px] ${styleTextMuted} leading-normal max-w-[180px]`}>
                                    {s.chatNoMessages}
                                  </p>
                                </div>
                              ) : (
                                chatMessages.map((msg) => {
                                  const isMe = msg.userId === fbUser.uid;
                                  const isSystemSharedTrack = !!msg.songName && !!msg.artist;
                                  return (
                                    <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"} space-y-1`}>
                                      <div className="flex items-center gap-1.5 text-[9px] text-white/40">
                                        {/* Clickable userName inside message log to open their Profile */}
                                        <span
                                          onClick={() => {
                                            const p = allProfiles.find(u => u.userId === msg.userId) || {
                                              id: msg.userId,
                                              userId: msg.userId,
                                              userEmail: msg.userEmail,
                                              userName: msg.userName,
                                              bio: "Joined the cosmic fan club!",
                                              updatedAt: new Date()
                                            };
                                            setViewedProfile(p);
                                            setSelectedChatRoom("social");
                                            setActiveDmRecipient(null);
                                          }}
                                          className="font-bold text-indigo-400 hover:text-indigo-300 hover:underline cursor-pointer truncate max-w-[95px] inline-flex items-center gap-0.5"
                                          title="Click to view explorer card profile"
                                        >
                                          {msg.userName}
                                        </span>
                                        <span>•</span>
                                        <span>
                                          {msg.createdAt instanceof Date 
                                            ? msg.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                            : "now"
                                          }
                                        </span>
                                      </div>
                                      
                                      {isSystemSharedTrack ? (
                                        /* Shared Identified track badge message bubble */
                                        <div className={`p-2 rounded-xl border max-w-[90%] text-xs shadow-sm bg-gradient-to-r ${
                                          isLight 
                                            ? "from-indigo-50 to-indigo-100/60 border-indigo-200 text-slate-800" 
                                            : "from-[#0d122e] to-[#0a0d24] border-indigo-500/20 text-slate-200"
                                          } flex items-center gap-2`}>
                                          <div className={`w-6 h-6 rounded-lg flex items-center justify-center bg-indigo-500/10 border ${isLight ? "border-indigo-200" : "border-indigo-500/20"}`}>
                                            <Disc className="w-3.5 h-3.5 text-indigo-400 animate-spin" style={{ animationDuration: "5s" }} />
                                          </div>
                                          <div className="truncate flex-1">
                                            <p className="font-semibold text-[10px] truncate">{msg.songName}</p>
                                            <p className="opacity-75 text-[9px] truncate">{msg.artist}</p>
                                          </div>
                                        </div>
                                      ) : (
                                        /* Normal Text message bubble */
                                        <div className={`py-1.5 px-2.5 rounded-2xl max-w-[85%] text-[11px] border leading-normal break-words ${
                                          isMe
                                            ? "bg-indigo-600 border-indigo-500 text-white rounded-tr-none"
                                            : (isLight 
                                              ? "bg-white border-slate-200 text-slate-800 rounded-tl-none shadow-sm"
                                              : "bg-[#0e1026] border-white/5 text-slate-200 rounded-tl-none")
                                          }`}>
                                          {msg.text}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                              )}
                              <div ref={messagesEndRef} />
                            </div>

                            {/* Message composing row */}
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={chatInputText}
                                onChange={(e) => setChatInputText(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && !isSendingMessage) {
                                    handleSendMessage();
                                  }
                                }}
                                placeholder={s.chatInputPlaceholder}
                                disabled={isSendingMessage}
                                className={`flex-1 text-xs py-1.5 px-3 rounded-lg border outline-none transition focus:ring-1 ${styleInput}`}
                              />
                              <button
                                onClick={() => handleSendMessage()}
                                disabled={isSendingMessage || !chatInputText.trim()}
                                className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold px-3 rounded-lg transition"
                              >
                                {isSendingMessage ? <RefreshCw className="w-3 h-3 animate-spin" /> : s.chatSendBtn}
                              </button>
                            </div>

                            {/* Active Identificator Share Shortcut */}
                            {activeTrack?.found && (
                              <button
                                onClick={() => handleSendMessage({ songName: activeTrack.songName, artist: activeTrack.artist })}
                                disabled={isSendingMessage}
                                className={`w-full text-center text-[9px] font-bold py-1 px-2 rounded-md border inline-flex items-center justify-center gap-1 shadow-sm transition ${
                                  isLight 
                                    ? "bg-indigo-50 border-indigo-100 hover:bg-indigo-100/70 text-indigo-700" 
                                    : "bg-indigo-950/20 border-indigo-500/20 hover:bg-indigo-950/40 text-indigo-400"
                                }`}
                              >
                                <Share2 className="w-3 h-3" />
                                {s.chatShareTrack}
                              </button>
                            )}
                          </div>
                        )}

                      </div>
                    )}

                  </div>
                )}
              </div>
            </div>

            {/* QUICK INSTRUX CARD */}
            <div className={`border p-4 rounded-xl text-xs space-y-2 ${isLight ? "bg-white border-slate-200 text-slate-550 shadow-sm" : "bg-[#0b0d1e]/40 border border-white/5 text-white/50"}`}>
              <h4 className={`font-semibold flex items-center gap-1.5 ${isLight ? "text-slate-700" : "text-white/70"}`}>
                <Info className="w-3.5 h-3.5 text-indigo-500" />
                {s.tipsHeader}
              </h4>
              <ul className="list-disc pl-4 pr-4 space-y-1">
                <li>{s.tips1}</li>
                <li>{s.tips2}</li>
                <li>{s.tips3}</li>
              </ul>
            </div>

            {/* GEMINI & SYSTEM LIMITATIONS CARD */}
            <div className={`border p-4 rounded-xl text-xs space-y-3 ${isLight ? "bg-white border-slate-200 text-slate-550 shadow-sm" : "bg-[#0b0d1e]/40 border border-white/5 text-white/50"}`}>
              <h4 className={`font-semibold flex items-center gap-1.5 border-b pb-2 ${isLight ? "text-slate-700 border-slate-100" : "text-white/75 border-white/5"}`}>
                <AlertCircle className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                {s.limitationsHeader}
              </h4>
              <div className="space-y-2.5">
                <div>
                  <span className={`font-semibold flex items-center gap-1.5 ${isLight ? "text-slate-700" : "text-white/70"}`}>
                    <Zap className="w-3 h-3 text-indigo-500 shrink-0" />
                    {s.limitationsRateTitle}
                  </span>
                  <p className="mt-0.5 leading-relaxed pl-4.5 pr-4.5 opacity-90">{s.limitationsRateDesc}</p>
                </div>
                <div>
                  <span className={`font-semibold flex items-center gap-1.5 ${isLight ? "text-slate-700" : "text-white/70"}`}>
                    <Clock className="w-3 h-3 text-indigo-500 shrink-0" />
                    {s.limitationsAudioTitle}
                  </span>
                  <p className="mt-0.5 leading-relaxed pl-4.5 pr-4.5 opacity-90">{s.limitationsAudioDesc}</p>
                </div>
                <div>
                  <span className={`font-semibold flex items-center gap-1.5 ${isLight ? "text-slate-700" : "text-white/70"}`}>
                    <Sparkles className="w-3 h-3 text-indigo-500 shrink-0" />
                    {s.limitationsModelTitle}
                  </span>
                  <p className="mt-0.5 leading-relaxed pl-4.5 pr-4.5 opacity-90">{s.limitationsModelDesc}</p>
                </div>
              </div>
            </div>

            {/* SELECTION HISTORY SIDE CARD */}
            <div className={`border rounded-2xl p-5 space-y-4 ${styleCard}`}>
              <div className={`flex items-center justify-between border-b ${styleBorder} pb-3`}>
                <h3 className={`text-sm font-bold flex items-center gap-2 ${styleTextTitle}`}>
                  <History className="w-4 h-4 text-indigo-500" />
                  {s.historyTitle} ({history.length})
                </h3>
                {history.length > 0 && (
                  <button
                    onClick={() => saveHistory([])}
                    className={`text-[11px] ${styleTextMuted} hover:text-red-500 flex items-center gap-1 transition cursor-pointer`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {s.historyClear}
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className={`text-center py-6 ${styleTextMuted} text-xs opacity-70`}>
                  {s.historyEmpty}
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTrack(item.track);
                        setActiveInputSnippet(item.inputSnippet);
                      }}
                      className={`w-full text-start p-2.5 rounded-lg transition-all text-xs border flex items-center gap-2.5 group cursor-pointer ${
                        activeTrack && activeTrack.songName === item.track.songName && activeTrack.artist === item.track.artist
                          ? isLight
                            ? "bg-indigo-50/50 border-indigo-200 text-slate-900 shadow-sm"
                            : "bg-indigo-950/20 border-indigo-500/30 text-white"
                          : isLight
                          ? "bg-slate-50 border-slate-200/60 hover:border-slate-300 text-slate-700 hover:text-slate-900"
                          : "bg-white/[0.01] border-white/5 hover:border-white/10 text-white/60 hover:text-white"
                      }`}
                      dir="auto"
                    >
                      <div className={`relative shrink-0 flex items-center justify-center w-7 h-7 rounded-md border text-indigo-500 overflow-hidden ${isLight ? "bg-indigo-50 border-indigo-100" : "bg-indigo-950/40 border-white/5"}`}>
                        {item.track.found && item.track.albumArt ? (
                          <img 
                            src={item.track.albumArt} 
                            alt="" 
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover select-none pointer-events-none"
                          />
                        ) : (
                          item.type === "lyrics" ? <Search className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="flex-1 truncate">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className={`text-[10px] truncate max-w-[70%] ${isLight ? "text-slate-400" : "text-white/30"}`}>{item.inputSnippet}</span>
                          <span className={`text-[9px] shrink-0 ${isLight ? "text-slate-350" : "text-white/20"}`}>{item.timestamp}</span>
                        </div>
                        <div className={`font-semibold truncate max-w-[130px] group-hover:text-indigo-600 transition ${isLight ? "text-slate-800 animate-none" : "text-white"}`}>
                          {item.track.found ? item.track.songName : s.untraceableMelody}
                        </div>
                        <div className={`text-[10px] truncate ${styleTextMuted}`}>{item.track.found ? item.track.artist : s.suggestedAlternatives}</div>
                      </div>
                      <ArrowRight className="w-3 h-3 text-white/10 group-hover:text-indigo-400/70 shrink-0 transition translate-[3px]" />
                    </button>
                  ))}
                </div>
              )}
            </div>

          </section>

          {/* RIGHT COLUMN: Results Display Panel */}
          <main className="lg:col-span-7">
            
            {/* 1. Loader / Analyzer state */}
            {isAnalyzing && (
              <div className={`border rounded-3xl p-12 text-center space-y-8 animate-pulse ${styleCard}`}>
                
                {/* Custom Equalizer visualization during running state */}
                <div className="flex items-end justify-center gap-1.5 h-16 py-1 max-w-sm mx-auto">
                  <span className="w-1.5 bg-indigo-500 rounded-full animate-eq-1" />
                  <span className="w-1.5 bg-indigo-400 rounded-full animate-eq-2" />
                  <span className="w-1.5 bg-indigo-300 rounded-full animate-eq-3" />
                  <span className="w-1.5 bg-emerald-400 rounded-full animate-eq-4" />
                  <span className="w-1.5 bg-indigo-500 rounded-full animate-eq-5" />
                  <span className="w-1.5 bg-indigo-300 rounded-full animate-eq-6" />
                  <span className="w-1.5 bg-indigo-400 rounded-full animate-eq-7" />
                  <span className="w-1.5 bg-emerald-300 rounded-full animate-eq-8" />
                </div>

                <div className="space-y-3">
                  <h3 className={`text-lg font-bold tracking-wide ${styleTextTitle}`}>
                    {analysisType === "lyrics" ? s.analyzingTitleLyrics : s.analyzingTitleMedia}
                  </h3>
                  <p className={`text-sm font-mono text-center max-w-sm mx-auto ${isLight ? "text-indigo-600 font-semibold" : "text-indigo-300/80"}`}>
                    {analysisStep || (analysisType === "lyrics" ? s.analyzingTaskLyrics : s.analyzingTaskMedia)}
                  </p>
                  <p className={`text-xs ${styleTextMuted}`}>
                    {analysisType === "lyrics" 
                      ? s.analyzingStepLyrics 
                      : s.analyzingStepMedia}
                  </p>
                </div>

                <div className={`w-full h-1 rounded-full overflow-hidden max-w-xs mx-auto ${isLight ? "bg-slate-200" : "bg-white/5"}`}>
                  <div className="bg-gradient-to-r from-indigo-500 to-indigo-400 h-full animate-infinite-loading rounded-full" style={{ width: "40%" }}></div>
                </div>
              </div>
            )}

            {/* 2. No query made yet */}
            {!isAnalyzing && !activeTrack && (
              <div className={`border border-dashed ${isLight ? "bg-white border-slate-200/80 shadow-sm" : "bg-[#0b0d1e]/25 border-white/5"} p-16 rounded-3xl text-center flex flex-col items-center justify-center space-y-6`}>
                <div className={`w-16 h-16 ${isLight ? "bg-slate-50 border-slate-200 text-slate-300" : "bg-white/[0.01] border-white/5 text-white/20"} border rounded-2xl flex items-center justify-center select-none`}>
                  <Music className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className={`text-base font-bold ${isLight ? "text-slate-700 animate-none" : "text-white/80"}`}>{s.noSongTitle}</h3>
                  <p className={`text-xs max-w-md mx-auto leading-relaxed ${styleTextMuted}`}>
                    {s.noSongDesc}
                  </p>
                </div>
              </div>
            )}

            {/* 3. Successful identification track output */}
            {!isAnalyzing && activeTrack && (
              <div className="space-y-6 animate-fade-in">
                
                {/* Main Product/Song presentation layout banner */}
                <motion.div
                  id="result-track-card"
                  key={activeTrack ? `${activeTrack.artist}-${activeTrack.songName}` : "empty"}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                  whileHover={{
                    scale: 1.025,
                    borderColor: isLight ? "rgba(99, 102, 241, 0.65)" : "rgba(129, 140, 248, 0.65)",
                    boxShadow: isLight
                      ? "0 25px 30px -5px rgba(0, 0, 0, 0.08), 0 12px 12px -5px rgba(0, 0, 0, 0.03), 0 0 25px rgba(99, 102, 241, 0.35)"
                      : "0 30px 60px -15px rgba(0, 0, 0, 0.5), 0 0 30px rgba(129, 140, 248, 0.45)",
                  }}
                  className={`border rounded-3xl p-6 sm:p-8 relative overflow-hidden font-sans transition-colors duration-500 ease-in-out ${styleCard}`}
                >
                  
                  {/* Neon track glow backing */}
                  <div className={`absolute top-0 right-0 w-44 h-44 ${isLight ? "bg-indigo-100/30" : "bg-indigo-500/10"} rounded-full blur-[60px] pointer-events-none`} />

                  {/* Absolute Clear Button */}
                  <button
                    onClick={() => { setActiveTrack(null); setActiveInputSnippet(""); }}
                    className={`absolute top-4 right-4 p-2 rounded-full transition z-10 cursor-pointer ${isLight ? "bg-slate-100/80 hover:bg-slate-200 text-slate-400 hover:text-slate-800" : "bg-white/5 hover:bg-white/10 text-white/40 hover:text-white"}`}
                    title={s.closeBtn}
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative" dir="auto">
                    
                    {/* Vinyl/CD Cover rotation art simulation */}
                    <div className="relative shrink-0 select-none">
                      <div 
                        className={`w-28 h-28 sm:w-32 sm:h-32 bg-gradient-to-tr ${isLight ? "from-slate-200 to-slate-450 border-slate-300 shadow-md" : "from-[#11132a] to-[#252a55] border-white/10 shadow-2xl"} border-2 rounded-full flex items-center justify-center relative ring-4 ${isLight ? "ring-indigo-50" : "ring-black/30"} overflow-hidden ${
                          warpVinyl 
                            ? "animate-[spin_1.2s_linear_infinite]" 
                            : "animate-[spin_18s_linear_infinite]"
                        }`}
                        style={{
                          animationPlayState: (itunesIsPlaying || warpVinyl) ? "running" : "paused"
                        }}
                      >
                        {activeTrack.found && activeTrack.albumArt ? (
                          <>
                            {/* Rotating picture-disc vinyl cover */}
                            <img 
                              src={activeTrack.albumArt} 
                              alt={`${activeTrack.songName} Title cover`} 
                              referrerPolicy="no-referrer"
                              className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
                            />
                            {/* Transparent black texture + shiny vinyl overlay */}
                            <div className="absolute inset-0 bg-black/10 pointer-events-none" />
                            <div className="absolute inset-2 border border-white/10 rounded-full" />
                            <div className="absolute inset-5 border border-white/5 rounded-full" />
                            <div className="absolute inset-8 border border-white/8 rounded-full" />
                            <div className="absolute inset-11 border border-white/5 rounded-full" />
                            
                            {/* Center spindle spindle hole */}
                            <div className={`w-8 h-8 ${isLight ? "bg-white border-slate-200" : "bg-[#0b0d1e] border-white/15"} border rounded-full flex items-center justify-center ring-4 ring-black/45 shadow-inner z-10`}>
                              <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                            </div>
                          </>
                        ) : (
                          <>
                            {/* Dynamic vinyl groove rings */}
                            <div className={`absolute inset-2 border ${isLight ? "border-slate-400/10" : "border-white/5"} rounded-full`} />
                            <div className={`absolute inset-5 border ${isLight ? "border-slate-400/10" : "border-white/5"} rounded-full`} />
                            <div className={`absolute inset-8 border ${isLight ? "border-slate-400/10" : "border-white/5"} rounded-full`} />
                            <div className={`absolute inset-11 border ${isLight ? "border-slate-400/10" : "border-white/5"} rounded-full`} />
                            
                            {/* Center core cover decoration */}
                            <div className="w-9 h-9 bg-indigo-600 rounded-full flex items-center justify-center ring-2 ring-white/15">
                              <Music className="w-4 h-4 text-white" />
                            </div>
                          </>
                        )}
                      </div>
                      
                      {/* Live playing badge */}
                      {activeTrack.found && (
                        <span className={`absolute bottom-0 right-0 bg-emerald-500 text-black text-[9px] font-bold uppercase tracking-wider py-0.5 px-2 rounded-full border-2 ${isLight ? "border-white" : "border-[#0b0d1e]"}`}>
                          {s.matchFound}
                        </span>
                      )}
                    </div>

                    {/* Metadata Header text */}
                    <div className="flex-1 text-center sm:text-start space-y-2 select-text">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        {activeTrack.found && activeTrack.genre && (
                          <span className={`text-[10px] font-semibold py-1 px-2.5 rounded-full border ${isLight ? "bg-indigo-50 text-indigo-700 border-indigo-150" : "bg-indigo-950/40 text-indigo-300 border-indigo-500/20"}`}>
                            {activeTrack.genre}
                          </span>
                        )}
                        {activeTrack.acousticSource && (
                          <span className={`text-[10px] font-semibold py-1 px-2.5 rounded-full border flex items-center gap-1.5 ${isLight ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-emerald-950/30 text-emerald-300 border-emerald-550/20"}`}>
                            <Zap className="w-3 h-3 text-emerald-500" />
                            {activeTrack.acousticSource}
                          </span>
                        )}
                      </div>

                      <h2 className={`text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight ${styleTextTitle}`}>
                        {activeTrack.found ? activeTrack.songName : s.ambientUnidentified}
                      </h2>
                      
                      <p className={`text-base font-semibold ${isLight ? "text-indigo-600" : "text-indigo-300"}`}>
                        {activeTrack.found ? activeTrack.artist : s.acousticSpecimenShort}
                      </p>

                      {activeTrack.album && (
                        <p className={`text-xs ${styleTextMuted}`}>
                          {s.albumLabel}: <strong className={`font-normal ${isLight ? "text-slate-700 font-medium" : "text-white/60"}`}>{activeTrack.album}</strong> {activeTrack.releaseYear ? `(${activeTrack.releaseYear})` : ""}
                        </p>
                      )}

                      {/* Control buttons block */}
                      {activeTrack.found && (
                        <div className="space-y-4">
                          <div className="pt-2 flex flex-wrap gap-2 justify-center sm:justify-start">
                            {/* Share Button */}
                            <button
                              onClick={() => handleShareResult(activeTrack)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition-all duration-200 active:scale-[0.97] hover:scale-[1.02] cursor-pointer ${
                                copiedSongId === "copiedShare"
                                  ? "bg-emerald-500 border-emerald-500 text-black shadow-md shadow-emerald-500/10"
                                  : isLight
                                  ? "bg-indigo-50 border-indigo-150 text-indigo-750 hover:bg-indigo-100"
                                  : "bg-indigo-950/40 border-indigo-500/20 text-indigo-300 hover:bg-indigo-950/60"
                              }`}
                              title={lang === "fa" ? "اشتراک گذاری" : "Share Song"}
                            >
                              <Share2 className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {copiedSongId === "copiedShare" ? s.shareCopied : s.shareBtn}
                              </span>
                            </button>

                            {/* Like / Unlike Button */}
                            <button
                              onClick={() => {
                                if (!fbUser) {
                                  handleSignIn();
                                  return;
                                }
                                const isLiked = myLikes.some(
                                  (l) => l.songName.toLowerCase() === activeTrack.songName.toLowerCase() && l.artist.toLowerCase() === activeTrack.artist.toLowerCase()
                                );
                                if (isLiked) {
                                  handleUnlikeSong(activeTrack.songName, activeTrack.artist);
                                } else {
                                  handleLikeSong(activeTrack.songName, activeTrack.artist);
                                }
                              }}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition-all duration-200 active:scale-[0.97] hover:scale-[1.02] cursor-pointer ${
                                fbUser && myLikes.some((l) => l.songName.toLowerCase() === activeTrack.songName.toLowerCase() && l.artist.toLowerCase() === activeTrack.artist.toLowerCase())
                                  ? "bg-rose-600 border-rose-500 text-white shadow-md shadow-rose-600/10"
                                  : isLight
                                  ? "bg-rose-50 border-rose-100 text-rose-600 hover:bg-rose-100/80"
                                  : "bg-rose-950/20 border-rose-500/20 text-rose-400 hover:bg-rose-950/40"
                              }`}
                              title={fbUser ? "Like this song" : "Sign in with Google to like this song"}
                            >
                              <Heart className={`w-3.5 h-3.5 shrink-0 ${fbUser && myLikes.some((l) => l.songName.toLowerCase() === activeTrack.songName.toLowerCase() && l.artist.toLowerCase() === activeTrack.artist.toLowerCase()) ? "fill-current text-white" : ""}`} />
                              <span>
                                {fbUser && myLikes.some((l) => l.songName.toLowerCase() === activeTrack.songName.toLowerCase() && l.artist.toLowerCase() === activeTrack.artist.toLowerCase()) 
                                  ? s.socialUnlikeSongBtn 
                                  : s.socialLikeSongBtn}
                              </span>
                            </button>

                            {/* Report Incorrect Button */}
                            <button
                              onClick={() => {
                                  setShowReportForm(!showReportForm);
                                  setReportSuccessMessage(null);
                                  setReportError(null);
                              }}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition-all duration-200 active:scale-[0.97] hover:scale-[1.02] cursor-pointer ${
                                showReportForm
                                  ? "bg-amber-600/10 border-amber-500/30 text-amber-500 hover:bg-amber-600/20"
                                  : isLight
                                  ? "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                                  : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"
                              }`}
                              title={s.reportIncorrectBtn}
                            >
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {s.reportIncorrectBtn}
                              </span>
                            </button>
                          </div>

                          {/* How to download the song instructions block */}
                          <div className={`w-full mt-4 p-4 rounded-xl border text-start space-y-3 animate-fade-in ${
                            isLight 
                              ? "bg-indigo-50/70 border-indigo-150" 
                              : "bg-indigo-950/10 border-indigo-500/20"
                          }`}>
                            <div className="flex items-start gap-2.5">
                              <Download className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                              <div className="space-y-1">
                                <h4 className={`text-xs font-bold ${isLight ? "text-indigo-950" : "text-indigo-400"}`}>
                                  {s.downloadTitle}
                                </h4>
                                <p className={`text-[11px] leading-relaxed ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                  {s.downloadInstructions}
                                </p>
                              </div>
                            </div>

                            {/* Copyable URL bar */}
                            <div className={`flex items-center gap-2 p-1.5 rounded-lg border ${
                              isLight ? "bg-white border-slate-200" : "bg-black/40 border-white/5"
                            }`}>
                              <input
                                type="text"
                                readOnly
                                value={youtubeVideoId ? `https://www.youtube.com/watch?v=${youtubeVideoId}` : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${activeTrack.artist || ""} ${activeTrack.songName || ""} song audio`)}`}
                                className={`flex-1 bg-transparent px-2 text-[10px] select-all outline-none font-mono ${
                                  isLight ? "text-slate-700" : "text-slate-300"
                                }`}
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  const url = youtubeVideoId ? `https://www.youtube.com/watch?v=${youtubeVideoId}` : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${activeTrack.artist || ""} ${activeTrack.songName || ""} song audio`)}`;
                                  try {
                                    await navigator.clipboard.writeText(url);
                                    setCopiedLink(true);
                                    setTimeout(() => setCopiedLink(false), 2000);
                                  } catch (err) {
                                    console.error("Failed to copy link:", err);
                                  }
                                }}
                                className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-[10px] font-bold cursor-pointer transition ${
                                  copiedLink
                                    ? "bg-emerald-500 text-black hover:bg-emerald-600"
                                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                                }`}
                              >
                                {copiedLink ? (
                                  <>
                                    <Check className="w-3 h-3 shrink-0" />
                                    <span>{s.copiedLinkBtn}</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3 shrink-0" />
                                    <span>{s.copyLinkBtn}</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <div className="flex justify-end">
                              <a
                                href={youtubeVideoId ? `https://y2mate.is/en/youtube-to-mp3/${youtubeVideoId}` : "https://y2mate.is/"}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[10px] font-bold transition-all hover:scale-[1.02] ${
                                  isLight 
                                    ? "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100" 
                                    : "bg-rose-950/20 border-rose-500/20 text-rose-400 hover:bg-rose-950/40"
                                }`}
                              >
                                <span>{s.openY2mateBtn}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Report/Correction Form Panel */}
                      {activeTrack.found && showReportForm && (
                        <motion.form
                          onSubmit={handleReportSubmit}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className={`mt-4 p-4 rounded-2xl border text-start select-text shadow-sm w-full ${
                            isLight
                              ? "bg-amber-50/40 border-amber-200 text-slate-800"
                              : "bg-[#1f1810]/40 border-amber-500/10 text-slate-200"
                          }`}
                        >
                          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-500 mb-2.5 flex items-center gap-1.5 animate-pulse">
                            <AlertCircle className="w-3.5 h-3.5" />
                            {s.reportTitle}
                          </h4>

                          {reportSuccessMessage ? (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className={`p-3.5 rounded-xl border text-xs leading-relaxed text-center ${
                                isLight
                                  ? "bg-emerald-50 border-emerald-150 text-emerald-850"
                                  : "bg-emerald-950/25 border-emerald-500/20 text-emerald-300"
                              }`}
                            >
                              <div className="w-8 h-8 rounded-full bg-emerald-500/15 flex items-center justify-center mx-auto mb-2 animate-bounce">
                                <Check className="w-4 h-4 text-emerald-400" />
                              </div>
                              {reportSuccessMessage}
                            </motion.div>
                          ) : (
                            <div className="space-y-3">
                              <label className="block text-[10px] font-semibold text-amber-500 uppercase tracking-wide">
                                {s.reportReasonLabel}
                              </label>

                              {/* Categorized Options Group */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                <label className={`flex items-center gap-2 p-2 rounded-xl border text-[11px] cursor-pointer transition ${
                                  reportReason === "wrong_song"
                                    ? isLight
                                      ? "bg-amber-50 border-amber-300 text-amber-700 font-medium font-semibold"
                                      : "bg-amber-500/10 border-amber-500/45 text-amber-400 font-medium font-semibold"
                                    : isLight
                                    ? "bg-slate-50 border-slate-205 hover:bg-slate-100/50 text-slate-700"
                                    : "bg-white/[0.02] border-white/5 hover:bg-white/5 text-slate-300"
                                }`}>
                                  <input
                                    type="radio"
                                    name="report_reason"
                                    value="wrong_song"
                                    checked={reportReason === "wrong_song"}
                                    onChange={(e) => setReportReason(e.target.value)}
                                    className="accent-amber-500"
                                  />
                                  <span>{s.reportReasonWrongSong}</span>
                                </label>

                                <label className={`flex items-center gap-2 p-2 rounded-xl border text-[11px] cursor-pointer transition ${
                                  reportReason === "wrong_artist"
                                    ? isLight
                                      ? "bg-amber-50 border-amber-300 text-amber-700 font-medium font-semibold"
                                      : "bg-amber-500/10 border-amber-500/45 text-amber-400 font-medium font-semibold"
                                    : isLight
                                    ? "bg-slate-50 border-slate-205 hover:bg-slate-100/50 text-slate-700"
                                    : "bg-white/[0.02] border-white/5 hover:bg-white/5 text-slate-300"
                                }`}>
                                  <input
                                    type="radio"
                                    name="report_reason"
                                    value="wrong_artist"
                                    checked={reportReason === "wrong_artist"}
                                    onChange={(e) => setReportReason(e.target.value)}
                                    className="accent-amber-500"
                                  />
                                  <span>{s.reportReasonWrongArtist}</span>
                                </label>

                                <label className={`flex items-center gap-2 p-2 rounded-xl border text-[11px] cursor-pointer transition ${
                                  reportReason === "wrong_lyrics"
                                    ? isLight
                                      ? "bg-amber-50 border-amber-300 text-amber-700 font-medium font-semibold"
                                      : "bg-amber-500/10 border-amber-500/45 text-amber-400 font-medium font-semibold"
                                    : isLight
                                    ? "bg-slate-50 border-slate-205 hover:bg-slate-100/50 text-slate-705"
                                    : "bg-white/[0.02] border-white/5 hover:bg-white/5 text-slate-300"
                                }`}>
                                  <input
                                    type="radio"
                                    name="report_reason"
                                    value="wrong_lyrics"
                                    checked={reportReason === "wrong_lyrics"}
                                    onChange={(e) => setReportReason(e.target.value)}
                                    className="accent-amber-500"
                                  />
                                  <span>{s.reportReasonWrongLyrics}</span>
                                </label>

                                <label className={`flex items-center gap-2 p-2 rounded-xl border text-[11px] cursor-pointer transition ${
                                  reportReason === "bad_preview"
                                    ? isLight
                                      ? "bg-amber-50 border-amber-300 text-amber-700 font-medium font-semibold"
                                      : "bg-amber-500/10 border-amber-500/45 text-amber-400 font-medium font-semibold"
                                    : isLight
                                    ? "bg-slate-50 border-slate-205 hover:bg-slate-100/50 text-slate-700"
                                    : "bg-white/[0.02] border-white/5 hover:bg-white/5 text-slate-300"
                                }`}>
                                  <input
                                    type="radio"
                                    name="report_reason"
                                    value="bad_preview"
                                    checked={reportReason === "bad_preview"}
                                    onChange={(e) => setReportReason(e.target.value)}
                                    className="accent-amber-500"
                                  />
                                  <span>{s.reportReasonBadPreview}</span>
                                </label>

                                <label className={`flex items-center gap-2 p-2 rounded-xl border text-[11px] cursor-pointer transition sm:col-span-2 ${
                                  reportReason === "other"
                                    ? isLight
                                      ? "bg-amber-50 border-amber-300 text-amber-700 font-medium font-semibold"
                                      : "bg-amber-500/10 border-amber-500/45 text-amber-400 font-medium font-semibold"
                                    : isLight
                                    ? "bg-slate-50 border-slate-205 hover:bg-slate-100/50 text-slate-700"
                                    : "bg-white/[0.02] border-white/5 hover:bg-white/5 text-slate-300"
                                }`}>
                                  <input
                                    type="radio"
                                    name="report_reason"
                                    value="other"
                                    checked={reportReason === "other"}
                                    onChange={(e) => setReportReason(e.target.value)}
                                    className="accent-amber-500"
                                  />
                                  <span>{s.reportReasonOther}</span>
                                </label>
                              </div>

                              {/* Details text area */}
                              <div className="relative">
                                <textarea
                                  value={reportDetails}
                                  onChange={(e) => setReportDetails(e.target.value)}
                                  placeholder={s.reportDetailsPlaceholder}
                                  maxLength={350}
                                  className={`w-full text-xs p-3 px-3.5 rounded-xl border focus:outline-none transition ${
                                    isLight
                                      ? "bg-white border-slate-300 focus:border-amber-400 text-slate-800"
                                      : "bg-black/20 border-white/5 focus:border-amber-500/30 text-slate-100"
                                  }`}
                                  rows={1.5}
                                />
                                <span className={`absolute bottom-2.5 right-3 text-[9px] opacity-65 font-mono`}>
                                  {reportDetails.length}/350
                                </span>
                              </div>

                              {reportError && (
                                <p className="text-[11px] text-red-400 font-medium">{reportError}</p>
                              )}

                              {/* Action Buttons */}
                              <div className="flex items-center justify-end gap-2 pt-1 border-t border-dashed border-white/5">
                                <button
                                  type="button"
                                  onClick={() => setShowReportForm(false)}
                                  className={`px-3 py-1.5 rounded-xl text-xs transition border cursor-pointer ${
                                    isLight
                                      ? "bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-250"
                                      : "bg-white/5 hover:bg-white/10 text-white/50 border-white/5"
                                  }`}
                                >
                                  {s.reportCancelBtn}
                                </button>
                                <button
                                  type="submit"
                                  disabled={reportLoading}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold text-black bg-amber-500 hover:bg-amber-600 border border-amber-425 disabled:opacity-50 transition cursor-pointer flex items-center gap-1.5`}
                                >
                                  {reportLoading ? (
                                    <>
                                      <RefreshCw className="w-3 h-3 animate-spin" />
                                      <span>{s.reportSubmitting}</span>
                                    </>
                                  ) : (
                                    <span>{s.reportSubmitBtn}</span>
                                  )}
                                </button>
                              </div>
                            </div>
                          )}
                        </motion.form>
                      )}

                      {/* iTunes Audio Player Component */}
                      {itunesIsLoading && (
                        <div className={`mt-4 p-3 rounded-2xl border flex items-center gap-3 animate-pulse ${isLight ? "bg-slate-50 border-slate-200" : "bg-white/[0.01] border-white/5"}`}>
                          <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center">
                            <Disc className="w-4 h-4 text-indigo-400 animate-spin" />
                          </div>
                          <span className={`text-xs font-mono ${styleTextMuted}`}>{s.previewLoading}</span>
                        </div>
                      )}

                      {!itunesIsLoading && itunesPreviewUrl && (
                        <div className={`mt-4 p-3.5 rounded-2xl border flex flex-col gap-2.5 shadow-sm ${isLight ? "bg-indigo-50/50 border-indigo-100" : "bg-[#0b0c1c]/40 border-indigo-500/10"}`}>
                          <div className="flex items-center justify-between">
                            <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${isLight ? "text-indigo-650" : "text-indigo-400"}`}>
                              <span className="flex h-1.5 w-1.5 relative">
                                {itunesIsPlaying && (
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                )}
                                <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${itunesIsPlaying ? "bg-emerald-500" : "bg-slate-400"}`}></span>
                              </span>
                              {s.previewTitle}
                            </span>
                            <span className={`text-[10px] font-mono select-none ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                              {formatTime(itunesCurrentTime)} / {formatTime(itunesDuration)}
                            </span>
                          </div>

                          {/* Interactive Audio Equalizer spectrum bar graph representation */}
                          <div className="h-8 flex items-end justify-between gap-[3px] px-3 bg-indigo-500/5 dark:bg-black/30 rounded-xl overflow-hidden py-1 border border-indigo-500/10 select-none relative group transition-colors duration-300">
                            <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold uppercase tracking-widest text-indigo-500/35 pointer-events-none transition-opacity duration-300 group-hover:opacity-10 opacity-100">
                              {itunesIsPlaying ? (lang === "fa" ? "موج زنده با فرکانس آکوستیک" : "Live Acoustic Frequency Wave") : (lang === "fa" ? "آماده به کار اکولایزر" : "Acoustic Spectrum Standby")}
                            </span>
                            {activeVisualizerBars.map((height, i) => (
                              <div
                                key={i}
                                className="flex-1 bg-gradient-to-t from-violet-600 via-indigo-500 to-cyan-400 rounded-t-[2px] transition-all duration-75 ease"
                                style={{ height: `${height}%`, opacity: itunesIsPlaying ? 0.95 : 0.22 }}
                              />
                            ))}
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
                            <div className="flex flex-1 items-center gap-3">
                              <button
                                onClick={toggleItunesPlay}
                                className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center transition-all duration-300 active:scale-90 focus:outline-none cursor-pointer shadow-md ${
                                  itunesIsPlaying
                                    ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/20"
                                    : isLight
                                      ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20 hover:scale-105"
                                      : "bg-indigo-500 hover:bg-indigo-600 text-white shadow-indigo-500/20 hover:scale-105"
                                }`}
                                title={itunesIsPlaying ? s.pausePreview : s.playPreview}
                              >
                                {itunesIsPlaying ? (
                                  <Pause className="w-3.5 h-3.5" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                                )}
                              </button>

                              {/* Progress bar Scrubber */}
                              <div 
                                className="flex-1 relative py-2 cursor-pointer group" 
                                onClick={(e) => {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const clickX = e.clientX - rect.left;
                                  const percent = Math.min(Math.max((clickX / rect.width) * 100, 0), 100);
                                  handleItunesScrub(percent);
                                }}
                              >
                                <div className={`h-1.5 w-full rounded-full transition-all duration-150 ${isLight ? "bg-slate-200 group-hover:h-2" : "bg-white/10 group-hover:h-2"}`}>
                                  <div 
                                    className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full relative"
                                    style={{ width: `${itunesProgress}%` }}
                                  >
                                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white rounded-full shadow border border-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Volume Control widget */}
                            <div className="flex items-center gap-2 justify-end self-end sm:self-auto shrink-0 py-0.5 px-1 bg-black/5 dark:bg-white/[0.02] rounded-xl border border-dashed border-slate-200 dark:border-white/5 sm:border-none sm:bg-transparent">
                              <button
                                type="button"
                                onClick={handleItunesToggleMute}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  isLight ? "hover:bg-slate-200/50 text-slate-500" : "hover:bg-white/5 text-slate-400 hover:text-white"
                                }`}
                                title={itunesMuted ? (lang === "fa" ? "لغو بی‌صدا کردن" : "Unmute") : (lang === "fa" ? "بی‌صدا کردن" : "Mute")}
                              >
                                {itunesMuted || itunesVolume === 0 ? (
                                  <VolumeX className="w-4 h-4 text-rose-500" />
                                ) : (
                                  <Volume2 className="w-4 h-4 text-indigo-400" />
                                )}
                              </button>

                              <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.05"
                                value={itunesMuted ? 0 : itunesVolume}
                                onChange={(e) => {
                                  if (itunesMuted) {
                                    setItunesMuted(false);
                                  }
                                  handleItunesVolumeChange(parseFloat(e.target.value));
                                }}
                                className="w-16 sm:w-20 h-1 bg-slate-200 dark:bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-600 focus:outline-none transition-all"
                                style={{
                                  background: `linear-gradient(to right, #6366f1 0%, #6366f1 ${(itunesMuted ? 0 : itunesVolume) * 100}%, ${isLight ? '#cbd5e1' : 'rgba(255,255,255,0.1)'} ${(itunesMuted ? 0 : itunesVolume) * 100}%, ${isLight ? '#cbd5e1' : 'rgba(255,255,255,0.1)'} 100%)`
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* YouTube Fallback Search Loader */}
                      {youtubeIsLoading && (
                        <div className={`mt-4 p-3 rounded-2xl border flex items-center gap-3`}>
                          <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center">
                            <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
                          </div>
                          <span className={`text-xs font-mono uppercase tracking-wider ${styleTextMuted}`}>{s.youtubeLoading}</span>
                        </div>
                      )}

                      {/* YouTube Fallback Video/Audio Player Component */}
                      {!itunesIsLoading && !youtubeIsLoading && !itunesPreviewUrl && youtubeVideoId && (
                        <div className={`mt-4 p-3.5 rounded-2xl border flex flex-col gap-3 shadow-md ${isLight ? "bg-indigo-50/50 border-indigo-100" : "bg-[#0b0c1c]/40 border-indigo-500/10"}`}>
                          <div className="flex items-center justify-between">
                            <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${isLight ? "text-indigo-650" : "text-indigo-400"}`}>
                              <span className="flex h-1.5 w-1.5 relative">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-indigo-500"></span>
                              </span>
                              {s.youtubeTitle}
                            </span>
                          </div>

                          <div className="relative w-full rounded-xl overflow-hidden aspect-video shadow-inner bg-black border border-indigo-500/15">
                            <iframe 
                              src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=0&mute=0&rel=0&modestbranding=1`} 
                              title="Music Preview Fallback"
                              className="absolute top-0 left-0 w-full h-full border-0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        </div>
                      )}
                      
                      {!itunesIsLoading && !youtubeIsLoading && !itunesPreviewUrl && !youtubeVideoId && activeTrack.found && (
                        <div className={`mt-4 p-2.5 rounded-xl border text-center ${isLight ? "bg-slate-50 border-slate-150" : "bg-white/[0.01]/30 border-white/5"}`}>
                          <p className={`text-[11px] ${styleTextMuted}`}>{s.youtubeNotFound}</p>
                        </div>
                      )}
                    </div>

                  </div>

                  {/* SPECIFIC STRUCT TRACK SPECIFICATION GRID */}
                  {activeTrack.found && (
                    <div className={`grid grid-cols-3 gap-3 mt-8 pt-6 border-t ${styleBorder}`}>
                      <div className={`p-2.5 rounded-xl border text-center ${styleSubCard}`}>
                        <span className={`block text-[10px] uppercase tracking-wider ${isLight ? "text-slate-400" : "text-white/30"}`}>{s.vibe}</span>
                        <span className={`text-xs font-semibold truncate block mt-0.5 ${styleTextTitle}`} title={activeTrack.vibe}>{activeTrack.vibe || "Unknown"}</span>
                      </div>
                      <div className={`p-2.5 rounded-xl border text-center ${styleSubCard}`}>
                        <span className={`block text-[10px] uppercase tracking-wider ${isLight ? "text-slate-400" : "text-white/30"}`}>{s.language}</span>
                        <span className={`text-xs font-semibold truncate block mt-0.5 ${styleTextTitle}`} title={activeTrack.language}>{activeTrack.language || "Unknown"}</span>
                      </div>
                      <div className={`p-2.5 rounded-xl border text-center ${styleSubCard}`}>
                        <span className={`block text-[10px] uppercase tracking-wider ${isLight ? "text-slate-400" : "text-white/30"}`}>{s.year}</span>
                        <span className={`text-xs font-semibold truncate block mt-0.5 ${styleTextTitle}`}>{activeTrack.releaseYear || "Unknown"}</span>
                      </div>
                    </div>
                  )}

                  {/* MAT_LYRICS SLOTS OR SPECULATION */}
                  <div className="mt-6 space-y-4">
                    {/* FULL LYRICS VIEWER OPTION */}
                    {activeTrack.found && (
                      <div className={`border rounded-xl p-5 space-y-3 relative overflow-hidden transition-all duration-300 ${isLight ? "bg-slate-50 border-slate-200" : "bg-white/[0.02] border-white/5"}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-indigo-400">
                            <Book className="w-4 h-4" />
                            {lang === "fa" ? "مخزن متن کامل اثر" : "Full Track Lyrics"}
                          </span>
                          <button
                            onClick={handleToggleFullLyrics}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all duration-200 flex items-center gap-1.5 border shadow-sm ${
                              showFullLyrics
                                ? "bg-indigo-600/10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-600/20"
                                : "bg-indigo-600 border-indigo-500/20 text-white hover:bg-indigo-700"
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                            {showFullLyrics ? s.hideFullLyricsBtn : s.showFullLyricsBtn}
                          </button>
                        </div>

                        {/* Expandable Area */}
                        {showFullLyrics && (
                          <div className={`mt-3 pt-3 border-t border-dashed ${isLight ? "border-slate-200" : "border-white/10"}`}>
                            {fullLyricsLoading && (
                              <div className="flex flex-col items-center justify-center py-8 gap-3">
                                <RefreshCw className="w-6 h-6 text-indigo-500 animate-spin" />
                                <span className={`text-xs font-mono uppercase tracking-wider text-center ${styleTextMuted}`}>
                                  {s.lyricsFetchLoading}
                                </span>
                              </div>
                            )}

                            {fullLyricsError && (
                              <div className="p-3.5 rounded-xl text-center border bg-red-500/5 border-red-500/20">
                                <p className="text-xs text-red-400">{fullLyricsError}</p>
                              </div>
                            )}

                            {fullLyrics && !fullLyricsLoading && !fullLyricsError && (
                              <div className="space-y-3">
                                <div className="max-h-80 overflow-y-auto custom-scrollbar pr-1 bg-black/10 rounded-xl p-4 border border-white/5">
                                  <pre className={`text-xs md:text-sm whitespace-pre-wrap font-sans leading-relaxed text-center ${isLight ? "text-slate-700" : "text-slate-200"}`}>
                                    {fullLyrics}
                                  </pre>
                                </div>
                                <div className="flex items-center justify-between text-[10px] opacity-75">
                                  <span className={`font-mono uppercase ${styleTextMuted}`}>
                                    {s.lyricsSourceLabel} <b className="text-indigo-400 font-medium">{fullLyricsSource}</b>
                                  </span>
                                  <button
                                    onClick={() => handleCopyText(fullLyrics || "", "copiedFullLyrics")}
                                    className={`p-1.5 rounded transition flex items-center gap-1.5 ${isLight ? "text-slate-400 hover:text-slate-755 hover:bg-slate-100" : "text-white/40 hover:text-white hover:bg-white/5"}`}
                                    title="Copy full lyrics"
                                  >
                                    {copiedSongId === "copiedFullLyrics" ? (
                                      <>
                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                                        <span>{lang === "fa" ? "کپی شد" : "Copied!"}</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>{lang === "fa" ? "کپی کل" : "Copy All"}</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* GENIUS EXCLUSIVES OUTBOUND LINKS */}
                    {activeTrack.found && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className={`text-xs ${styleTextMuted}`}>{s.watchStudyLabel}</span>
                        <a
                          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(activeTrack.artist + " " + activeTrack.songName)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-red-900/15 hover:bg-red-900/25 border border-red-900/35 py-1 px-3 rounded-lg text-xs font-semibold text-red-400 hover:text-red-300 transition flex items-center gap-1"
                        >
                          YouTube Video
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <a
                          href={`https://open.spotify.com/search/${encodeURIComponent(activeTrack.artist + " " + activeTrack.songName)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-emerald-900/15 hover:bg-emerald-900/25 border border-emerald-930/35 py-1 px-3 rounded-lg text-xs font-semibold text-emerald-500 hover:text-emerald-400 transition flex items-center gap-1"
                        >
                          Spotify Search
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <a
                          href={`https://genius.com/search?q=${encodeURIComponent(activeTrack.artist + " " + activeTrack.songName)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`py-1 px-3 rounded-lg text-xs font-semibold transition flex items-center gap-1 border ${
                            isLight
                              ? "bg-amber-100/60 hover:bg-amber-200/75 border-amber-300 text-amber-900"
                              : "bg-amber-950/20 hover:bg-amber-900/30 border-amber-500/20 text-amber-400 hover:text-amber-300"
                          }`}
                        >
                          Genius Lyrics
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>

                </motion.div>

                {/* THE STORY & MEANING CARD */}
                {activeTrack.description && (
                  <div className={`border rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl ${styleCard}`}>
                    <h3 className={`text-sm font-bold tracking-wider uppercase flex items-center gap-2 border-b pb-3 ${styleBorder} ${styleTextTitle}`}>
                      <BookOpen className="w-4 h-4 text-indigo-500" />
                      {s.storyHeader}
                    </h3>
                    <p className={`text-xs sm:text-sm leading-relaxed font-sans select-text ${isLight ? "text-slate-650" : "text-white/70"}`}>
                      {activeTrack.description}
                    </p>

                    {activeTrack.funFact && (
                      <div className={`border-l-4 border-emerald-550 rounded-r-xl p-4 text-xs leading-relaxed mt-2 select-text ${isLight ? "bg-emerald-50/60 text-slate-705" : "bg-indigo-950/10 text-white/85"}`}>
                        <strong className="text-emerald-500 font-bold block mb-1 uppercase tracking-wider text-[10px]">{s.triviaHeader}</strong>
                        {activeTrack.funFact}
                      </div>
                    )}
                  </div>
                )}

                {/* SIMILAR RECOMMENDATIONS VIBES LIST */}
                {activeTrack.similarSongs && activeTrack.similarSongs.length > 0 && (
                  <div className={`border rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl ${styleCard}`}>
                    <h3 className={`text-sm font-bold tracking-wider uppercase flex items-center gap-2 border-b pb-3 ${styleBorder} ${styleTextTitle}`}>
                      <Compass className="w-4 h-4 text-indigo-500" />
                      {s.recHeader}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {activeTrack.similarSongs.map((sim, i) => (
                        <div
                          key={i}
                          className={`p-4 rounded-xl space-y-2 flex flex-col justify-between border ${styleSubCard}`}
                        >
                          <div className="space-y-1">
                            <span className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider block">{s.optionLabel} 0{i+1}</span>
                            <h4 className={`font-bold text-xs truncate ${styleTextTitle}`} title={sim.songName}>
                              {sim.songName}
                            </h4>
                            <p className={`text-xs truncate mb-1 ${isLight ? "text-slate-500 font-medium" : "text-white/50"}`}>
                              {s.byLabel} {sim.artist}
                            </p>
                            <p className={`text-[11px] leading-relaxed font-normal ${styleTextMuted}`}>
                              {sim.reason}
                            </p>
                          </div>

                          <div className="pt-3 flex gap-1.5 mt-auto">
                            <a
                              href={`https://open.spotify.com/search/${encodeURIComponent(sim.artist + " " + sim.songName)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`text-[10px] font-semibold py-1 px-2 rounded-lg transition flex items-center gap-1 w-full justify-center border ${isLight ? "bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700" : "bg-emerald-950/20 hover:bg-emerald-950/40 border-emerald-900/30 text-emerald-400"}`}
                            >
                              Spotify
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                            <a
                              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(sim.artist + " " + sim.songName)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`text-[10px] font-semibold py-1 px-2 rounded-lg transition flex items-center gap-1 w-full justify-center border ${isLight ? "bg-red-50 hover:bg-red-100 border-red-200 text-red-700" : "bg-red-950/20 hover:bg-red-950/40 border-red-900/30 text-red-400"}`}
                            >
                              YouTube
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}

          </main>

        </div>

      </div>

      {/* Footer */}
      <footer className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t ${styleBorder} py-8 mt-16 text-center text-xs ${styleTextMuted} space-y-1`}>
        <p>{s.footerText}</p>
        <p>{s.footerCredits}</p>
      </footer>

      {/* Melvin's Particle Explosion Overlay Canvas */}
      <canvas 
        ref={melvinCanvasRef} 
        className="pointer-events-none fixed inset-0 z-[9999] w-full h-full"
      />
    </div>
  );
}
