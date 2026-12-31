'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Cloud,
  Compass,
  Cpu,
  Download,
  Headphones,
  Infinity as InfinityIcon,
  LayoutGrid,
  Loader2,
  Moon,
  PlayCircle,
  Repeat,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AgeGroupConfig,
  LearnerProfile,
  LocaleConfig,
  StoryBook,
  VoiceProfile,
} from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { apiClient } from '@/lib/apiClient';
import { acquireOverlayScrollLock } from '@/lib/overlayScrollLock';
import {
  getFirestoreStoryPosition,
  saveFirestoreStoryPosition,
} from '@/lib/firestoreService';
import {
  prefetchSpeech,
  speakText,
  stopSpeaking,
} from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playPageTurn,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import {
  recordLearnerActivity,
  recordWordReplay,
} from '@/lib/learnerRewards';
import {
  cacheContent,
  enqueueOfflineMutation,
  getCachedContent,
  shouldQueueOfflineError,
} from '@/lib/offlineQueue';
import {
  getCachedStoryIds,
  getStoryOfflineStatus,
  getStoryResourceKey,
  precacheStorybookAssets,
  registerStoryOfflinePack,
  subscribeOfflineCacheStatus,
  verifyStoryOfflineReady,
  type OfflineCacheRecord,
} from '@/lib/swPrecache';
import {
  getCachedDictionaryEntry,
  getMemoryDictionaryEntry,
  saveCachedDictionaryEntry,
} from '@/lib/dictionaryCache';
import {
  getChromeAiSystemHealth,
  isChromeLocalAiPreferred,
  subscribeChromeLocalAiPreference,
  tryChromeLocalDictionaryLookup,
  tryChromeLocalStorySummary,
} from '@/lib/chromeLocalAi';
import { AssetImage } from '@/components/tm-ui/AssetImage';
import { VoiceAccentControls } from '@/components/tm-ui/VoiceAccentControls';
import {
  getDefaultAccentForLocale,
  loadVoiceSelection,
  pickDefaultVoiceForLocale,
  saveVoiceSelection,
  VOICE_PREF_CHANGED_EVENT,
} from '@/lib/voicePreferences';
import dynamic from 'next/dynamic';
import { ModuleLoadingFallback } from '@/components/tm-ui/ModuleLoadingFallback';
import { Select } from '@/components/tm-ui/Select';

const AudiobookPlayer = dynamic(
  () =>
    import('@/components/story-reader/AudiobookPlayer').then(
      (m) => m.AudiobookPlayer
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);
const StoryComprehensionQuiz = dynamic(
  () =>
    import('@/components/story-reader/StoryComprehensionQuiz').then(
      (m) => m.StoryComprehensionQuiz
    ),
  { ssr: false }
);

const StorySourceDiscovery = dynamic(
  () =>
    import('@/components/story-reader/StorySourceDiscovery').then(
      (m) => m.StorySourceDiscovery
    ),
  { loading: () => <ModuleLoadingFallback variant="panel" /> }
);

interface StoryReaderProps {
  learner: LearnerProfile;
  ageGroups?: AgeGroupConfig[];
  languages: LocaleConfig[];
  messages: UiMessages;
  sectionMode?: 'stories' | 'audiobooks';
  storyUsedMinutes?: number;
  storyLimitMinutes?: number;
  onSwitchSection?: (tab: 'stories' | 'audiobooks') => void;
  onOpenPackage?: (packageId?: string) => void;
  accountUid?: string | null;
}

interface WordPopEntry {
  word: string;
  normalized?: string;
  lemma?: string;
  partOfSpeech?: string;
  phonetic?: string;
  meaningVi: string;
  meaningEn: string;
  example?: string;
  assetRef?: string;
  source?: 'cms' | 'builtin' | 'ai' | 'fallback';
  loading?: boolean;
}

const STORY_WORD_GLOSSARY: Record<string, WordPopEntry> = {
  apple: {
    word: 'Apple',
    meaningVi: 'Quả táo — giòn và ngọt',
    meaningEn: 'A sweet, crunchy fruit',
    assetRef: 'img-apple',
  },
  apples: {
    word: 'Apples',
    meaningVi: 'Những quả táo đỏ tươi',
    meaningEn: 'Fresh red apples',
    assetRef: 'img-apple',
  },
  banana: {
    word: 'Banana',
    meaningVi: 'Quả chuối vàng mềm ngọt',
    meaningEn: 'A soft, sweet yellow fruit',
    assetRef: 'img-banana',
  },
  bananas: {
    word: 'Bananas',
    meaningVi: 'Những quả chuối chín vàng',
    meaningEn: 'Ripe yellow bananas',
    assetRef: 'img-banana',
  },
  orange: {
    word: 'Orange',
    meaningVi: 'Quả cam mọng nước giàu vitamin C',
    meaningEn: 'A juicy citrus fruit',
    assetRef: 'img-orange',
  },
  oranges: {
    word: 'Oranges',
    meaningVi: 'Những quả cam mọng nước',
    meaningEn: 'Juicy oranges',
    assetRef: 'img-orange',
  },
  cat: {
    word: 'Cat',
    meaningVi: 'Bạn mèo con êm ái',
    meaningEn: 'A soft, gentle kitten',
    assetRef: 'img-cat',
  },
  dog: {
    word: 'Dog',
    meaningVi: 'Bạn cún con thân thiện',
    meaningEn: 'A friendly playful puppy',
    assetRef: 'img-dog',
  },
  duck: {
    word: 'Duck',
    meaningVi: 'Bạn vịt vàng thích bơi lội',
    meaningEn: 'A cheerful yellow duck',
    assetRef: 'img-duck',
  },
  farm: {
    word: 'Farm',
    meaningVi: 'Nông trại đầy nắng và các bạn thú',
    meaningEn: 'A sunny place where animals live',
    assetRef: 'img-story-sunny-farm',
  },
  market: {
    word: 'Market',
    meaningVi: 'Khu chợ trái cây rực rỡ sắc màu',
    meaningEn: 'A colorful fruit market',
    assetRef: 'img-story-fruit-market',
  },
  táo: {
    word: 'Táo',
    meaningVi: 'Apple — Quả táo giòn ngọt',
    meaningEn: 'Apple — a crunchy red fruit',
    assetRef: 'img-apple',
  },
  chuối: {
    word: 'Chuối',
    meaningVi: 'Banana — Quả chuối vàng',
    meaningEn: 'Banana — a sweet yellow fruit',
    assetRef: 'img-banana',
  },
  cam: {
    word: 'Cam',
    meaningVi: 'Orange — Quả cam thơm mát',
    meaningEn: 'Orange — a juicy citrus fruit',
    assetRef: 'img-orange',
  },
  mèo: {
    word: 'Mèo',
    meaningVi: 'Cat — Chú mèo ngoan',
    meaningEn: 'Cat — a cozy kitten',
    assetRef: 'img-cat',
  },
  chó: {
    word: 'Chó',
    meaningVi: 'Dog — Bạn cún tinh nghịch',
    meaningEn: 'Dog — a playful puppy',
    assetRef: 'img-dog',
  },
  vịt: {
    word: 'Vịt',
    meaningVi: 'Duck — Chú vịt vàng',
    meaningEn: 'Duck — a curious duckling',
    assetRef: 'img-duck',
  },
};

function cleanToken(token: string): string {
  return token
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

function isLongFormStory(item: StoryBook): boolean {
  if (item.storyFormat === 'audiobook' || item.storyFormat === 'long_story') {
    return true;
  }
  if (item.segments.length >= 6) return true;
  return item.segments.some(
    (seg) => Boolean(seg.audioUrlByLocale && Object.keys(seg.audioUrlByLocale).length > 0)
  );
}

export function StoryReader({
  learner,
  ageGroups = [],
  languages,
  messages,
  sectionMode = 'stories',
  storyUsedMinutes = 0,
  storyLimitMinutes = 15,
  onSwitchSection,
  onOpenPackage,
  accountUid = null,
}: StoryReaderProps) {
  const isVi = learner.preferences.interfaceLocale === 'vi';
  const isAudiobookSection = sectionMode === 'audiobooks';
  const [stories, setStories] = useState<StoryBook[]>([]);
  const [viewTab, setViewTab] = useState<'library' | 'discover'>('library');
  const [readerStyle, setReaderStyle] = useState<'audiobook' | 'picture'>(
    isAudiobookSection ? 'audiobook' : 'picture'
  );
  const [ageFilter, setAgeFilter] = useState<string>('all');
  const [librarySearch, setLibrarySearch] = useState<string>('');
  const [activeStoryId, setActiveStoryId] = useState('');
  const [story, setStory] = useState<StoryBook | null>(null);

  const [mobilePictureSettingsOpen, setMobilePictureSettingsOpen] = useState(false);
  const [shelfExpanded, setShelfExpanded] = useState(false);
  const shelfScrollRef = useRef<HTMLDivElement | null>(null);
  const playerStageRef = useRef<HTMLDivElement | null>(null);

  const scrollShelfBy = (direction: 'left' | 'right') => {
    const el = shelfScrollRef.current;
    if (!el) return;
    const step = Math.max(240, Math.round(el.clientWidth * 0.78));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  // Sync reader style whenever switching between Picture Stories and Audiobooks
  useEffect(() => {
    setReaderStyle(isAudiobookSection ? 'audiobook' : 'picture');
    setViewTab('library');
    setMobilePictureSettingsOpen(false);
    setShelfExpanded(false);
  }, [isAudiobookSection]);

  // Close mobile picture settings sheet on Escape & lock background scroll
  useEffect(() => {
    if (!mobilePictureSettingsOpen) return;
    const releaseScrollLock = acquireOverlayScrollLock();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobilePictureSettingsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      releaseScrollLock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobilePictureSettingsOpen]);
  const [narrationLocale, setNarrationLocale] = useState(
    learner.preferences.narrationLocale
  );
  const [voices, setVoices] = useState<VoiceProfile[]>([]);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('');
  const [selectedAccent, setSelectedAccent] = useState<string>(() =>
    getDefaultAccentForLocale(learner.preferences.narrationLocale)
  );
  const [segmentIndex, setSegmentIndex] = useState(0);
  const [speed, setSpeed] = useState(learner.preferences.audioSpeed);
  const [showCaptions, setShowCaptions] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Feature upgrades: Read-along highlight, Interactive Word Pop, Bedtime Mode + Sleep Timer
  const [activeWordIdx, setActiveWordIdx] = useState<number>(-1);
  const [poppedWord, setPoppedWord] = useState<WordPopEntry | null>(null);
  const [savedWordKeys, setSavedWordKeys] = useState<Record<string, boolean>>({});
  const wordLookupSeqRef = useRef(0);
  const [bedtimeMode, setBedtimeMode] = useState(false);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<0 | 5 | 10 | 15>(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number>(0);
  const [bedtimeLoop, setBedtimeLoop] = useState(true);
  const [sleepFinishedNotice, setSleepFinishedNotice] = useState(false);
  const [autoAdvanceCountdown, setAutoAdvanceCountdown] = useState<{
    nextIndex: number;
    isLoop: boolean;
  } | null>(null);
  const [storyRewardedId, setStoryRewardedId] = useState<string | null>(null);
  const [storyOfflineRecord, setStoryOfflineRecord] =
    useState<OfflineCacheRecord>({
      status: 'idle',
      cachedCount: 0,
      totalCount: 0,
    });
  const [cachedStoryIds, setCachedStoryIds] = useState<string[]>([]);
  const [offlineSaving, setOfflineSaving] = useState(false);
  const [offlineAudioProgress, setOfflineAudioProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [audioSavedKey, setAudioSavedKey] = useState<string | null>(null);

  const autoAdvanceTimerRef = useRef<number | null>(null);
  const highlightIntervalRef = useRef<number | null>(null);
  const autoAdvanceRef = useRef(autoAdvance);
  autoAdvanceRef.current = autoAdvance;
  const bedtimeLoopRef = useRef(bedtimeLoop);
  bedtimeLoopRef.current = bedtimeLoop;
  const sleepRemainingRef = useRef(sleepRemainingSec);
  sleepRemainingRef.current = sleepRemainingSec;
  const bedtimeModeRef = useRef(bedtimeMode);
  bedtimeModeRef.current = bedtimeMode;

  const clearAutoTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setAutoAdvanceCountdown(null);
  }, []);

  const clearHighlightTimer = useCallback(() => {
    if (highlightIntervalRef.current !== null) {
      window.clearInterval(highlightIntervalRef.current);
      highlightIntervalRef.current = null;
    }
    setActiveWordIdx(-1);
  }, []);

  useEffect(() => {
    setNarrationLocale(learner.preferences.narrationLocale);
  }, [learner.preferences.narrationLocale]);

  // Bedtime Sleep Timer countdown
  useEffect(() => {
    if (sleepTimerMinutes === 0) {
      setSleepRemainingSec(0);
      return;
    }
    setSleepFinishedNotice(false);
    setSleepRemainingSec(sleepTimerMinutes * 60);
    const id = window.setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          clearAutoTimer();
          clearHighlightTimer();
          stopSpeaking();
          setIsLoadingAudio(false);
          setIsPlaying(false);
          setAutoAdvance(false);
          setSleepTimerMinutes(0);
          setSleepFinishedNotice(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepTimerMinutes, clearAutoTimer, clearHighlightTimer]);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .getStories()
      .then((res) => {
        if (cancelled) return;
        setStories(res.stories);
        void cacheContent('stories:catalog', res.stories);
      })
      .catch(async () => {
        const cached = await getCachedContent<StoryBook[]>('stories:catalog');
        if (!cancelled && cached && cached.length > 0) {
          setStories(cached);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeStoryId) return;
    let cancelled = false;
    clearAutoTimer();
    clearHighlightTimer();
    setSegmentIndex(0);
    setIsPlaying(false);
    setIsLoadingAudio(false);
    setPoppedWord(null);
    const storyCacheKey = `story:${activeStoryId}`;
    apiClient
      .getStory(activeStoryId, learner.id)
      .then((res) => {
        if (cancelled) return;
        setStory(res.story);
        setReaderStyle(isLongFormStory(res.story) ? 'audiobook' : 'picture');
        void cacheContent(storyCacheKey, res.story);
        void precacheStorybookAssets(
          res.story,
          res.story.availableLocales[0] || learner.preferences.narrationLocale
        );
        if (res.story.availableLocales.length > 0) {
          setNarrationLocale((prev) =>
            res.story.availableLocales.includes(prev)
              ? prev
              : res.story.availableLocales[0]
          );
        }
        if (accountUid) {
          void getFirestoreStoryPosition(accountUid, learner.id, activeStoryId)
            .then((fsPos) => {
              if (cancelled) return;
              const resolvedPos = fsPos ?? res.readingPosition;
              if (resolvedPos) {
                setSegmentIndex(
                  Math.min(
                    resolvedPos.segmentIndex,
                    res.story.segments.length - 1
                  )
                );
              }
            })
            .catch(() => {
              if (!cancelled && res.readingPosition) {
                setSegmentIndex(
                  Math.min(
                    res.readingPosition.segmentIndex,
                    res.story.segments.length - 1
                  )
                );
              }
            });
        } else if (res.readingPosition) {
          setSegmentIndex(
            Math.min(
              res.readingPosition.segmentIndex,
              res.story.segments.length - 1
            )
          );
        }
      })
      .catch(async () => {
        const cached = await getCachedContent<StoryBook>(storyCacheKey);
        if (!cancelled && cached) {
          setStory(cached);
          setReaderStyle(isLongFormStory(cached) ? 'audiobook' : 'picture');
        }
      });

    return () => {
      cancelled = true;
      clearAutoTimer();
      clearHighlightTimer();
      stopSpeaking();
    };
  }, [
    activeStoryId,
    learner.id,
    accountUid,
    learner.preferences.narrationLocale,
    clearAutoTimer,
    clearHighlightTimer,
  ]);

  const effectiveNarrationLocale =
    story &&
    story.availableLocales.length > 0 &&
    !story.availableLocales.includes(narrationLocale)
      ? story.availableLocales[0]
      : narrationLocale;

  useEffect(() => {
    let cancelled = false;
    const saved = loadVoiceSelection(learner.id, effectiveNarrationLocale);
    setSelectedAccent(
      saved?.accent || getDefaultAccentForLocale(effectiveNarrationLocale)
    );

    apiClient
      .getVoices(effectiveNarrationLocale)
      .then((res) => {
        if (cancelled) return;
        setVoices(res.voices);
        const savedMatch = saved?.voiceId
          ? res.voices.find((v) => v.voiceId === saved.voiceId)
          : null;
        const preferred =
          savedMatch ??
          pickDefaultVoiceForLocale(res.voices, effectiveNarrationLocale);
        setSelectedVoiceId(preferred?.voiceId ?? '');
      })
      .catch(() => {
        if (!cancelled) {
          setVoices([]);
          setSelectedVoiceId('');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveNarrationLocale, learner.id]);

  const [chromeAiSummaryReady, setChromeAiSummaryReady] = useState(false);
  const [summarizingStory, setSummarizingStory] = useState(false);
  const [storySummary, setStorySummary] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const syncChromeAi = () => {
      if (!isChromeLocalAiPreferred()) {
        setChromeAiSummaryReady(false);
        return;
      }
      void getChromeAiSystemHealth().then((health) => {
        if (!active) return;
        const ready = Boolean(
          health?.tasks.summarizer?.ready ||
            health?.tasks['language-model']?.ready
        );
        setChromeAiSummaryReady(ready);
      });
    };
    syncChromeAi();
    const unsub = subscribeChromeLocalAiPreference(syncChromeAi);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    setStorySummary(null);
  }, [activeStoryId]);

  const handleSummarizeStory = async () => {
    if (!story || summarizingStory) return;
    setSummarizingStory(true);
    try {
      const fullText = story.segments
        .map(
          (seg) =>
            seg.textByLocale.en ??
            seg.textByLocale[effectiveNarrationLocale] ??
            Object.values(seg.textByLocale)[0] ??
            ''
        )
        .filter(Boolean)
        .join('\n\n');
      const res = await tryChromeLocalStorySummary({
        title: story.titles[effectiveNarrationLocale] ?? story.titles.en ?? story.id,
        text: fullText,
        outputLocale: isVi ? 'vi' : 'en',
      });
      if (res?.summary) {
        setStorySummary(res.summary);
        playSuccessChime();
      }
    } finally {
      setSummarizingStory(false);
    }
  };

  useEffect(() => {
    const onVoicePrefChanged = () => {
      const saved = loadVoiceSelection(learner.id, effectiveNarrationLocale);
      if (!saved) return;
      if (saved.accent) setSelectedAccent(saved.accent);
      if (saved.voiceId) setSelectedVoiceId(saved.voiceId);
    };
    window.addEventListener(VOICE_PREF_CHANGED_EVENT, onVoicePrefChanged);
    return () =>
      window.removeEventListener(VOICE_PREF_CHANGED_EVENT, onVoicePrefChanged);
  }, [learner.id, effectiveNarrationLocale]);

  const handleVoiceChange = (nextVoiceId: string) => {
    setSelectedVoiceId(nextVoiceId);
    saveVoiceSelection(learner.id, effectiveNarrationLocale, {
      voiceId: nextVoiceId,
      accent: selectedAccent,
    });
  };

  const handleAccentChange = (nextAccent: string) => {
    setSelectedAccent(nextAccent);
    saveVoiceSelection(learner.id, effectiveNarrationLocale, {
      voiceId: selectedVoiceId,
      accent: nextAccent,
    });
  };

  const sectionStories = useMemo(() => {
    return stories.filter((s) =>
      isAudiobookSection ? isLongFormStory(s) : !isLongFormStory(s)
    );
  }, [stories, isAudiobookSection]);

  // Keep activeStoryId aligned with the active section (Picture Stories vs Audiobooks)
  useEffect(() => {
    const pool = sectionStories.length > 0 ? sectionStories : stories;
    if (pool.length === 0) return;
    if (!pool.some((s) => s.id === activeStoryId)) {
      setActiveStoryId(pool[0].id);
    }
  }, [sectionStories, stories, activeStoryId]);

  const filteredStories = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    const basePool = sectionStories.length > 0 ? sectionStories : stories;
    return basePool.filter((s) => {
      if (ageFilter !== 'all' && !s.ageBands.includes(ageFilter)) {
        return false;
      }
      if (q) {
        const hay = [
          ...Object.values(s.titles),
          ...Object.values(s.summaries),
          s.sourceName || '',
          s.author || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sectionStories, stories, ageFilter, librarySearch]);

  const handleStoryImported = (imported: StoryBook) => {
    clearAutoTimer();
    clearHighlightTimer();
    stopSpeaking();
    setIsPlaying(false);
    setPoppedWord(null);
    setStories((prev) => {
      const next = [imported, ...prev.filter((s) => s.id !== imported.id)];
      void cacheContent('stories:catalog', next);
      return next;
    });
    void cacheContent(`story:${imported.id}`, imported);
    const preferredImportedLocale =
      imported.availableLocales.length > 0 &&
      !imported.availableLocales.includes(narrationLocale)
        ? imported.availableLocales[0]
        : narrationLocale;
    void precacheStorybookAssets(imported, preferredImportedLocale);
    setStory(imported);
    setReaderStyle(isLongFormStory(imported) ? 'audiobook' : 'picture');
    setActiveStoryId(imported.id);
    setSegmentIndex(0);
    if (
      imported.availableLocales.length > 0 &&
      !imported.availableLocales.includes(narrationLocale)
    ) {
      setNarrationLocale(imported.availableLocales[0]);
    }
    setViewTab('library');
  };

  const handleOpenExistingFromDiscovery = (storyId: string) => {
    clearAutoTimer();
    clearHighlightTimer();
    stopSpeaking();
    setIsPlaying(false);
    setActiveStoryId(storyId);
    setViewTab('library');
  };

  const segment = story ? (story.segments[segmentIndex] ?? story.segments[0]) : null;
  const explanationLocale = learner.preferences.explanationLocale;
  const segmentText = segment
    ? (segment.textByLocale[effectiveNarrationLocale] ??
      segment.textByLocale.en ??
      Object.values(segment.textByLocale)[0] ??
      '')
    : '';
  const segmentExplanation = segment
    ? (segment.explanationByLocale[explanationLocale] ??
      segment.explanationByLocale.vi ??
      Object.values(segment.explanationByLocale)[0] ??
      '')
    : '';
  const activeVoice =
    voices.find((v) => v.voiceId === selectedVoiceId) ?? null;
  const isLastPage = story ? segmentIndex + 1 >= story.segments.length : false;
  const words = useMemo(
    () => (segmentText ? segmentText.split(/\s+/).filter(Boolean) : []),
    [segmentText]
  );

  // Track Service Worker Cache API offline readiness for active story
  const currentStoryId = story?.id ?? '';
  const storyRef = useRef<StoryBook | null>(story);
  storyRef.current = story;
  const storiesRef = useRef<StoryBook[]>(stories);
  storiesRef.current = stories;

  useEffect(() => {
    if (!currentStoryId) {
      setStoryOfflineRecord({ status: 'idle', cachedCount: 0, totalCount: 0 });
      return;
    }
    const resourceKey = getStoryResourceKey(
      currentStoryId,
      effectiveNarrationLocale
    );
    const sync = () => {
      setStoryOfflineRecord(getStoryOfflineStatus(resourceKey));
    };
    sync();
    const currentStory = storyRef.current;
    if (currentStory && currentStory.id === currentStoryId) {
      void verifyStoryOfflineReady(currentStory, effectiveNarrationLocale).then(
        (rec) => {
          setStoryOfflineRecord(rec);
        }
      );
    }
    return subscribeOfflineCacheStatus(sync);
  }, [currentStoryId, effectiveNarrationLocale]);

  // Refresh offline badges across the story library shelf
  const storiesCount = stories.length;
  const offlineStatusForList = storyOfflineRecord.status;
  useEffect(() => {
    if (storiesCount === 0) return;
    let cancelled = false;
    void getCachedStoryIds(storiesRef.current).then((ids) => {
      if (!cancelled) setCachedStoryIds(ids);
    });
    return () => {
      cancelled = true;
    };
  }, [storiesCount, currentStoryId, offlineStatusForList]);

  const activeStoryAudioKey = currentStoryId
    ? `${currentStoryId}:${effectiveNarrationLocale}:${selectedVoiceId || 'default'}`
    : '';

  const handleSaveStoryOffline = async () => {
    if (!story || offlineSaving) return;
    setOfflineSaving(true);
    const totalPages = story.segments.length;
    setOfflineAudioProgress({ done: 0, total: totalPages });

    try {
      await cacheContent(`story:${story.id}`, story);
      await precacheStorybookAssets(story, effectiveNarrationLocale, {
        force: true,
      });

      // Prefetch TTS audio for every page into persistent Cache API so narration works offline
      let done = 0;
      for (const seg of story.segments) {
        const text =
          seg.textByLocale[effectiveNarrationLocale] ??
          seg.textByLocale.en ??
          Object.values(seg.textByLocale)[0] ??
          '';
        if (text && !seg.audioUrlByLocale?.[effectiveNarrationLocale]) {
          try {
            await prefetchSpeech({
              text,
              locale: effectiveNarrationLocale,
              accent: selectedAccent,
              voiceProfile: activeVoice,
            });
          } catch {
            // continue caching remaining pages
          }
        }
        done += 1;
        setOfflineAudioProgress({ done, total: totalPages });
      }

      const verified = await verifyStoryOfflineReady(
        story,
        effectiveNarrationLocale
      );
      await registerStoryOfflinePack({
        story,
        narrationLocale: effectiveNarrationLocale,
        audioCount: done,
      });
      setStoryOfflineRecord(verified);
      setAudioSavedKey(activeStoryAudioKey);
      const ids = await getCachedStoryIds(storiesRef.current);
      setCachedStoryIds(ids);
      playSuccessChime();
    } finally {
      setOfflineSaving(false);
      setOfflineAudioProgress(null);
    }
  };

  // Record story completion reward once per story when reaching the final page
  useEffect(() => {
    if (story && isLastPage && storyRewardedId !== story.id) {
      setStoryRewardedId(story.id);
      recordLearnerActivity(learner.id, {
        kind: 'story',
        sourceId: story.id,
        wordsCount: Math.max(3, story.segments.length),
      });
      playCelebrationFanfare();
    }
  }, [story, isLastPage, storyRewardedId, learner.id]);

  if (viewTab === 'library' && (!story || !segment)) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="h-24 rounded-2xl track-inactive" />
          <div className="h-24 rounded-2xl track-inactive" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 rounded-2xl border border-hairline glass overflow-hidden">
            <div className="aspect-[16/10] surface-muted-strong" />
            <div className="p-8 space-y-4">
              <div className="h-4 w-48 rounded track-inactive" />
              <div className="h-24 rounded-xl surface-muted-strong" />
            </div>
          </div>
          <div className="lg:col-span-4 rounded-2xl border border-hairline glass p-6 space-y-4">
            <div className="h-5 w-40 rounded track-inactive" />
            <div className="h-11 rounded-xl surface-muted-strong" />
            <div className="h-11 rounded-xl surface-muted-strong" />
          </div>
        </div>
      </div>
    );
  }

  const effectiveSpeed = bedtimeMode ? Math.min(speed, 0.8) : speed;

  const persistPosition = async (nextIndex: number, nextLocale: string) => {
    if (!story) return;
    const payload = {
      learnerId: learner.id,
      narrationLocale: nextLocale,
      segmentIndex: nextIndex,
    };
    try {
      if (accountUid) {
        await saveFirestoreStoryPosition(accountUid, {
          storyId: story.id,
          ...payload,
        });
      } else {
        await apiClient.saveStoryPosition(story.id, payload);
      }
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch (err) {
      if (shouldQueueOfflineError(err)) {
        await enqueueOfflineMutation({
          kind: 'story_position',
          storyId: story.id,
          payload,
        });
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2000);
      }
    }
  };

  const startReadAlongTicker = (
    text: string,
    rate: number,
    durationSec?: number
  ) => {
    clearHighlightTimer();
    const tokens = text.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return;
    const msPerWord =
      durationSec && Number.isFinite(durationSec) && durationSec > 0.3
        ? Math.max(140, Math.round((durationSec * 1000 * 0.92) / tokens.length))
        : Math.max(220, Math.round(380 / Math.max(0.6, rate)));
    let idx = 0;
    setActiveWordIdx(0);
    highlightIntervalRef.current = window.setInterval(() => {
      idx += 1;
      if (idx >= tokens.length) {
        clearHighlightTimer();
      } else {
        setActiveWordIdx(idx);
      }
    }, msPerWord);
  };

  const playSegmentAt = (idx: number) => {
    if (!story) return;
    const target = story.segments[idx];
    if (!target) return;
    const text =
      target.textByLocale[effectiveNarrationLocale] ??
      target.textByLocale.en ??
      Object.values(target.textByLocale)[0] ??
      '';
    if (!text.trim()) return;
    const audioUrl = target.audioUrlByLocale?.[effectiveNarrationLocale];

    // Prefetch the next page in background for seamless page turns
    const nextSeg = story.segments[idx + 1];
    if (nextSeg && !nextSeg.audioUrlByLocale?.[effectiveNarrationLocale]) {
      const nextText =
        nextSeg.textByLocale[effectiveNarrationLocale] ??
        nextSeg.textByLocale.en ??
        Object.values(nextSeg.textByLocale)[0] ??
        '';
      if (nextText.trim()) {
        prefetchSpeech({
          text: nextText,
          locale: effectiveNarrationLocale,
          accent: selectedAccent,
          voiceProfile: activeVoice,
        });
      }
    }

    speakText({
      text,
      locale: effectiveNarrationLocale,
      accent: selectedAccent,
      rate: effectiveSpeed,
      audioUrl,
      voiceProfile: activeVoice,
      onLoading: () => {
        setIsLoadingAudio(true);
      },
      onStart: (meta) => {
        setIsLoadingAudio(false);
        setIsPlaying(true);
        startReadAlongTicker(text, effectiveSpeed, meta?.durationSec);
      },
      onEnd: () => {
        setIsLoadingAudio(false);
        setIsPlaying(false);
        clearHighlightTimer();
        if (!autoAdvanceRef.current) return;
        const hasNextPage = idx + 1 < story.segments.length;
        const shouldBedtimeLoop =
          !hasNextPage &&
          bedtimeModeRef.current &&
          bedtimeLoopRef.current &&
          sleepRemainingRef.current > 0 &&
          story.segments.length > 1;

        if (hasNextPage || shouldBedtimeLoop) {
          const nextIdx = hasNextPage ? idx + 1 : 0;
          clearAutoTimer();
          setAutoAdvanceCountdown({
            nextIndex: nextIdx,
            isLoop: shouldBedtimeLoop,
          });
          autoAdvanceTimerRef.current = window.setTimeout(() => {
            setAutoAdvanceCountdown(null);
            setSegmentIndex(nextIdx);
            setPoppedWord(null);
            playPageTurn();
            void persistPosition(nextIdx, effectiveNarrationLocale);
            playSegmentAt(nextIdx);
          }, 1400);
        }
      },
    });
  };

  const handlePlayToggle = () => {
    clearAutoTimer();
    setSleepFinishedNotice(false);
    if (isPlaying || isLoadingAudio) {
      stopSpeaking();
      clearHighlightTimer();
      setIsLoadingAudio(false);
      setIsPlaying(false);
      return;
    }
    playSegmentAt(segmentIndex);
  };

  const goToSegment = (nextIndex: number) => {
    clearAutoTimer();
    clearHighlightTimer();
    stopSpeaking();
    setIsLoadingAudio(false);
    setIsPlaying(false);
    setPoppedWord(null);
    setSegmentIndex(nextIndex);
    playPageTurn();
    void persistPosition(nextIndex, effectiveNarrationLocale);
  };

  const handleWordTap = (rawToken: string) => {
    const normalized = cleanToken(rawToken);
    if (!normalized) return;
    const displayWord = rawToken.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    const sourceLocale = effectiveNarrationLocale;
    const targetLocale = explanationLocale || 'vi';
    const seq = ++wordLookupSeqRef.current;

    const memHit = getMemoryDictionaryEntry(
      normalized,
      sourceLocale,
      targetLocale
    );
    const starterHit = STORY_WORD_GLOSSARY[normalized];

    if (memHit) {
      setPoppedWord({ ...memHit, word: displayWord || memHit.word, loading: false });
    } else if (starterHit) {
      setPoppedWord({
        ...starterHit,
        word: displayWord || starterHit.word,
        normalized,
        source: 'builtin',
        loading: false,
      });
    } else {
      setPoppedWord({
        word: displayWord || normalized,
        normalized,
        meaningVi: 'Đang tra nghĩa theo ngữ cảnh câu chuyện...',
        meaningEn: 'Looking up contextual meaning...',
        loading: true,
      });
    }

    playSuccessChime();
    speakText({
      text: displayWord || normalized,
      locale: sourceLocale,
      accent: selectedAccent,
      rate: 0.82,
      voiceProfile: activeVoice,
    });

    if (memHit) return;

    void (async () => {
      const cached = await getCachedDictionaryEntry(
        normalized,
        sourceLocale,
        targetLocale
      );
      if (cached) {
        if (wordLookupSeqRef.current === seq) {
          setPoppedWord({
            ...cached,
            word: displayWord || cached.word,
            loading: false,
          });
        }
        return;
      }

      if (starterHit && typeof navigator !== 'undefined' && !navigator.onLine) {
        return;
      }

      // Local-first: try Chrome Built-in AI on-device lookup when READY
      // (works offline & saves cloud quota), then fall back to server API.
      const localEntry = await tryChromeLocalDictionaryLookup({
        word: displayWord || normalized,
        sentence: segmentText,
        sourceLocale,
        targetLocale,
        ageBand: learner.ageBand,
      });
      if (localEntry) {
        await saveCachedDictionaryEntry(localEntry, sourceLocale, targetLocale);
        if (wordLookupSeqRef.current === seq) {
          setPoppedWord({
            ...localEntry,
            word: displayWord || localEntry.word,
            loading: false,
          });
        }
        return;
      }

      try {
        const res = await apiClient.lookupWord({
          word: displayWord || normalized,
          sentence: segmentText,
          sourceLocale,
          targetLocale,
          ageBand: learner.ageBand,
        });
        await saveCachedDictionaryEntry(res.entry, sourceLocale, targetLocale);
        if (wordLookupSeqRef.current === seq) {
          setPoppedWord({
            ...res.entry,
            word: displayWord || res.entry.word,
            loading: false,
          });
        }
      } catch {
        if (wordLookupSeqRef.current === seq && !starterHit) {
          setPoppedWord({
            word: displayWord || normalized,
            normalized,
            meaningVi:
              'Chạm "Nghe chậm" để luyện đọc từ này, hoặc lưu vào sổ ôn tập khi trực tuyến.',
            meaningEn:
              'Tap "Listen slowly" to practice this word, or save it to your review deck.',
            source: 'fallback',
            loading: false,
          });
        }
      }
    })();
  };

  const handleSavePoppedWordForReview = (entry: WordPopEntry) => {
    const key = entry.normalized || cleanToken(entry.word);
    if (!key) return;
    recordWordReplay(
      learner.id,
      `story-word:${key}`,
      entry.word,
      effectiveNarrationLocale,
      {
        meaningVi: entry.source === 'fallback' ? undefined : entry.meaningVi,
        meaningEn: entry.source === 'fallback' ? undefined : entry.meaningEn,
        phonetic: entry.phonetic,
        example: entry.example,
        assetRef: entry.assetRef,
      }
    );
    setSavedWordKeys((prev) => ({ ...prev, [key]: true }));
    playSuccessChime();
  };

  const getLocaleLabel = (code: string) => {
    const found = languages.find((l) => l.locale === code);
    return found ? `${found.nativeName} (${found.locale})` : code;
  };

  const toggleBedtimeMode = () => {
    setBedtimeMode((prev) => {
      const next = !prev;
      if (next) {
        if (speed > 0.85) setSpeed(0.8);
        setAutoAdvance(true);
        setSleepFinishedNotice(false);
      } else {
        setSleepTimerMinutes(0);
        setSleepFinishedNotice(false);
      }
      return next;
    });
  };

  const formatTimer = (totalSec: number) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      className={`space-y-5 sm:space-y-6 min-w-0 max-w-full rounded-3xl transition-colors duration-300 ${
        bedtimeMode ? 'bg-[#1C1917] text-[#F5EFE6] p-3.5 sm:p-6' : ''
      }`}
    >
      {/* Section Header & Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-5 border-b border-hairline">
        <div className="space-y-1.5">
          <div
            className={`flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums ${
              bedtimeMode
                ? 'text-stone-400'
                : 'text-subtle'
            }`}
          >
            <span>
              {isAudiobookSection
                ? isVi
                  ? 'Sách nói & Truyện dài nhiều chương'
                  : 'Multi-Chapter Audiobooks & Long Stories'
                : isVi
                  ? 'Truyện kể tranh tương tác'
                  : 'Interactive Picture Stories'}
            </span>
            <span aria-hidden="true">·</span>
            {isAudiobookSection ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold inline-flex items-center gap-1">
                <InfinityIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isVi ? 'Không giới hạn thời gian' : 'Unlimited listening'}</span>
              </span>
            ) : (
              <span className="font-semibold text-muted inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>
                  {isVi
                    ? `Hôm nay: ${storyUsedMinutes}/${storyLimitMinutes} phút`
                    : `Today: ${storyUsedMinutes}/${storyLimitMinutes} min`}
                </span>
              </span>
            )}
          </div>
          <h1
            className={`text-2xl sm:text-3xl font-bold tracking-tight ${
              bedtimeMode
                ? 'text-[#F5EFE6]'
                : 'text-strong'
            }`}
          >
            {isAudiobookSection
              ? isVi
                ? 'Thư viện Sách nói & Truyện dài'
                : 'Audiobooks & Long Stories'
              : isVi
                ? 'Thư viện Truyện kể song ngữ'
                : 'Bilingual Picture Stories'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={`inline-flex rounded-xl border p-1 gap-1 ${
              bedtimeMode
                ? 'border-stone-700 bg-stone-900'
                : 'border-hairline surface-muted-strong'
            }`}
            role="tablist"
            aria-label={isVi ? 'Chế độ thư viện' : 'Library view mode'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'library'}
              onClick={() => setViewTab('library')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewTab === 'library'
                  ? bedtimeMode
                    ? 'bg-stone-800 text-amber-200 shadow-soft'
                    : 'surface-base text-strong shadow-soft'
                  : bedtimeMode
                    ? 'text-stone-400 hover:text-stone-200'
                    : 'text-muted hover:text-strong'
              }`}
            >
              {isAudiobookSection ? (
                <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="tabular-nums">
                {isAudiobookSection
                  ? isVi
                    ? `Kệ sách nói (${sectionStories.length})`
                    : `Audiobooks (${sectionStories.length})`
                  : isVi
                    ? `Kệ truyện (${sectionStories.length})`
                    : `Stories (${sectionStories.length})`}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'discover'}
              onClick={() => {
                clearAutoTimer();
                clearHighlightTimer();
                stopSpeaking();
                setIsLoadingAudio(false);
                setIsPlaying(false);
                setViewTab('discover');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewTab === 'discover'
                  ? bedtimeMode
                    ? 'bg-stone-800 text-amber-200 shadow-soft'
                    : 'surface-base text-accent shadow-soft'
                  : bedtimeMode
                    ? 'text-stone-400 hover:text-stone-200'
                    : 'text-muted hover:text-strong'
              }`}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isVi ? 'Khám phá nguồn mở' : 'Browse Sources'}
              </span>
            </button>
          </div>

          {onSwitchSection && (
            <button
              type="button"
              onClick={() =>
                onSwitchSection(isAudiobookSection ? 'stories' : 'audiobooks')
              }
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                bedtimeMode
                  ? 'border-stone-700 bg-stone-900 text-stone-200 hover:bg-stone-800'
                  : 'border-hairline glass text-muted hover:bg-surface'
              }`}
            >
              {isAudiobookSection ? (
                <BookOpen className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              ) : (
                <Headphones className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              )}
              <span>
                {isAudiobookSection
                  ? isVi
                    ? 'Sang Truyện kể tranh'
                    : 'Switch to Stories'
                  : isVi
                    ? 'Sách nói (Không giới hạn)'
                    : 'Audiobooks (Unlimited)'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleBedtimeMode}
            aria-pressed={bedtimeMode}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              bedtimeMode
                ? 'border-amber-400/50 bg-amber-950/70 text-amber-200 hover:bg-amber-900/70'
                : 'border-hairline glass text-muted hover:bg-surface'
            }`}
          >
            {bedtimeMode ? (
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" aria-hidden="true" />
            )}
            <span>
              {bedtimeMode
                ? isVi
                  ? 'Tắt chế độ ngủ'
                  : 'Exit Bedtime'
                : isVi
                  ? 'Chế độ ngủ'
                  : 'Bedtime'}
            </span>
          </button>
        </div>
      </div>

      {viewTab === 'discover' ? (
        <StorySourceDiscovery
          interfaceLocale={learner.preferences.interfaceLocale}
          ageGroups={ageGroups}
          initialAgeBand={learner.ageBand}
          defaultFormat={isAudiobookSection ? 'audiobook' : 'picture_book'}
          bedtimeMode={bedtimeMode}
          onStoryImported={handleStoryImported}
          onOpenExistingStory={handleOpenExistingFromDiscovery}
        />
      ) : (
        <>
          {/* Visual Story Bookshelf (1-row scrollable rail by default on Mobile & Desktop; expandable to full grid) */}
          {stories.length > 0 && (
            <section
              aria-label={
                isAudiobookSection
                  ? isVi
                    ? 'Kệ sách nói và truyện dài'
                    : 'Audiobooks bookshelf'
                  : isVi
                    ? 'Kệ truyện kể tranh'
                    : 'Picture story bookshelf'
              }
              className="space-y-3 min-w-0 max-w-full"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <h2
                    className={`text-sm font-bold inline-flex items-center gap-2 truncate ${
                      bedtimeMode
                        ? 'text-[#F5EFE6]'
                        : 'text-strong'
                    }`}
                  >
                    {isAudiobookSection ? (
                      <Headphones
                        className={`w-4 h-4 shrink-0 ${
                          bedtimeMode ? 'text-amber-300' : 'text-accent'
                        }`}
                        aria-hidden="true"
                      />
                    ) : (
                      <BookOpen
                        className={`w-4 h-4 shrink-0 ${
                          bedtimeMode ? 'text-amber-300' : 'text-accent'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">
                      {isAudiobookSection
                        ? isVi
                          ? 'Chọn Sách nói & Truyện dài'
                          : 'Choose Audiobook'
                        : isVi
                          ? 'Chọn Truyện kể tranh'
                          : 'Choose Picture Story'}
                    </span>
                  </h2>

                  {/* Scroll Arrows + Expand All Grid Toggle */}
                  {(filteredStories.length > 1 || stories.length > 1) && (
                    <div className="flex items-center gap-1 shrink-0">
                      {!shelfExpanded && (
                        <>
                          <button
                            type="button"
                            onClick={() => scrollShelfBy('left')}
                            aria-label={isVi ? 'Cuộn kệ sang trái' : 'Scroll shelf left'}
                            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border cursor-pointer transition-colors ${
                              bedtimeMode
                                ? 'border-stone-700 bg-stone-900 text-stone-200 hover:bg-stone-800'
                                : 'border-hairline glass text-muted hover:border-accent hover:text-accent'
                            }`}
                          >
                            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => scrollShelfBy('right')}
                            aria-label={isVi ? 'Cuộn kệ sang phải' : 'Scroll shelf right'}
                            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border cursor-pointer transition-colors ${
                              bedtimeMode
                                ? 'border-stone-700 bg-stone-900 text-stone-200 hover:bg-stone-800'
                                : 'border-hairline glass text-muted hover:border-accent hover:text-accent'
                            }`}
                          >
                            <ChevronRight className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => setShelfExpanded((v) => !v)}
                        className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                          shelfExpanded
                            ? bedtimeMode
                              ? 'border-amber-400/50 bg-stone-800 text-amber-200'
                              : 'border-accent bg-accent-soft text-accent'
                            : bedtimeMode
                              ? 'border-stone-700 bg-stone-900 text-stone-300 hover:bg-stone-800'
                              : 'border-hairline glass text-muted hover:border-accent'
                        }`}
                      >
                        {shelfExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span className="tabular-nums">
                          {shelfExpanded
                            ? isVi
                              ? 'Thu gọn'
                              : 'Collapse'
                            : isVi
                              ? `Tất cả (${filteredStories.length > 0 ? filteredStories.length : stories.length})`
                              : `All (${filteredStories.length > 0 ? filteredStories.length : stories.length})`}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:flex-none min-w-[140px]">
                    <Search
                      className="w-3.5 h-3.5 text-subtle absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={librarySearch}
                      onChange={(e) => setLibrarySearch(e.target.value)}
                      placeholder={isVi ? 'Lọc nhanh trên kệ...' : 'Filter shelf...'}
                      className={`min-h-[36px] sm:min-h-[36px] w-full sm:w-44 rounded-xl border pl-8 pr-2.5 text-xs ${
                        bedtimeMode
                          ? 'border-stone-700 bg-stone-900 text-stone-200 placeholder:text-stone-500'
                          : 'border-hairline glass text-muted placeholder:text-subtle'
                      }`}
                    />
                  </div>

                  {ageGroups.length > 0 && (
                    <Select
                      size="sm"
                      value={ageFilter}
                      onChange={(value) => setAgeFilter(value)}
                      aria-label={isVi ? 'Lọc theo nhóm tuổi' : 'Filter by age group'}
                      className={
                        bedtimeMode
                          ? '[--field-bg:#1c1917] [--field-bg-focus:#1c1917] [--hairline-strong:#44403c] [--app-fg:#F5EFE6]'
                          : undefined
                      }
                    >
                      <option value="all">
                        {isVi ? 'Mọi nhóm tuổi' : 'All ages'} ({stories.length})
                      </option>
                      {ageGroups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {isVi ? g.shortLabels.vi : g.shortLabels.en}
                        </option>
                      ))}
                    </Select>
                  )}

                  <button
                    type="button"
                    onClick={() => setViewTab('discover')}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] sm:min-h-[36px] rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      bedtimeMode
                        ? 'border-amber-400/40 bg-stone-800 text-amber-200 hover:bg-stone-700'
                        : 'border-accent bg-accent-soft'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isVi ? 'Tải thêm' : 'Browse Sources'}</span>
                  </button>
                </div>
              </div>

          {/* Horizontal Scrollable Rail (Mobile & Desktop default) OR Full Expandable Grid */}
          <div
            ref={shelfScrollRef}
            className={
              shelfExpanded
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5'
                : 'flex flex-nowrap overflow-x-auto no-scrollbar overscroll-x-contain snap-x snap-proximity gap-3 pb-2 w-full max-w-full min-w-0'
            }
            style={!shelfExpanded ? { WebkitOverflowScrolling: 'touch' } : undefined}
          >
            {(filteredStories.length > 0 ? filteredStories : stories).map((item) => {
              const selected = item.id === activeStoryId;
              const itemTitle =
                item.titles[learner.preferences.interfaceLocale] ||
                item.titles.en ||
                Object.values(item.titles)[0];
              const itemSummary =
                item.summaries[learner.preferences.interfaceLocale] ||
                item.summaries.vi ||
                Object.values(item.summaries)[0] ||
                '';
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    clearAutoTimer();
                    clearHighlightTimer();
                    stopSpeaking();
                    setIsPlaying(false);
                    setActiveStoryId(item.id);
                    if (shelfExpanded) {
                      setShelfExpanded(false);
                      window.setTimeout(() => {
                        playerStageRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      }, 80);
                    }
                  }}
                  className={`group text-left rounded-2xl border p-3 flex items-center gap-3 transition-colors cursor-pointer ${
                    shelfExpanded
                      ? 'w-full'
                      : 'w-[78vw] max-w-[285px] sm:w-[275px] shrink-0 snap-start'
                  } ${
                    bedtimeMode
                      ? selected
                        ? 'border-amber-400/70 bg-stone-800/90'
                        : 'border-stone-700 bg-stone-900/70 hover:border-stone-500'
                      : selected
                        ? 'border-accent bg-accent-soft'
                        : 'border-hairline glass hover:border-accent'
                  }`}
                >
                  <div className="w-16 h-14 sm:w-20 sm:h-16 rounded-xl overflow-hidden border border-hairline surface-muted shrink-0">
                    <AssetImage
                      assetRef={item.coverAssetRef}
                      altOverride={itemTitle}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-sm font-bold truncate ${
                          bedtimeMode
                            ? 'text-[#F5EFE6]'
                            : 'text-strong'
                        }`}
                      >
                        {itemTitle}
                      </p>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {cachedStoryIds.includes(item.id) && (
                          <span
                            title={
                              isVi
                                ? 'Đã lưu sẵn để đọc ngoại tuyến'
                                : 'Cached for offline reading'
                            }
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                              bedtimeMode
                                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700/60'
                                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70'
                            }`}
                          >
                            <Cloud className="w-3 h-3" aria-hidden="true" />
                            <span>Offline</span>
                          </span>
                        )}
                        {selected && (
                          <Check
                            className={`w-4 h-4 shrink-0 ${
                              bedtimeMode ? 'text-amber-300' : 'text-accent'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </div>
                    <p
                      className={`text-xs line-clamp-1 sm:line-clamp-2 ${
                        bedtimeMode
                          ? 'text-stone-400'
                          : 'text-subtle'
                      }`}
                    >
                      {itemSummary}
                    </p>
                      <p
                        className={`text-[11px] font-medium tabular-nums pt-0.5 truncate flex items-center gap-1.5 ${
                          bedtimeMode
                            ? 'text-stone-400'
                            : 'text-subtle'
                        }`}
                      >
                        {isLongFormStory(item) ? (
                          <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-bold shrink-0">
                            <Headphones className="w-3 h-3" aria-hidden="true" />
                            <span>
                              {item.storyFormat === 'audiobook'
                                ? isVi
                                  ? 'Sách nói MP3'
                                  : 'MP3 Audiobook'
                                : isVi
                                  ? 'Truyện dài'
                                  : 'Long Story'}
                            </span>
                          </span>
                        ) : (
                          <span className="shrink-0">
                            {isVi ? 'Truyện tranh' : 'Picture'}
                          </span>
                        )}
                        <span>
                          · {item.segments.length}{' '}
                          {isLongFormStory(item)
                            ? isVi
                              ? 'chương'
                              : 'ch.'
                            : isVi
                              ? 'trang'
                              : 'pages'}
                        </span>
                        {item.sourceName ? ` · ${item.sourceName}` : ''}
                      </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div ref={playerStageRef} className="scroll-mt-20 min-w-0 max-w-full">
      {story && segment && readerStyle === 'audiobook' ? (
        <AudiobookPlayer
          story={story}
          chapterIndex={segmentIndex}
          narrationLocale={effectiveNarrationLocale}
          explanationLocale={explanationLocale}
          interfaceLocale={learner.preferences.interfaceLocale}
          languages={languages}
          voices={voices}
          selectedVoiceId={selectedVoiceId}
          selectedAccent={selectedAccent}
          bedtimeMode={bedtimeMode}
          savedNotice={savedNotice}
          offlineRecord={storyOfflineRecord}
          offlineSaving={offlineSaving}
          offlineAudioProgress={offlineAudioProgress}
          audioSavedForCurrent={audioSavedKey === activeStoryAudioKey}
          onSelectChapter={(idx) => {
            setSegmentIndex(idx);
            void persistPosition(idx, effectiveNarrationLocale);
          }}
          onChangeNarrationLocale={(nextLocale) => {
            setNarrationLocale(nextLocale);
            void persistPosition(segmentIndex, nextLocale);
          }}
          onVoiceChange={handleVoiceChange}
          onAccentChange={handleAccentChange}
          onSaveOffline={() => void handleSaveStoryOffline()}
          onSwitchToPictureMode={() => {
            stopSpeaking();
            setReaderStyle('picture');
          }}
        />
      ) : story && segment ? (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start pb-24 md:pb-20 lg:pb-0 w-full min-w-0">
        {/* Left/Primary Zone: Picture Book Stage (Header + Balanced Illustration + Text + Quick Jump) */}
        <section
          className={`lg:col-span-8 min-w-0 rounded-2xl border overflow-hidden ${
            bedtimeMode
              ? 'border-stone-700 bg-[#26221F]'
              : 'border-hairline glass'
          }`}
        >
          {/* Reading Progress Track */}
          <div
            className={`h-1.5 w-full ${
              bedtimeMode
                ? 'bg-stone-800'
                : 'surface-muted-strong'
            }`}
            role="progressbar"
            aria-label={isVi ? 'Tiến độ đọc truyện' : 'Story reading progress'}
            aria-valuenow={segmentIndex + 1}
            aria-valuemin={1}
            aria-valuemax={story.segments.length}
          >
            <div
              className={`h-full transition-all duration-500 ${
                bedtimeMode
                  ? 'bg-gradient-to-r from-amber-500 to-amber-300'
                  : 'bg-gradient-to-r from-sky-500 to-emerald-500'
              }`}
              style={{
                width: `${Math.round(
                  ((segmentIndex + 1) / Math.max(1, story.segments.length)) *
                    100
                )}%`,
              }}
            />
          </div>

          {/* Clean Single-Row Top Story Stage Header Bar */}
          <div
            className={`px-4 sm:px-6 py-2.5 sm:py-3 border-b flex items-center justify-between gap-2 text-xs tabular-nums ${
              bedtimeMode
                ? 'bg-stone-900/70 border-stone-700 text-stone-300'
                : 'glass-subtle/70 border-hairline text-muted'
            }`}
          >
            <div className="min-w-0 flex-1 flex items-center gap-1.5">
              <h2
                className={`text-sm sm:text-base font-bold truncate ${
                  bedtimeMode
                    ? 'text-[#F5EFE6]'
                    : 'text-strong'
                }`}
              >
                {story.titles[narrationLocale] ?? story.titles.en}
              </h2>
              <span
                className={`text-xs font-semibold shrink-0 ${
                  bedtimeMode ? 'text-amber-300' : 'text-accent'
                }`}
              >
                · {segmentIndex + 1}/{story.segments.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {offlineSaving && offlineAudioProgress ? (
                <span
                  role="status"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold tabular-nums ${
                    bedtimeMode
                      ? 'border-amber-400/40 bg-stone-800 text-amber-200'
                      : 'border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                  }`}
                >
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  <span>
                    {offlineAudioProgress.done}/{offlineAudioProgress.total}
                  </span>
                </span>
              ) : storyOfflineRecord.status === 'ready' ? (
                <div className="inline-flex items-center gap-1.5">
                  <span
                    role="status"
                    title={
                      isVi
                        ? 'Tất cả tranh minh họa và nội dung truyện đã sẵn sàng khi không có mạng'
                        : 'All story pages and illustrations are cached for offline reading'
                    }
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold ${
                      bedtimeMode
                        ? 'border-emerald-700/70 bg-emerald-950/70 text-emerald-300'
                        : 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    <Cloud className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <Check className="w-3 h-3 -ml-1 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">
                      {audioSavedKey === activeStoryAudioKey
                        ? isVi
                          ? 'Đã lưu ngoại tuyến'
                          : 'Saved Offline'
                        : isVi
                          ? 'Sẵn sàng ngoại tuyến'
                          : 'Offline Ready'}
                    </span>
                    <span className="sm:hidden">Offline</span>
                  </span>
                  {audioSavedKey !== activeStoryAudioKey && (
                    <button
                      type="button"
                      onClick={() => void handleSaveStoryOffline()}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        bedtimeMode
                          ? 'border-stone-600 bg-stone-800 text-amber-200 hover:bg-stone-700'
                          : 'border-hairline surface-base text-muted hover:border-accent hover:text-accent'
                      }`}
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span className="hidden sm:inline">{isVi ? 'Lưu giọng' : 'Save audio'}</span>
                      <span className="sm:hidden">{isVi ? 'Giọng' : 'Audio'}</span>
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSaveStoryOffline()}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    bedtimeMode
                      ? 'border-amber-400/40 bg-stone-800 text-amber-200 hover:bg-stone-700'
                      : 'border-hairline surface-base text-muted hover:border-accent hover:text-accent'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{isVi ? 'Lưu ngoại tuyến' : 'Save Offline'}</span>
                  <span className="sm:hidden">{isVi ? 'Lưu' : 'Save'}</span>
                </button>
              )}

              {chromeAiSummaryReady && (
                <button
                  type="button"
                  disabled={summarizingStory}
                  onClick={() => void handleSummarizeStory()}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    bedtimeMode
                      ? 'border-stone-600 bg-stone-800 text-amber-200 hover:bg-stone-700'
                      : 'border-hairline surface-base text-muted hover:border-accent hover:text-accent'
                  }`}
                >
                  {summarizingStory ? (
                    <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <Cpu className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {isVi ? 'Tóm tắt AI' : 'AI Recap'}
                  </span>
                </button>
              )}

              {sleepRemainingSec > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1 text-amber-400 font-semibold">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{formatTimer(sleepRemainingSec)}</span>
                </span>
              )}
              {savedNotice && (
                <span
                  className={`hidden sm:inline font-medium ${
                    bedtimeMode
                      ? 'text-emerald-300'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {messages.story.positionSaved}
                </span>
              )}
            </div>
          </div>

          {storySummary && (
            <div
              className={`px-4 sm:px-6 py-3 border-b flex items-start justify-between gap-3 text-xs leading-relaxed ${
                bedtimeMode
                  ? 'bg-stone-900/80 border-stone-700 text-amber-100'
                  : 'bg-accent-soft border-hairline text-strong'
              }`}
            >
              <div className="flex items-start gap-2 min-w-0">
                <Cpu className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <p className="min-w-0">{storySummary}</p>
              </div>
              <button
                type="button"
                onClick={() => setStorySummary(null)}
                aria-label={isVi ? 'Đóng tóm tắt' : 'Dismiss summary'}
                className="p-1 rounded-md text-subtle hover:text-strong shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Balanced Illustration Frame so Image + Text + Play Controls stay visible together on Desktop & Mobile */}
          <div
            className={`h-[220px] sm:h-[300px] lg:h-[340px] w-full overflow-hidden border-b ${
              bedtimeMode
                ? 'bg-[#2C2722] border-stone-700'
                : 'surface-muted border-hairline'
            }`}
          >
            <AssetImage
              assetRef={segment.assetRef}
              altOverride={story.titles[narrationLocale] ?? story.titles.en}
              className={`w-full h-full object-contain ${
                bedtimeMode
                  ? 'bg-[#2C2722] brightness-90'
                  : 'surface-muted'
              }`}
            />
          </div>

          <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
            {showCaptions && (
              <div
                className={`rounded-xl p-4 sm:p-5 border transition-colors space-y-2.5 ${
                  bedtimeMode
                    ? isPlaying
                      ? 'border-amber-500/60 bg-stone-900/90'
                      : 'border-stone-700 bg-stone-900/60'
                    : isPlaying
                      ? 'border-accent bg-accent-soft'
                      : 'border-hairline surface-muted'
                }`}
              >
                <p
                  className={`text-xl sm:text-2xl font-semibold leading-relaxed flex flex-wrap gap-x-1.5 gap-y-1 ${
                    bedtimeMode
                      ? 'text-[#F5EFE6]'
                      : 'text-strong'
                  }`}
                >
                  {words.map((token, wIdx) => {
                    const normalized = cleanToken(token);
                    const hasGlossary = Boolean(STORY_WORD_GLOSSARY[normalized]);
                    const isReadActive = isPlaying && activeWordIdx === wIdx;
                    return (
                      <button
                        key={`${wIdx}-${token}`}
                        type="button"
                        onClick={() => handleWordTap(token)}
                        title={
                          isVi
                            ? 'Chạm vào từ để nghe phát âm chậm và xem nghĩa'
                            : 'Tap word to hear slow pronunciation & meaning'
                        }
                        className={`rounded-lg px-1 py-0.5 transition-colors cursor-pointer text-left ${
                          isReadActive
                            ? bedtimeMode
                              ? 'bg-amber-400/30 text-amber-100'
                              : 'bg-sky-200/90 dark:bg-sky-500/30 text-sky-950 dark:text-sky-100'
                            : hasGlossary
                              ? bedtimeMode
                                ? 'underline decoration-amber-400/70 decoration-2 underline-offset-4 hover:bg-stone-800'
                                : 'underline decoration-[var(--accent-500)] decoration-2 underline-offset-4 hover:bg-accent-soft'
                              : bedtimeMode
                                ? 'hover:bg-stone-800'
                                : 'hover:bg-accent-soft'
                        }`}
                      >
                        {token}
                      </button>
                    );
                  })}
                </p>

                <p
                  className={`text-[11px] ${
                    bedtimeMode
                      ? 'text-stone-400'
                      : 'text-subtle'
                  }`}
                >
                  {isVi
                    ? 'Mẹo: Chạm vào bất kỳ từ nào để tra nghĩa theo ngữ cảnh, nghe đọc chậm và lưu vào mục ôn tập.'
                    : 'Tip: Tap any word for contextual translation, slow pronunciation, and one-tap review saving.'}
                </p>

                {showTranslation && (
                  <p
                    className={`pt-2 border-t text-base leading-relaxed ${
                      bedtimeMode
                        ? 'border-stone-800 text-stone-300'
                        : 'border-hairline text-muted'
                    }`}
                  >
                    {segmentExplanation}
                  </p>
                )}
              </div>
            )}

            {/* Interactive Contextual Dictionary Pop Card */}
            {poppedWord && (() => {
              const wordKey =
                poppedWord.normalized || cleanToken(poppedWord.word);
              const isSavedForReview = Boolean(wordKey && savedWordKeys[wordKey]);
              const sourceLabel =
                poppedWord.source === 'cms'
                  ? isVi
                    ? 'Từ vựng bài học'
                    : 'Curriculum vocab'
                  : poppedWord.source === 'ai'
                    ? isVi
                      ? 'Từ điển ngữ cảnh'
                      : 'Contextual dictionary'
                    : poppedWord.source === 'builtin'
                      ? isVi
                        ? 'Từ điển nhanh'
                        : 'Quick dictionary'
                      : null;

              return (
                <div
                  className={`rounded-2xl border p-4 flex flex-wrap items-start gap-4 ${
                    bedtimeMode
                      ? 'border-amber-500/40 bg-stone-900 text-[#F5EFE6]'
                      : 'border-accent bg-accent-soft text-strong'
                  }`}
                >
                  {poppedWord.assetRef && (
                    <div className="w-16 h-16 rounded-xl overflow-hidden border border-hairline surface-base shrink-0">
                      <AssetImage
                        assetRef={poppedWord.assetRef}
                        altOverride={poppedWord.word}
                        className="w-full h-full object-contain p-1"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {poppedWord.loading ? (
                        <Loader2
                          className={`w-4 h-4 shrink-0 animate-spin ${
                            bedtimeMode ? 'text-amber-300' : 'text-accent'
                          }`}
                          aria-hidden="true"
                        />
                      ) : (
                        <Sparkles
                          className={`w-4 h-4 shrink-0 ${
                            bedtimeMode ? 'text-amber-300' : 'text-accent'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <p className="text-base font-bold">{poppedWord.word}</p>
                      {poppedWord.phonetic && (
                        <span
                          className={`text-xs font-mono ${
                            bedtimeMode ? 'text-amber-200/90' : 'text-muted'
                          }`}
                        >
                          {poppedWord.phonetic}
                        </span>
                      )}
                      {poppedWord.partOfSpeech && (
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                            bedtimeMode
                              ? 'border-stone-700 bg-stone-800 text-stone-300'
                              : 'border-hairline surface-base text-subtle'
                          }`}
                        >
                          {poppedWord.partOfSpeech}
                        </span>
                      )}
                      {sourceLabel && (
                        <span
                          className={`text-[11px] ${
                            bedtimeMode ? 'text-stone-400' : 'text-subtle'
                          }`}
                        >
                          · {sourceLabel}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-sm leading-relaxed ${
                        bedtimeMode ? 'text-stone-200' : 'text-strong'
                      }`}
                    >
                      {isVi ? poppedWord.meaningVi : poppedWord.meaningEn}
                    </p>
                    {poppedWord.example && (
                      <p
                        className={`text-xs italic ${
                          bedtimeMode ? 'text-stone-400' : 'text-muted'
                        }`}
                      >
                        “{poppedWord.example}”
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        speakText({
                          text: poppedWord.word,
                          locale: effectiveNarrationLocale,
                          accent: selectedAccent,
                          rate: 0.78,
                          voiceProfile: activeVoice,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                        bedtimeMode
                          ? 'bg-amber-600 text-white hover:bg-amber-700'
                          : 'bg-accent-solid text-white'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isVi ? 'Nghe chậm' : 'Listen slowly'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSavePoppedWordForReview(poppedWord)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                        isSavedForReview
                          ? bedtimeMode
                            ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-200'
                            : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : bedtimeMode
                            ? 'border-stone-700 bg-stone-800 text-stone-200 hover:bg-stone-700'
                            : 'border-hairline surface-base text-strong hover:bg-surface'
                      }`}
                    >
                      {isSavedForReview ? (
                        <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {isSavedForReview
                          ? isVi
                            ? 'Đã lưu ôn tập'
                            : 'Saved to review'
                          : isVi
                            ? 'Lưu ôn tập'
                            : 'Save to review'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPoppedWord(null)}
                      aria-label={isVi ? 'Đóng thẻ từ' : 'Close word popup'}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        bedtimeMode
                          ? 'text-stone-400 hover:bg-stone-800'
                          : 'text-subtle hover:bg-surface-strong'
                      }`}
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })()}

            {autoAdvanceCountdown && (
              <div
                role="status"
                className={`rounded-xl border px-3.5 py-2.5 space-y-2 ${
                  bedtimeMode
                    ? 'border-amber-500/40 bg-stone-900/90 text-amber-200'
                    : 'border-sky-200 dark:border-sky-800/70 bg-sky-50/80 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200'
                }`}
              >
                <div className="flex items-center justify-between gap-3 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    {autoAdvanceCountdown.isLoop ? (
                      <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {autoAdvanceCountdown.isLoop
                        ? isVi
                          ? 'Đang quay lại trang 1 để kể tiếp cho bé ngủ ngon...'
                          : 'Gently looping back to page 1 for bedtime...'
                        : isVi
                          ? `Đang tự động chuyển sang trang ${autoAdvanceCountdown.nextIndex + 1}...`
                          : `Turning automatically to page ${autoAdvanceCountdown.nextIndex + 1}...`}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={clearAutoTimer}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${
                      bedtimeMode
                        ? 'bg-stone-800 text-amber-200 hover:bg-stone-700'
                        : 'glass text-muted hover:text-strong'
                    }`}
                  >
                    {isVi ? 'Dừng lật' : 'Cancel'}
                  </button>
                </div>
                <div
                  className={`h-1.5 w-full rounded-full overflow-hidden ${
                    bedtimeMode
                      ? 'bg-stone-800'
                      : 'track-inactive'
                  }`}
                >
                  <motion.div
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 1.35, ease: 'linear' }}
                    className={`h-full rounded-full ${
                      bedtimeMode ? 'bg-amber-400' : 'bg-sky-500'
                    }`}
                  />
                </div>
              </div>
            )}

            {sleepFinishedNotice && (
              <div
                role="status"
                className="rounded-xl border border-amber-400/40 bg-stone-900/90 text-amber-100 px-4 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2">
                  <Moon
                    className="w-4 h-4 text-amber-300 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {isVi
                      ? 'Chúc bé ngủ ngon! Đã tự động dừng kể chuyện theo đồng hồ hẹn giờ.'
                      : 'Sweet dreams! Narration paused automatically as scheduled.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSleepFinishedNotice(false)}
                  aria-label={isVi ? 'Đóng thông báo' : 'Dismiss notice'}
                  className="p-1 rounded-lg text-stone-400 hover:text-amber-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Quick Page Jump Strip for Picture Books (Mobile Play/Prev/Next/Settings are pinned cleanly at the bottom) */}
            {story.segments.length > 1 && (
              <div
                aria-label={isVi ? 'Chọn nhanh trang truyện' : 'Jump to story page'}
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar overscroll-x-contain pb-1 pt-1 border-t border-hairline"
              >
                <span
                  className={`text-[11px] font-semibold mr-1 shrink-0 ${
                    bedtimeMode
                      ? 'text-stone-400'
                      : 'text-subtle'
                  }`}
                >
                  {isVi ? 'Trang:' : 'Page:'}
                </span>
                {story.segments.map((segItem, idx) => {
                  const active = idx === segmentIndex;
                  return (
                    <button
                      key={segItem.id}
                      type="button"
                      onClick={() => goToSegment(idx)}
                      aria-current={active ? 'page' : undefined}
                      className={`min-w-[34px] h-[34px] px-2 rounded-lg text-xs font-bold tabular-nums shrink-0 cursor-pointer transition-colors ${
                        active
                          ? bedtimeMode
                            ? 'bg-amber-600 text-white'
                            : 'bg-invert '
                          : bedtimeMode
                            ? 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                            : 'surface-muted-strong text-muted hover:text-strong'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            )}

            {isLastPage && (
              <div className="space-y-4">
                <div
                  className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                    bedtimeMode
                      ? 'border-emerald-700/60 bg-emerald-950/60 text-emerald-100'
                      : 'border-emerald-200 bg-emerald-50/70'
                  }`}
                >
                  <div className="space-y-0.5">
                    <p
                      className={`text-sm font-bold ${
                        bedtimeMode ? 'text-emerald-100' : 'text-emerald-950'
                      }`}
                    >
                      {isVi
                        ? 'Bé đã đọc hết cuốn truyện này rồi!'
                        : 'You finished the story!'}
                    </p>
                    <p
                      className={`text-xs ${
                        bedtimeMode ? 'text-emerald-200/80' : 'text-emerald-800'
                      }`}
                    >
                      {isVi
                        ? 'Bé có thể đọc lại từ đầu, làm 3 câu đọc hiểu hoặc ôn từ vựng bài học.'
                        : 'Read again from page 1, take the 3-question quiz, or practice lesson words.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => goToSegment(0)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl border text-xs font-semibold cursor-pointer ${
                        bedtimeMode
                          ? 'border-emerald-600 bg-stone-900 text-emerald-100'
                          : 'border-emerald-300 surface-base text-emerald-900 hover:bg-emerald-50'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isVi ? 'Đọc lại' : 'Read again'}</span>
                    </button>
                    {onOpenPackage && story.learningPackageId && (
                      <button
                        type="button"
                        onClick={() => onOpenPackage(story.learningPackageId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                      >
                        <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isVi ? 'Ôn từ vựng bài học' : 'Practice lesson words'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                <StoryComprehensionQuiz
                  key={story.id}
                  story={story}
                  learnerId={learner.id}
                  narrationLocale={effectiveNarrationLocale}
                  explanationLocale={explanationLocale}
                  isVi={isVi}
                  bedtimeMode={bedtimeMode}
                  audioSpeed={effectiveSpeed}
                />
              </div>
            )}
          </div>
        </section>

        {/* Desktop Sticky Right Control Deck: Play + Prev/Next Page + Voice & Bedtime Controls (Zero Scroll!) */}
        <aside
          className={`hidden lg:flex lg:flex-col lg:col-span-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-6rem)] rounded-2xl border overflow-hidden ${
            bedtimeMode
              ? 'border-stone-700 bg-[#26221F] text-[#F5EFE6]'
              : 'border-hairline glass'
          }`}
        >
          {/* Pinned Playback Deck at Top of Right Panel */}
          <div
            className={`p-4 sm:p-5 border-b space-y-3 shrink-0 ${
              bedtimeMode
                ? 'bg-[#1F1B18] border-stone-700'
                : 'glass-subtle/70 border-hairline'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p
                  className={`text-[11px] font-bold uppercase tracking-wide tabular-nums ${
                    bedtimeMode
                      ? 'text-stone-400'
                      : 'text-subtle'
                  }`}
                >
                  {messages.story.pageOf} {segmentIndex + 1} / {story.segments.length}
                </p>
                <h2
                  className={`text-sm font-bold truncate ${
                    bedtimeMode
                      ? 'text-[#F5EFE6]'
                      : 'text-strong'
                  }`}
                >
                  {story.titles[narrationLocale] ?? story.titles.en}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearAutoTimer();
                  clearHighlightTimer();
                  stopSpeaking();
                  setIsPlaying(false);
                  setReaderStyle('audiobook');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold shrink-0 cursor-pointer transition-colors whitespace-nowrap ${
                  bedtimeMode
                    ? 'border-amber-400/50 bg-stone-800 text-amber-200 hover:bg-stone-700'
                    : 'border-accent bg-accent-soft hover:opacity-90'
                }`}
              >
                <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isVi ? 'Sách nói' : 'Audiobook'}</span>
              </button>
            </div>

            <button
              type="button"
              disabled={!segmentText.trim()}
              onClick={handlePlayToggle}
              className={`w-full inline-flex items-center justify-center gap-2 px-5 h-12 rounded-2xl text-white text-sm font-bold shadow-soft disabled:opacity-40 transition-colors cursor-pointer ${
                bedtimeMode ? 'bg-amber-600 hover:bg-amber-700' : 'btn-accent'
              }`}
            >
              {isLoadingAudio ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : isPlaying ? (
                <Square className="w-4 h-4 fill-current" aria-hidden="true" />
              ) : (
                <Volume2 className="w-5 h-5" aria-hidden="true" />
              )}
              <span className="whitespace-nowrap">
                {isLoadingAudio
                  ? isVi
                    ? 'Đang chuẩn bị giọng...'
                    : 'Preparing voice...'
                  : isPlaying
                    ? messages.story.stopAudio
                    : messages.story.playSegment}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={segmentIndex === 0}
                onClick={() => goToSegment(segmentIndex - 1)}
                className={`inline-flex items-center justify-center gap-1.5 px-3 h-10 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer disabled:cursor-default transition-colors ${
                  bedtimeMode
                    ? 'border-stone-700 bg-stone-900 text-stone-200 hover:bg-stone-800'
                    : 'border-hairline surface-base text-muted hover:bg-surface-strong'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="whitespace-nowrap">
                  {messages.story.previousPage}
                </span>
              </button>

              <button
                type="button"
                disabled={isLastPage}
                onClick={() => goToSegment(segmentIndex + 1)}
                className={`inline-flex items-center justify-center gap-1.5 px-3 h-10 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer disabled:cursor-default transition-colors ${
                  bedtimeMode
                    ? 'bg-stone-100 text-stone-900 hover:bg-surface-strong'
                    : 'bg-invert hover:bg-surface-strong'
                }`}
              >
                <span className="whitespace-nowrap">
                  {messages.story.nextPage}
                </span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scrollable Voice, Speed, Bedtime & Display Settings inside Sticky Right Panel */}
          <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
            <p
              className={`text-xs leading-relaxed ${
                bedtimeMode
                  ? 'text-stone-300'
                  : 'text-subtle'
              }`}
            >
              {story.summaries[explanationLocale] ??
                story.summaries.vi ??
                Object.values(story.summaries)[0]}
            </p>

            <div
              className={`space-y-4 pt-3 border-t ${
                bedtimeMode
                  ? 'border-stone-700'
                  : 'border-hairline'
              }`}
            >
            <label className="block space-y-1.5">
              <span
                className={`text-xs font-semibold ${
                  bedtimeMode
                    ? 'text-stone-300'
                    : 'text-muted'
                }`}
              >
                {messages.story.narrationLanguage}
              </span>
              <Select
                size="sm"
                value={effectiveNarrationLocale}
                className={
                  bedtimeMode
                    ? '[--field-bg:#1c1917] [--field-bg-focus:#1c1917] [--hairline-strong:#44403c] [--app-fg:#F5EFE6]'
                    : undefined
                }
                onChange={(value) => {
                  const nextLocale = value;
                  clearAutoTimer();
                  clearHighlightTimer();
                  stopSpeaking();
                  setIsLoadingAudio(false);
                  setIsPlaying(false);
                  setNarrationLocale(nextLocale);
                  void persistPosition(segmentIndex, nextLocale);
                }}
              >
                {story.availableLocales.map((loc) => (
                  <option key={loc} value={loc}>
                    {getLocaleLabel(loc)}
                  </option>
                ))}
              </Select>
            </label>

            <VoiceAccentControls
              locale={effectiveNarrationLocale}
              interfaceLocale={learner.preferences.interfaceLocale}
              voices={voices}
              selectedVoiceId={selectedVoiceId}
              selectedAccent={selectedAccent}
              onVoiceChange={handleVoiceChange}
              onAccentChange={handleAccentChange}
              rate={effectiveSpeed}
              bedtimeMode={bedtimeMode}
              voiceLabel={messages.story.voiceSelect}
              emptyNotice={messages.story.noVoiceAvailable}
            />

            <div className="space-y-1.5">
              <div
                className={`flex items-center justify-between text-xs font-semibold tabular-nums ${
                  bedtimeMode
                    ? 'text-stone-300'
                    : 'text-muted'
                }`}
              >
                <span>{messages.story.speedLabel}</span>
                <span>{effectiveSpeed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.15}
                step={0.05}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
            </div>

            {bedtimeMode && (
              <div className="rounded-xl border border-stone-700 bg-stone-900/70 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {isVi
                        ? 'Hẹn giờ tự động tắt kể chuyện'
                        : 'Bedtime sleep timer'}
                    </span>
                  </span>
                  {sleepRemainingSec > 0 && (
                    <span className="text-xs font-extrabold text-amber-300 tabular-nums">
                      {formatTimer(sleepRemainingSec)}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {([0, 5, 10, 15] as const).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => {
                        setSleepTimerMinutes(mins);
                        if (mins > 0) {
                          setAutoAdvance(true);
                          setSleepFinishedNotice(false);
                        }
                      }}
                      className={`py-1.5 px-1 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                        sleepTimerMinutes === mins
                          ? 'bg-amber-600 text-white'
                          : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                      }`}
                    >
                      {mins === 0
                        ? isVi
                          ? 'Tắt'
                          : 'Off'
                        : `${mins}${isVi ? 'p' : 'm'}`}
                    </button>
                  ))}
                </div>

                {sleepTimerMinutes > 0 && sleepRemainingSec > 0 && (
                  <div className="space-y-2">
                    <div className="h-1.5 w-full rounded-full bg-stone-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-1000"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (sleepRemainingSec / (sleepTimerMinutes * 60)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <label className="flex items-center justify-between gap-2 text-xs text-stone-300 cursor-pointer">
                      <span className="inline-flex items-center gap-1.5">
                        <Repeat className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                        <span>
                          {isVi
                            ? 'Lặp lại nhẹ nhàng đến khi hết giờ'
                            : 'Gently loop story until timer ends'}
                        </span>
                      </span>
                      <input
                        type="checkbox"
                        checked={bedtimeLoop}
                        onChange={(e) => setBedtimeLoop(e.target.checked)}
                        className="w-4 h-4 accent-amber-500"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            <div
              className={`space-y-2.5 pt-2 border-t ${
                bedtimeMode
                  ? 'border-stone-700'
                  : 'border-hairline'
              }`}
            >
              <label
                className={`flex items-center justify-between text-sm cursor-pointer ${
                  bedtimeMode
                    ? 'text-stone-200'
                    : 'text-muted'
                }`}
              >
                <span>
                  {isVi
                    ? 'Tự động lật trang khi đọc xong'
                    : 'Auto-advance pages while reading'}
                </span>
                <input
                  type="checkbox"
                  checked={autoAdvance}
                  onChange={(e) => {
                    setAutoAdvance(e.target.checked);
                    if (!e.target.checked) clearAutoTimer();
                  }}
                  className="w-4 h-4 accent-sky-600"
                />
              </label>
              <label
                className={`flex items-center justify-between text-sm cursor-pointer ${
                  bedtimeMode
                    ? 'text-stone-200'
                    : 'text-muted'
                }`}
              >
                <span>{messages.story.captionsToggle}</span>
                <input
                  type="checkbox"
                  checked={showCaptions}
                  onChange={(e) => setShowCaptions(e.target.checked)}
                  className="w-4 h-4 accent-sky-600"
                />
              </label>
              <label
                className={`flex items-center justify-between text-sm cursor-pointer ${
                  bedtimeMode
                    ? 'text-stone-200'
                    : 'text-muted'
                }`}
              >
                <span>{messages.story.translationToggle}</span>
                <input
                  type="checkbox"
                  checked={showTranslation}
                  onChange={(e) => setShowTranslation(e.target.checked)}
                  className="w-4 h-4 accent-sky-600"
                />
              </label>
            </div>
            </div>
          </div>
        </aside>

        {/* Always-Pinned Mobile Bottom Player & Settings Dock for Picture Book Mode */}
        {!mobilePictureSettingsOpen && (
          <div
            role="region"
            aria-label={isVi ? 'Thanh điều khiển truyện kể' : 'Story player bar'}
            className={`lg:hidden fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-30 border-t shadow-[0_-6px_24px_rgba(15,23,42,0.08)] backdrop-blur-md ${
              bedtimeMode
                ? 'border-stone-700/90 bg-[#26221F]/96 text-[#F5EFE6]'
                : 'border-hairline surface-base text-strong'
            }`}
          >
            {/* Top Page Progress Hairline */}
            <div
              className={`h-0.5 w-full ${
                bedtimeMode ? 'bg-stone-800' : 'track-inactive'
              }`}
            >
              <div
                className={`h-full transition-all duration-300 ${
                  bedtimeMode ? 'bg-amber-400' : 'bg-sky-500'
                }`}
                style={{
                  width: `${Math.round(
                    ((segmentIndex + 1) / Math.max(1, story.segments.length)) *
                      100
                  )}%`,
                }}
              />
            </div>

            <div className="max-w-3xl mx-auto px-2.5 sm:px-4 py-2 flex items-center gap-2">
              <button
                type="button"
                disabled={!segmentText.trim()}
                onClick={handlePlayToggle}
                aria-label={
                  isPlaying
                    ? messages.story.stopAudio
                    : messages.story.playSegment
                }
                className={`inline-flex items-center justify-center w-11 h-11 rounded-xl text-white disabled:opacity-40 shrink-0 cursor-pointer transition-colors shadow-soft ${
                  bedtimeMode ? 'bg-amber-600 hover:bg-amber-700' : 'btn-accent'
                }`}
              >
                {isLoadingAudio ? (
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                ) : isPlaying ? (
                  <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-5 h-5" aria-hidden="true" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold truncate">
                  {story.titles[narrationLocale] ?? story.titles.en}
                </p>
                <p
                  className={`text-[11px] tabular-nums truncate ${
                    bedtimeMode
                      ? 'text-stone-400'
                      : 'text-subtle'
                  }`}
                >
                  {messages.story.pageOf} {segmentIndex + 1}/{story.segments.length} ·{' '}
                  {effectiveSpeed.toFixed(2)}x
                  {sleepRemainingSec > 0 ? ` · ${formatTimer(sleepRemainingSec)}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={segmentIndex === 0}
                  onClick={() => goToSegment(segmentIndex - 1)}
                  aria-label={messages.story.previousPage}
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border disabled:opacity-35 cursor-pointer disabled:cursor-default transition-colors ${
                    bedtimeMode
                      ? 'border-stone-700 bg-stone-800/80 text-stone-200'
                      : 'border-hairline surface-muted text-muted'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  disabled={isLastPage}
                  onClick={() => goToSegment(segmentIndex + 1)}
                  aria-label={messages.story.nextPage}
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-xl disabled:opacity-35 cursor-pointer disabled:cursor-default transition-colors ${
                    bedtimeMode
                      ? 'bg-stone-100 text-stone-900'
                      : 'bg-invert '
                  }`}
                >
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setMobilePictureSettingsOpen(true)}
                  aria-label={isVi ? 'Cài đặt giọng đọc và truyện' : 'Voice and story settings'}
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border cursor-pointer transition-colors ${
                    bedtimeMode
                      ? 'border-amber-400/40 bg-stone-800 text-amber-200'
                      : 'border-accent bg-accent-soft text-accent'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Bottom Sheet for Picture Book Voice & Reading Controls */}
        <AnimatePresence>
          {mobilePictureSettingsOpen && (
            <div
              className="lg:hidden fixed inset-0 z-50 flex items-end justify-center"
              role="dialog"
              aria-modal="true"
              aria-label={isVi ? 'Cài đặt giọng đọc truyện' : 'Story narration settings'}
            >
              <motion.button
                type="button"
                aria-label={isVi ? 'Đóng cài đặt' : 'Close settings'}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setMobilePictureSettingsOpen(false)}
                className="fixed inset-0 scrim backdrop-blur-[2px]"
              />
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className={`relative w-full max-w-lg max-h-[84dvh] rounded-t-3xl border-t border-x shadow-overlay flex flex-col overflow-hidden ${
                  bedtimeMode
                    ? 'border-stone-700 bg-[#26221F] text-[#F5EFE6]'
                    : 'border-hairline glass text-strong'
                }`}
              >
                <div className="pt-2.5 pb-1 flex justify-center shrink-0">
                  <div
                    className={`w-10 h-1 rounded-full ${
                      bedtimeMode ? 'bg-stone-600' : 'track-inactive'
                    }`}
                  />
                </div>
                <div
                  className={`px-5 py-3 border-b flex items-center justify-between gap-3 shrink-0 ${
                    bedtimeMode
                      ? 'border-stone-700'
                      : 'border-hairline'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <SlidersHorizontal
                      className={`w-4 h-4 shrink-0 ${bedtimeMode ? 'text-amber-300' : 'text-accent'}`}
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold truncate">
                      {isVi ? 'Giọng đọc & Cài đặt truyện' : 'Voice & Story Settings'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobilePictureSettingsOpen(false)}
                    aria-label={isVi ? 'Đóng' : 'Close'}
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border cursor-pointer shrink-0 ${
                      bedtimeMode
                        ? 'border-stone-700 bg-stone-800 text-stone-200'
                        : 'border-hairline surface-muted text-muted'
                    }`}
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="px-5 py-4 space-y-4 overflow-y-auto pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-xs line-clamp-2 ${
                        bedtimeMode
                          ? 'text-stone-300'
                          : 'text-subtle'
                      }`}
                    >
                      {story.summaries[explanationLocale] ??
                        story.summaries.vi ??
                        Object.values(story.summaries)[0]}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        clearAutoTimer();
                        clearHighlightTimer();
                        stopSpeaking();
                        setIsPlaying(false);
                        setMobilePictureSettingsOpen(false);
                        setReaderStyle('audiobook');
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl border text-xs font-bold shrink-0 cursor-pointer transition-colors whitespace-nowrap ${
                        bedtimeMode
                          ? 'border-amber-400/50 bg-stone-800 text-amber-200'
                          : 'border-accent bg-accent-soft'
                      }`}
                    >
                      <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isVi ? 'Chế độ Sách nói' : 'Audiobook'}</span>
                    </button>
                  </div>

                  <label className="block space-y-1.5">
                    <span
                      className={`text-xs font-semibold ${
                        bedtimeMode
                          ? 'text-stone-300'
                          : 'text-muted'
                      }`}
                    >
                      {messages.story.narrationLanguage}
                    </span>
                    <Select
                      value={effectiveNarrationLocale}
                      onChange={(value) => {
                        const nextLocale = value;
                        clearAutoTimer();
                        clearHighlightTimer();
                        stopSpeaking();
                        setIsLoadingAudio(false);
                        setIsPlaying(false);
                        setNarrationLocale(nextLocale);
                        void persistPosition(segmentIndex, nextLocale);
                      }}
                    >
                      {story.availableLocales.map((loc) => (
                        <option key={loc} value={loc}>
                          {getLocaleLabel(loc)}
                        </option>
                      ))}
                    </Select>
                  </label>

                  <VoiceAccentControls
                    locale={effectiveNarrationLocale}
                    interfaceLocale={learner.preferences.interfaceLocale}
                    voices={voices}
                    selectedVoiceId={selectedVoiceId}
                    selectedAccent={selectedAccent}
                    onVoiceChange={handleVoiceChange}
                    onAccentChange={handleAccentChange}
                    rate={effectiveSpeed}
                    bedtimeMode={bedtimeMode}
                    voiceLabel={messages.story.voiceSelect}
                    emptyNotice={messages.story.noVoiceAvailable}
                  />

                  <div className="space-y-1.5">
                    <div
                      className={`flex items-center justify-between text-xs font-semibold tabular-nums ${
                        bedtimeMode
                          ? 'text-stone-300'
                          : 'text-muted'
                      }`}
                    >
                      <span>{messages.story.speedLabel}</span>
                      <span>{effectiveSpeed.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={1.15}
                      step={0.05}
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      className="w-full accent-sky-600 h-2"
                    />
                  </div>

                  {bedtimeMode && (
                    <div className="rounded-xl border border-stone-700 bg-stone-900/70 p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {isVi
                              ? 'Hẹn giờ tự động tắt kể chuyện'
                              : 'Bedtime sleep timer'}
                          </span>
                        </span>
                        {sleepRemainingSec > 0 && (
                          <span className="text-xs font-extrabold text-amber-300 tabular-nums">
                            {formatTimer(sleepRemainingSec)}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {([0, 5, 10, 15] as const).map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => {
                              setSleepTimerMinutes(mins);
                              if (mins > 0) {
                                setAutoAdvance(true);
                                setSleepFinishedNotice(false);
                              }
                            }}
                            className={`min-h-[36px] py-1.5 px-1 rounded-xl text-xs font-semibold tabular-nums cursor-pointer ${
                              sleepTimerMinutes === mins
                                ? 'bg-amber-600 text-white'
                                : 'bg-stone-800 text-stone-300'
                            }`}
                          >
                            {mins === 0
                              ? isVi
                                ? 'Tắt'
                                : 'Off'
                              : `${mins}${isVi ? 'p' : 'm'}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div
                    className={`space-y-1 pt-2 border-t ${
                      bedtimeMode
                        ? 'border-stone-700'
                        : 'border-hairline'
                    }`}
                  >
                    <label className="flex items-center justify-between min-h-[38px] text-sm cursor-pointer">
                      <span>
                        {isVi
                          ? 'Tự động lật trang khi đọc xong'
                          : 'Auto-advance pages while reading'}
                      </span>
                      <input
                        type="checkbox"
                        checked={autoAdvance}
                        onChange={(e) => {
                          setAutoAdvance(e.target.checked);
                          if (!e.target.checked) clearAutoTimer();
                        }}
                        className="w-4 h-4 accent-sky-600"
                      />
                    </label>
                    <label className="flex items-center justify-between min-h-[38px] text-sm cursor-pointer">
                      <span>{messages.story.captionsToggle}</span>
                      <input
                        type="checkbox"
                        checked={showCaptions}
                        onChange={(e) => setShowCaptions(e.target.checked)}
                        className="w-4 h-4 accent-sky-600"
                      />
                    </label>
                    <label className="flex items-center justify-between min-h-[38px] text-sm cursor-pointer">
                      <span>{messages.story.translationToggle}</span>
                      <input
                        type="checkbox"
                        checked={showTranslation}
                        onChange={(e) => setShowTranslation(e.target.checked)}
                        className="w-4 h-4 accent-sky-600"
                      />
                    </label>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
      ) : null}
      </div>
        </>
      )}
    </div>
  );
}
