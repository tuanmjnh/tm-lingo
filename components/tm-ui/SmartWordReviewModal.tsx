'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BarChart3,
  BookMarked,
  BookPlus,
  Brain,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Gamepad2,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { z } from 'zod';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import {
  computeNextSrsSchedule,
  DEFAULT_SM2_EASE_FACTOR,
  deleteNotebookWord,
  formatNextReviewLabel,
  getAllNotebookWords,
  getDueWordsForReview,
  getMasteredWordsList,
  getSrsForecast7Days,
  getTrickyWordsForReview,
  isWordDueForReview,
  markTrickyWordMastered,
  restoreTrickyWordForReview,
  reviewTrickyWord,
  upsertNotebookWord,
  type SrsForecastDay,
  type SrsReviewRating,
  type TrickyWordItem,
} from '@/lib/learnerRewards';
import {
  getDefaultAccentForLocale,
  loadVoiceSelection,
} from '@/lib/voicePreferences';
import { PronunciationPracticeBar } from '@/components/tm-ui/PronunciationPracticeBar';
import { AssetImage } from '@/components/tm-ui/AssetImage';
import { Button } from '@/components/tm-ui/Button';
import { Select } from '@/components/tm-ui/Select';

export interface NotebookImportPackageOption {
  id: string;
  title: string;
  conceptCount: number;
}

interface SmartWordReviewModalProps {
  open: boolean;
  learnerId: string;
  learnerName: string;
  defaultLearningLocale: string;
  audioSpeed: number;
  isVi: boolean;
  reducedMotion?: boolean;
  availablePackages?: NotebookImportPackageOption[];
  onImportPackageWords?: (
    packageId: string
  ) => Promise<{ added: number; skipped: number }>;
  onClose: () => void;
  onReviewChanged?: () => void;
  onPlayTrickyWordsGame?: () => void;
}

type ReviewTab = 'review' | 'notebook' | 'mastered';
type NotebookFilter = 'all' | 'due' | 'learning' | 'mastered';

const wordFormSchema = z.object({
  term: z.string().trim().min(1).max(80),
  meaningVi: z.string().trim().max(180).optional(),
  meaningEn: z.string().trim().max(180).optional(),
  phonetic: z.string().trim().max(60).optional(),
  example: z.string().trim().max(180).optional(),
  note: z.string().trim().max(220).optional(),
});

function formatIntervalHint(days: number, mastered: boolean, isVi: boolean): string {
  if (mastered) return isVi ? 'Thuộc' : 'Mastered';
  if (days <= 0) return isVi ? 'Ôn ngay' : 'Now';
  if (days === 1) return isVi ? '1 ngày' : '1 day';
  return isVi ? `${days} ngày` : `${days} days`;
}

export function SmartWordReviewModal({
  open,
  learnerId,
  learnerName,
  defaultLearningLocale,
  audioSpeed,
  isVi,
  reducedMotion = false,
  availablePackages = [],
  onImportPackageWords,
  onClose,
  onReviewChanged,
  onPlayTrickyWordsGame,
}: SmartWordReviewModalProps) {
  const [tab, setTab] = useState<ReviewTab>('review');
  const [practiceAhead, setPracticeAhead] = useState(false);
  const [dueQueue, setDueQueue] = useState<TrickyWordItem[]>([]);
  const [unmasteredQueue, setUnmasteredQueue] = useState<TrickyWordItem[]>([]);
  const [allWords, setAllWords] = useState<TrickyWordItem[]>([]);
  const [mastered, setMastered] = useState<TrickyWordItem[]>([]);
  const [forecast, setForecast] = useState<{
    days: SrsForecastDay[];
    dueTodayCount: number;
    avgEaseFactor: number;
    retentionRate: number;
    totalReviews: number;
  }>({
    days: [],
    dueTodayCount: 0,
    avgEaseFactor: DEFAULT_SM2_EASE_FACTOR,
    retentionRate: 100,
    totalReviews: 0,
  });

  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [sessionReviewedCount, setSessionReviewedCount] = useState(0);
  const [sessionMasteredCount, setSessionMasteredCount] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notebookFilter, setNotebookFilter] = useState<NotebookFilter>('all');
  const [mounted, setMounted] = useState(false);

  // Personal notebook add/edit state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [formTerm, setFormTerm] = useState('');
  const [formMeaningVi, setFormMeaningVi] = useState('');
  const [formMeaningEn, setFormMeaningEn] = useState('');
  const [formPhonetic, setFormPhonetic] = useState('');
  const [formExample, setFormExample] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [notebookNotice, setNotebookNotice] = useState<string | null>(null);
  const [pendingDeleteKey, setPendingDeleteKey] = useState<string | null>(null);

  // Lesson vocabulary import state
  const [selectedImportPkgId, setSelectedImportPkgId] = useState('');
  const [importingPkg, setImportingPkg] = useState(false);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setMounted(true);
  }, []);

  const refreshDecks = useCallback((targetLearnerId: string) => {
    setDueQueue(getDueWordsForReview(targetLearnerId));
    setUnmasteredQueue(getTrickyWordsForReview(targetLearnerId));
    setAllWords(getAllNotebookWords(targetLearnerId));
    setMastered(getMasteredWordsList(targetLearnerId));
    setForecast(getSrsForecast7Days(targetLearnerId));
  }, []);

  useEffect(() => {
    if (!open || !learnerId) return;
    refreshDecks(learnerId);
    setCardIndex(0);
    setRevealed(false);
    setPracticeAhead(false);
    setSessionReviewedCount(0);
    setSessionMasteredCount(0);
    setSearchQuery('');
    setNotebookFilter('all');
    setEditorOpen(false);
    setEditingKey(null);
    setFormError(null);
    setNotebookNotice(null);
    setPendingDeleteKey(null);
    setTab('review');
  }, [open, learnerId, refreshDecks]);

  useEffect(() => {
    if (!selectedImportPkgId && availablePackages.length > 0) {
      setSelectedImportPkgId(availablePackages[0].id);
    }
  }, [availablePackages, selectedImportPkgId]);

  const activeQueue = useMemo(() => {
    if (dueQueue.length > 0) return dueQueue;
    if (practiceAhead) return unmasteredQueue;
    return [];
  }, [dueQueue, practiceAhead, unmasteredQueue]);

  const activeWord = activeQueue[cardIndex] ?? activeQueue[0] ?? null;
  const activeWordLocale = activeWord?.locale || defaultLearningLocale || 'en';
  const savedVoicePref = learnerId
    ? loadVoiceSelection(learnerId, activeWordLocale)
    : null;
  const activeAccent =
    savedVoicePref?.accent || getDefaultAccentForLocale(activeWordLocale);

  const filteredNotebook = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allWords.filter((item) => {
      if (notebookFilter === 'due' && !isWordDueForReview(item)) return false;
      if (notebookFilter === 'learning' && Boolean(item.masteredAt)) return false;
      if (notebookFilter === 'mastered' && !item.masteredAt) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        (item.meaningVi ?? '').toLowerCase().includes(q) ||
        (item.meaningEn ?? '').toLowerCase().includes(q) ||
        (item.example ?? '').toLowerCase().includes(q) ||
        (item.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [allWords, notebookFilter, searchQuery]);

  const handlePlayWord = useCallback(
    (word: TrickyWordItem, rateOverride?: number) => {
      const loc = word.locale || defaultLearningLocale || 'en';
      const pref = loadVoiceSelection(learnerId, loc);
      speakText({
        text: word.term,
        locale: loc,
        accent: pref?.accent || getDefaultAccentForLocale(loc),
        rate: rateOverride ?? audioSpeed,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    },
    [audioSpeed, defaultLearningLocale, learnerId]
  );

  const handleRateWord = useCallback(
    (word: TrickyWordItem, rating: SrsReviewRating) => {
      stopSpeaking();
      const res = reviewTrickyWord(learnerId, word.key, rating);
      const nextDue = getDueWordsForReview(learnerId);
      const nextUnmastered = getTrickyWordsForReview(learnerId);
      setDueQueue(nextDue);
      setUnmasteredQueue(nextUnmastered);
      setAllWords(getAllNotebookWords(learnerId));
      setMastered(getMasteredWordsList(learnerId));
      setForecast(getSrsForecast7Days(learnerId));
      setSessionReviewedCount((c) => c + 1);
      if (res.mastered) {
        setSessionMasteredCount((c) => c + 1);
      }
      setRevealed(false);
      onReviewChanged?.();

      const nextActive =
        nextDue.length > 0 ? nextDue : practiceAhead ? nextUnmastered : [];

      if (rating === 'again') {
        playGentleTryAgain();
        if (nextActive.length > 1) {
          setCardIndex((prev) => (prev + 1) % nextActive.length);
        } else {
          setCardIndex(0);
        }
        return;
      }

      if (nextActive.length === 0) {
        playCelebrationFanfare();
        setCardIndex(0);
      } else {
        playSuccessChime();
        setCardIndex((prev) => (prev >= nextActive.length ? 0 : prev));
      }
    },
    [learnerId, onReviewChanged, practiceAhead]
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeaking();
        onCloseRef.current();
        return;
      }
      if (tab !== 'review' || !activeWord || editorOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setRevealed((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handlePlayWord(activeWord);
      } else if (e.key === '1') {
        e.preventDefault();
        handleRateWord(activeWord, 'again');
      } else if (e.key === '2') {
        e.preventDefault();
        handleRateWord(activeWord, 'hard');
      } else if (e.key === '3') {
        e.preventDefault();
        handleRateWord(activeWord, 'good');
      } else if (e.key === '4') {
        e.preventDefault();
        handleRateWord(activeWord, 'easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopSpeaking();
    };
  }, [open, tab, activeWord, editorOpen, handlePlayWord, handleRateWord]);

  const handleRestoreWord = (word: TrickyWordItem) => {
    restoreTrickyWordForReview(learnerId, word.key);
    refreshDecks(learnerId);
    onReviewChanged?.();
  };

  const handleQuickMaster = (word: TrickyWordItem) => {
    markTrickyWordMastered(learnerId, word.key);
    refreshDecks(learnerId);
    playSuccessChime();
    onReviewChanged?.();
  };

  const openAddWordForm = () => {
    setEditingKey(null);
    setFormTerm('');
    setFormMeaningVi('');
    setFormMeaningEn('');
    setFormPhonetic('');
    setFormExample('');
    setFormNote('');
    setFormError(null);
    setNotebookNotice(null);
    setEditorOpen(true);
  };

  const openEditWordForm = (word: TrickyWordItem) => {
    setEditingKey(word.key);
    setFormTerm(word.term);
    setFormMeaningVi(word.meaningVi ?? '');
    setFormMeaningEn(word.meaningEn ?? '');
    setFormPhonetic(word.phonetic ?? '');
    setFormExample(word.example ?? '');
    setFormNote(word.note ?? '');
    setFormError(null);
    setNotebookNotice(null);
    setEditorOpen(true);
  };

  const handleSaveWordForm = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = wordFormSchema.safeParse({
      term: formTerm,
      meaningVi: formMeaningVi || undefined,
      meaningEn: formMeaningEn || undefined,
      phonetic: formPhonetic || undefined,
      example: formExample || undefined,
      note: formNote || undefined,
    });
    if (!parsed.success) {
      setFormError(
        isVi
          ? 'Vui lòng nhập từ vựng hợp lệ (1–80 ký tự).'
          : 'Please enter a valid vocabulary term (1–80 characters).'
      );
      return;
    }

    const res = upsertNotebookWord(learnerId, {
      key: editingKey ?? undefined,
      term: parsed.data.term,
      locale: defaultLearningLocale || 'en',
      meaningVi: parsed.data.meaningVi,
      meaningEn: parsed.data.meaningEn,
      phonetic: parsed.data.phonetic,
      example: parsed.data.example,
      note: parsed.data.note,
      sourceTag: editingKey ? undefined : 'manual',
    });
    refreshDecks(learnerId);
    onReviewChanged?.();
    setEditorOpen(false);
    setEditingKey(null);
    setFormError(null);
    setNotebookNotice(
      res.created
        ? isVi
          ? `Đã thêm "${parsed.data.term}" vào sổ từ và đưa vào lịch ôn SM-2 hôm nay.`
          : `Added "${parsed.data.term}" to your notebook and queued it for SM-2 review today.`
        : isVi
          ? `Đã cập nhật thẻ từ "${parsed.data.term}".`
          : `Updated vocabulary card "${parsed.data.term}".`
    );
  };

  const handleDeleteWord = (word: TrickyWordItem) => {
    if (pendingDeleteKey !== word.key) {
      setPendingDeleteKey(word.key);
      return;
    }
    deleteNotebookWord(learnerId, word.key);
    setPendingDeleteKey(null);
    refreshDecks(learnerId);
    onReviewChanged?.();
    setNotebookNotice(
      isVi
        ? `Đã xóa "${word.term}" khỏi sổ tay từ vựng.`
        : `Removed "${word.term}" from your vocabulary notebook.`
    );
  };

  const handleImportPackage = async () => {
    if (!onImportPackageWords || !selectedImportPkgId || importingPkg) return;
    setImportingPkg(true);
    setNotebookNotice(null);
    setFormError(null);
    try {
      const res = await onImportPackageWords(selectedImportPkgId);
      refreshDecks(learnerId);
      onReviewChanged?.();
      setNotebookNotice(
        res.added > 0
          ? isVi
            ? `Đã nạp ${res.added} từ mới vào lịch ôn SM-2${res.skipped > 0 ? ` (${res.skipped} từ đã có sẵn)` : ''}.`
            : `Imported ${res.added} new word(s) into SM-2${res.skipped > 0 ? ` (${res.skipped} already in notebook)` : ''}.`
          : isVi
            ? 'Tất cả từ vựng của gói bài học này đã có trong sổ từ của bạn.'
            : 'All words from this package are already in your notebook.'
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : isVi
            ? 'Không thể nạp từ vựng từ bài học.'
            : 'Could not import lesson vocabulary.'
      );
    } finally {
      setImportingPkg(false);
    }
  };

  const handleJumpToGames = () => {
    stopSpeaking();
    onClose();
    onPlayTrickyWordsGame?.();
  };

  const hardPreview = activeWord
    ? computeNextSrsSchedule(activeWord, 'hard')
    : computeNextSrsSchedule(0, 'hard');
  const goodPreview = activeWord
    ? computeNextSrsSchedule(activeWord, 'good')
    : computeNextSrsSchedule(0, 'good');
  const easyPreview = activeWord
    ? computeNextSrsSchedule(activeWord, 'easy')
    : computeNextSrsSchedule(0, 'easy');

  const activeMeaningPrimary = activeWord
    ? isVi
      ? activeWord.meaningVi || activeWord.meaningEn
      : activeWord.meaningEn || activeWord.meaningVi
    : undefined;
  const activeMeaningSecondary = activeWord
    ? isVi
      ? activeWord.meaningVi &&
        activeWord.meaningEn &&
        activeWord.meaningEn !== activeWord.meaningVi
        ? activeWord.meaningEn
        : undefined
      : activeWord.meaningEn &&
          activeWord.meaningVi &&
          activeWord.meaningVi !== activeWord.meaningEn
        ? activeWord.meaningVi
        : undefined
    : undefined;

  const maxForecastCount = Math.max(
    1,
    ...forecast.days.map((d) => d.dueCount)
  );

  const renderForecastStrip = () => {
    if (allWords.length === 0) return null;
    return (
      <div className="rounded-2xl border border-hairline glass p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-strong">
            <BarChart3 className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>{isVi ? 'Lịch nhắc ôn SM-2 (7 ngày tới)' : '7-Day SM-2 Forecast'}</span>
          </span>
          <div className="flex items-center gap-2.5 text-[11px] text-muted tabular-nums">
            <span>
              {isVi ? 'Ghi nhớ' : 'Retention'}:{' '}
              <strong className="text-strong">{forecast.retentionRate}%</strong>
            </span>
            <span className="text-subtle">·</span>
            <span>
              EF: <strong className="text-strong">{forecast.avgEaseFactor.toFixed(2)}</strong>
            </span>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1.5 items-end">
          {forecast.days.map((day) => {
            const pct = day.dueCount > 0 ? Math.max(18, Math.round((day.dueCount / maxForecastCount) * 100)) : 8;
            return (
              <div
                key={day.dateKey}
                className="flex flex-col items-center gap-1 text-center"
              >
                <span className="text-[10px] font-semibold text-muted tabular-nums">
                  {day.dueCount}
                </span>
                <div className="w-full h-10 rounded-md surface-muted flex items-end p-0.5 overflow-hidden">
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-sm transition-all ${
                      day.dueCount === 0
                        ? 'track-inactive opacity-40'
                        : day.isToday
                          ? 'bg-accent-solid'
                          : 'bg-accent-soft border border-accent'
                    }`}
                  />
                </div>
                <span
                  className={`text-[10px] truncate max-w-full ${
                    day.isToday ? 'font-semibold text-accent' : 'text-subtle'
                  }`}
                >
                  {isVi ? day.labelVi : day.labelEn}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (!mounted) return null;

  const modalNode = (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="smart-word-review-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.08 : 0.18 }}
          onClick={() => {
            stopSpeaking();
            onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 scrim backdrop-blur-xs overflow-y-auto"
        >
          <motion.div
            initial={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.95, y: 12 }
            }
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 8 }
            }
            transition={{ duration: reducedMotion ? 0.08 : 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative my-auto w-full max-w-xl rounded-3xl border border-hairline glass-strong shadow-overlay overflow-hidden flex flex-col max-h-[90dvh]"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-hairline flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <Brain className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="smart-word-review-title"
                    className="text-sm sm:text-base font-semibold text-strong truncate"
                  >
                    {isVi
                      ? 'Sổ tay từ vựng & Ôn tập SM-2'
                      : 'Vocabulary Notebook & SM-2 Review'}
                  </h2>
                  <p className="text-xs text-subtle truncate">
                    {isVi
                      ? `Lịch ôn ngắt quãng thông minh cho ${learnerName}`
                      : `Adaptive SM-2 spaced repetition for ${learnerName}`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  onClose();
                }}
                aria-label={isVi ? 'Đóng sổ tay từ vựng' : 'Close word review'}
                className="p-2 rounded-xl text-subtle hover:text-strong hover:bg-surface transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Mode Tabs */}
            <div className="px-5 pt-3.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong">
                <button
                  type="button"
                  onClick={() => setTab('review')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    tab === 'review'
                      ? 'glass text-strong shadow-soft'
                      : 'text-muted hover:text-strong'
                  }`}
                >
                  <CalendarClock className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>{isVi ? 'Ôn hôm nay' : 'Due Today'}</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-accent-soft text-accent text-[10px] font-bold">
                    {dueQueue.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('notebook')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    tab === 'notebook'
                      ? 'glass text-strong shadow-soft'
                      : 'text-muted hover:text-strong'
                  }`}
                >
                  <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isVi ? 'Sổ từ' : 'Notebook'}</span>
                  <span className="text-[11px] text-subtle">({allWords.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('mastered')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    tab === 'mastered'
                      ? 'glass text-success shadow-soft'
                      : 'text-muted hover:text-strong'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                  <span>{isVi ? 'Đã thuộc' : 'Mastered'}</span>
                  <span className="text-[11px] text-subtle">({mastered.length})</span>
                </button>
              </div>

              {tab === 'review' && activeQueue.length > 0 && (
                <span className="text-xs font-semibold text-subtle tabular-nums">
                  {Math.min(cardIndex + 1, activeQueue.length)} / {activeQueue.length}
                </span>
              )}
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto min-h-0 flex-1">
              {tab === 'review' ? (
                activeWord ? (
                  <div className="space-y-4">
                    {/* Flashcard Stage */}
                    <div className="rounded-2xl border border-hairline glass p-5 text-center space-y-3.5">
                      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-accent tabular-nums">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent-soft">
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          {isVi
                            ? `SM-2 Bậc ${activeWord.srsStage ?? 0}/5`
                            : `SM-2 Stage ${activeWord.srsStage ?? 0}/5`}
                        </span>
                        <span className="text-subtle">·</span>
                        <span className="text-muted">
                          EF {(activeWord.easeFactor ?? DEFAULT_SM2_EASE_FACTOR).toFixed(2)}
                        </span>
                        <span className="text-subtle">·</span>
                        <span className="text-muted">
                          {isVi
                            ? `Chuỗi ${activeWord.repetitions ?? 0}`
                            : `Streak ${activeWord.repetitions ?? 0}`}
                        </span>
                        <span className="text-subtle">·</span>
                        <span className="text-muted">{activeWordLocale.toUpperCase()}</span>
                      </div>

                      {activeWord.assetRef && (
                        <div className="mx-auto w-24 h-24 rounded-2xl overflow-hidden border border-hairline surface-muted">
                          <AssetImage
                            assetRef={activeWord.assetRef}
                            altOverride={activeWord.term}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="space-y-1">
                        <p className="text-2xl sm:text-3xl font-bold text-strong leading-snug [text-wrap:balance]">
                          {activeWord.term}
                        </p>
                        {activeWord.phonetic && (
                          <p className="text-xs font-mono text-subtle">
                            /{activeWord.phonetic}/
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                        <Button
                          variant="primary"
                          size="lg"
                          icon={
                            <Volume2
                              className={`w-4 h-4 ${isSpeaking ? 'animate-pulse' : ''}`}
                              aria-hidden="true"
                            />
                          }
                          onClick={() => handlePlayWord(activeWord)}
                        >
                          {isVi ? 'Nghe phát âm' : 'Listen'}
                        </Button>

                        <Button
                          variant="secondary"
                          size="lg"
                          icon={<Clock className="w-3.5 h-3.5 text-accent" aria-hidden="true" />}
                          onClick={() => handlePlayWord(activeWord, 0.7)}
                        >
                          {isVi ? 'Nghe chậm 0.7×' : 'Slow 0.7×'}
                        </Button>

                        {(activeMeaningPrimary || activeWord.example || activeWord.note) && (
                          <Button
                            variant="secondary"
                            size="lg"
                            icon={
                              revealed ? (
                                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              )
                            }
                            onClick={() => setRevealed((v) => !v)}
                          >
                            {revealed
                              ? isVi
                                ? 'Ẩn nghĩa'
                                : 'Hide meaning'
                              : isVi
                                ? 'Xem nghĩa & ví dụ'
                                : 'Reveal meaning'}
                          </Button>
                        )}
                      </div>

                      {revealed &&
                        (activeMeaningPrimary || activeWord.example || activeWord.note) && (
                          <div className="mt-2 pt-3 border-t border-hairline text-left space-y-1.5 rounded-xl surface-muted p-3.5">
                            {activeMeaningPrimary && (
                              <p className="text-sm font-semibold text-strong">
                                {activeMeaningPrimary}
                              </p>
                            )}
                            {activeMeaningSecondary && (
                              <p className="text-xs text-muted">{activeMeaningSecondary}</p>
                            )}
                            {activeWord.example && (
                              <p className="text-xs italic text-subtle pt-1 border-t border-hairline">
                                “{activeWord.example}”
                              </p>
                            )}
                            {activeWord.note && (
                              <p className="text-xs text-accent pt-1 border-t border-hairline inline-flex items-start gap-1.5">
                                <StickyNote className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                                <span>{activeWord.note}</span>
                              </p>
                            )}
                          </div>
                        )}
                    </div>

                    {/* Pronunciation Check */}
                    <PronunciationPracticeBar
                      key={`review-pronounce-${activeWord.key}`}
                      targetText={activeWord.term}
                      spokenLocale={activeWordLocale}
                      accent={activeAccent}
                      isVi={isVi}
                      onPlayModel={() => handlePlayWord(activeWord)}
                    />

                    {/* 4-Grade SM-2 Rating Controls */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium text-subtle text-center">
                        {isVi
                          ? 'Đánh giá mức độ ghi nhớ (SM-2 tự điều chỉnh chu kỳ ôn):'
                          : 'Rate your recall (SM-2 adjusts ease & next interval):'}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <button
                          type="button"
                          onClick={() => handleRateWord(activeWord, 'again')}
                          className="rounded-xl border border-danger bg-danger-soft px-2.5 py-2.5 text-center transition-colors hover:brightness-95 cursor-pointer space-y-0.5"
                        >
                          <span className="flex items-center justify-center gap-1 text-xs font-semibold text-danger">
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isVi ? 'Chưa nhớ' : 'Again'}</span>
                          </span>
                          <span className="block text-[10px] text-muted tabular-nums">
                            {isVi ? 'Ôn ngay · [1]' : 'Now · [1]'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRateWord(activeWord, 'hard')}
                          className="rounded-xl border border-warning bg-warning-soft px-2.5 py-2.5 text-center transition-colors hover:brightness-95 cursor-pointer space-y-0.5"
                        >
                          <span className="flex items-center justify-center gap-1 text-xs font-semibold text-warning">
                            <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isVi ? 'Hơi khó' : 'Hard'}</span>
                          </span>
                          <span className="block text-[10px] text-muted tabular-nums">
                            +{formatIntervalHint(hardPreview.intervalDays, hardPreview.mastered, isVi)} · [2]
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRateWord(activeWord, 'good')}
                          className="rounded-xl border border-accent bg-accent-soft px-2.5 py-2.5 text-center transition-colors hover:brightness-95 cursor-pointer space-y-0.5"
                        >
                          <span className="flex items-center justify-center gap-1 text-xs font-semibold text-accent">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isVi ? 'Nhớ tốt' : 'Good'}</span>
                          </span>
                          <span className="block text-[10px] text-muted tabular-nums">
                            {goodPreview.mastered
                              ? isVi
                                ? 'Thuộc · [3]'
                                : 'Master · [3]'
                              : `+${formatIntervalHint(goodPreview.intervalDays, false, isVi)} · [3]`}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRateWord(activeWord, 'easy')}
                          className="rounded-xl border border-success bg-success-soft px-2.5 py-2.5 text-center transition-colors hover:brightness-95 cursor-pointer space-y-0.5"
                        >
                          <span className="flex items-center justify-center gap-1 text-xs font-semibold text-success">
                            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isVi ? 'Rất dễ' : 'Easy'}</span>
                          </span>
                          <span className="block text-[10px] text-muted tabular-nums">
                            {easyPreview.mastered
                              ? isVi
                                ? 'Thuộc · [4]'
                                : 'Master · [4]'
                              : `+${formatIntervalHint(easyPreview.intervalDays, false, isVi)} · [4]`}
                          </span>
                        </button>
                      </div>
                      <p className="hidden sm:block text-[10px] text-subtle text-center">
                        {isVi
                          ? 'Phím tắt: Space xem nghĩa · R nghe lại · 1–4 chấm mức nhớ'
                          : 'Shortcuts: Space reveal · R replay audio · 1–4 rate recall'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="py-5 text-center space-y-4">
                      <div className="mx-auto w-14 h-14 rounded-2xl bg-success-soft text-success flex items-center justify-center">
                        <Trophy className="w-7 h-7" aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-lg font-bold text-strong">
                          {sessionReviewedCount > 0
                            ? isVi
                              ? `Hoàn thành ôn SM-2 hôm nay cho ${learnerName}!`
                              : `${learnerName} finished today's SM-2 review!`
                            : unmasteredQueue.length > 0
                              ? isVi
                                ? 'Không có từ nào đến hạn hôm nay'
                                : 'All caught up for today'
                              : isVi
                                ? 'Sổ tay từ vựng đang trống'
                                : 'Your vocabulary notebook is empty'}
                        </h3>
                        <p className="text-xs sm:text-sm text-muted max-w-sm mx-auto leading-relaxed">
                          {sessionReviewedCount > 0
                            ? isVi
                              ? `Con vừa ôn ${sessionReviewedCount} lượt từ${sessionMasteredCount > 0 ? ` và thuộc thêm ${sessionMasteredCount} từ` : ''}. Thuật toán SM-2 đã tự động hẹn ngày nhắc ôn tiếp theo.`
                              : `Reviewed ${sessionReviewedCount} cards${sessionMasteredCount > 0 ? ` and mastered ${sessionMasteredCount}` : ''}. SM-2 scheduled your next review intervals automatically.`
                            : unmasteredQueue.length > 0
                              ? isVi
                                ? `Hiện có ${unmasteredQueue.length} từ đang theo lịch nhắc SM-2 trong những ngày tới. Bạn có thể ôn trước, thêm từ mới hoặc chơi Mini-Game.`
                                : `${unmasteredQueue.length} words are scheduled by SM-2 for upcoming days. You can practice ahead, add words, or play Mini-Games.`
                              : isVi
                                ? 'Thêm từ mới thủ công, nạp nhanh từ bài học hoặc chạm tra từ trong truyện để bắt đầu lịch ôn ngắt quãng SM-2.'
                                : 'Add personal words, import from a lesson package, or tap words in stories to start SM-2 spaced repetition.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {unmasteredQueue.length > 0 && (
                          <Button
                            variant="secondary"
                            size="lg"
                            icon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
                            onClick={() => {
                              setPracticeAhead(true);
                              setCardIndex(0);
                              setRevealed(false);
                            }}
                          >
                            {isVi
                              ? `Ôn trước ${unmasteredQueue.length} từ`
                              : `Practice ${unmasteredQueue.length} ahead`}
                          </Button>
                        )}
                        <Button
                          variant={allWords.length === 0 ? 'primary' : 'secondary'}
                          size="lg"
                          icon={<Plus className="w-4 h-4" aria-hidden="true" />}
                          onClick={() => {
                            setTab('notebook');
                            openAddWordForm();
                          }}
                        >
                          {isVi ? 'Thêm từ vào sổ' : 'Add Word to Notebook'}
                        </Button>
                        {allWords.length > 0 && onPlayTrickyWordsGame && (
                          <Button
                            variant="primary"
                            size="lg"
                            icon={<Gamepad2 className="w-4 h-4" aria-hidden="true" />}
                            onClick={handleJumpToGames}
                          >
                            {isVi ? 'Chơi Mini-Game sổ từ' : 'Play Notebook Games'}
                          </Button>
                        )}
                      </div>
                    </div>
                    {renderForecastStrip()}
                  </div>
                )
              ) : tab === 'notebook' ? (
                <div className="space-y-3.5">
                  {notebookNotice && (
                    <p className="notice notice-success">{notebookNotice}</p>
                  )}
                  {formError && !editorOpen && (
                    <p className="notice notice-warning">{formError}</p>
                  )}

                  {renderForecastStrip()}

                  {/* Personal Notebook Actions: Add Word + Import from Lesson */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Plus className="w-3.5 h-3.5" aria-hidden="true" />}
                      onClick={() => {
                        if (editorOpen && !editingKey) {
                          setEditorOpen(false);
                        } else {
                          openAddWordForm();
                        }
                      }}
                    >
                      {editorOpen && !editingKey
                        ? isVi
                          ? 'Đóng biểu mẫu'
                          : 'Close form'
                        : isVi
                          ? 'Thêm từ mới'
                          : 'Add Word'}
                    </Button>

                    {availablePackages.length > 0 && onImportPackageWords && (
                      <div className="flex items-center gap-1.5 flex-1 sm:flex-initial justify-end min-w-0">
                        <Select
                          size="sm"
                          value={selectedImportPkgId}
                          onChange={(value) => setSelectedImportPkgId(value)}
                          className="max-w-[190px]"
                          aria-label={isVi ? 'Chọn gói bài học để nạp từ' : 'Pick package to import words'}
                        >
                          {availablePackages.map((pkg) => (
                            <option key={pkg.id} value={pkg.id}>
                              {pkg.title} ({pkg.conceptCount})
                            </option>
                          ))}
                        </Select>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={!selectedImportPkgId || importingPkg}
                          onClick={() => void handleImportPackage()}
                          icon={
                            importingPkg ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <BookPlus className="w-3.5 h-3.5" aria-hidden="true" />
                            )
                          }
                        >
                          {isVi ? 'Nạp từ' : 'Import'}
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Inline Add / Edit Personal Word Form */}
                  {editorOpen && (
                    <form
                      onSubmit={handleSaveWordForm}
                      className="rounded-2xl border border-accent bg-accent-soft p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-strong">
                          {editingKey
                            ? isVi
                              ? 'Chỉnh sửa thẻ từ vựng'
                              : 'Edit Vocabulary Card'
                            : isVi
                              ? 'Thêm từ mới vào sổ tay SM-2'
                              : 'Add Word to SM-2 Notebook'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setEditorOpen(false);
                            setEditingKey(null);
                            setFormError(null);
                          }}
                          className="text-xs text-muted hover:text-strong cursor-pointer"
                        >
                          {isVi ? 'Đóng' : 'Cancel'}
                        </button>
                      </div>
                      {formError && <p className="notice notice-warning">{formError}</p>}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <label className="block space-y-1">
                          <span className="text-[11px] font-medium text-strong">
                            {isVi ? 'Từ vựng *' : 'Term *'}
                          </span>
                          <input
                            type="text"
                            required
                            maxLength={80}
                            value={formTerm}
                            onChange={(e) => setFormTerm(e.target.value)}
                            placeholder={isVi ? 'Ví dụ: Butterfly' : 'e.g. Butterfly'}
                            className="field field-sm"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] font-medium text-strong">
                            {isVi ? 'Phiên âm (tuỳ chọn)' : 'Phonetic (optional)'}
                          </span>
                          <input
                            type="text"
                            maxLength={60}
                            value={formPhonetic}
                            onChange={(e) => setFormPhonetic(e.target.value)}
                            placeholder="ˈbʌt.ə.flaɪ"
                            className="field field-sm"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] font-medium text-strong">
                            {isVi ? 'Nghĩa tiếng Việt' : 'Vietnamese meaning'}
                          </span>
                          <input
                            type="text"
                            maxLength={180}
                            value={formMeaningVi}
                            onChange={(e) => setFormMeaningVi(e.target.value)}
                            placeholder={isVi ? 'Con bướm' : 'Vietnamese gloss'}
                            className="field field-sm"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] font-medium text-strong">
                            {isVi ? 'Nghĩa tiếng Anh' : 'English meaning'}
                          </span>
                          <input
                            type="text"
                            maxLength={180}
                            value={formMeaningEn}
                            onChange={(e) => setFormMeaningEn(e.target.value)}
                            placeholder="A colorful winged insect"
                            className="field field-sm"
                          />
                        </label>
                      </div>
                      <label className="block space-y-1">
                        <span className="text-[11px] font-medium text-strong">
                          {isVi ? 'Câu ví dụ' : 'Example sentence'}
                        </span>
                        <input
                          type="text"
                          maxLength={180}
                          value={formExample}
                          onChange={(e) => setFormExample(e.target.value)}
                          placeholder={
                            isVi
                              ? 'The yellow butterfly lands on a flower.'
                              : 'The yellow butterfly lands on a flower.'
                          }
                          className="field field-sm"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] font-medium text-strong">
                          {isVi ? 'Mẹo ghi nhớ cá nhân' : 'Personal memory note'}
                        </span>
                        <input
                          type="text"
                          maxLength={220}
                          value={formNote}
                          onChange={(e) => setFormNote(e.target.value)}
                          placeholder={
                            isVi
                              ? 'Butter (bơ) + Fly (bay) → Con bướm'
                              : 'Personal mnemonic or reminder'
                          }
                          className="field field-sm"
                        />
                      </label>
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setEditorOpen(false);
                            setEditingKey(null);
                            setFormError(null);
                          }}
                        >
                          {isVi ? 'Hủy' : 'Cancel'}
                        </Button>
                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          disabled={!formTerm.trim()}
                        >
                          {editingKey
                            ? isVi
                              ? 'Lưu chỉnh sửa'
                              : 'Save Changes'
                            : isVi
                              ? 'Lưu vào sổ từ'
                              : 'Save Word'}
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Search & Filter */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search
                        className="w-3.5 h-3.5 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        maxLength={60}
                        placeholder={
                          isVi
                            ? 'Tìm từ vựng, nghĩa, ví dụ hoặc ghi nhớ...'
                            : 'Search word, meaning, example, or note...'
                        }
                        aria-label={isVi ? 'Tìm trong sổ tay từ vựng' : 'Search vocabulary notebook'}
                        className="field field-sm pl-8"
                      />
                    </div>
                    <div className="inline-flex items-center gap-1 p-1 rounded-lg surface-muted-strong shrink-0">
                      {(
                        [
                          { id: 'all', labelVi: 'Tất cả', labelEn: 'All' },
                          { id: 'due', labelVi: 'Đến hạn', labelEn: 'Due' },
                          { id: 'learning', labelVi: 'Đang học', labelEn: 'Learning' },
                          { id: 'mastered', labelVi: 'Thuộc', labelEn: 'Mastered' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setNotebookFilter(opt.id)}
                          className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                            notebookFilter === opt.id
                              ? 'glass text-strong shadow-soft'
                              : 'text-muted hover:text-strong'
                          }`}
                        >
                          {isVi ? opt.labelVi : opt.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredNotebook.length === 0 ? (
                    <div className="py-7 text-center space-y-1.5">
                      <p className="text-sm font-semibold text-muted">
                        {isVi
                          ? 'Không tìm thấy từ vựng phù hợp.'
                          : 'No matching vocabulary entries.'}
                      </p>
                      <p className="text-xs text-subtle">
                        {isVi
                          ? 'Bấm "Thêm từ mới", "Nạp từ" từ gói bài học hoặc chạm tra từ trong truyện.'
                          : 'Click "Add Word", import from a lesson package, or tap words in stories.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                      {filteredNotebook.map((item) => {
                        const due = isWordDueForReview(item);
                        const meaning = isVi
                          ? item.meaningVi || item.meaningEn
                          : item.meaningEn || item.meaningVi;
                        const isConfirmingDelete = pendingDeleteKey === item.key;
                        return (
                          <div
                            key={item.key}
                            className="rounded-xl border border-hairline glass px-3.5 py-2.5 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-1 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handlePlayWord(item)}
                                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-strong hover:text-accent transition-colors cursor-pointer"
                                >
                                  <Volume2 className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                                  <span>{item.term}</span>
                                </button>
                                {item.phonetic && (
                                  <span className="text-[11px] font-mono text-subtle">
                                    /{item.phonetic}/
                                  </span>
                                )}
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ${
                                    item.masteredAt
                                      ? 'bg-success-soft text-success'
                                      : due
                                        ? 'bg-warning-soft text-warning'
                                        : 'bg-accent-soft text-accent'
                                  }`}
                                >
                                  {formatNextReviewLabel(item, isVi)}
                                </span>
                                <span className="px-1.5 py-0.5 rounded surface-muted text-[10px] text-subtle tabular-nums">
                                  EF {(item.easeFactor ?? DEFAULT_SM2_EASE_FACTOR).toFixed(1)}
                                </span>
                              </div>
                              {meaning && (
                                <p className="text-xs text-muted leading-snug">{meaning}</p>
                              )}
                              {item.example && (
                                <p className="text-[11px] italic text-subtle leading-snug">
                                  “{item.example}”
                                </p>
                              )}
                              {item.note && (
                                <p className="text-[11px] text-accent inline-flex items-center gap-1">
                                  <StickyNote className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span className="truncate">{item.note}</span>
                                </p>
                              )}
                            </div>

                            <div className="shrink-0 flex items-center gap-1 pt-0.5">
                              <Button
                                variant="ghost"
                                size="icon"
                                title={isVi ? 'Chỉnh sửa từ' : 'Edit word'}
                                aria-label={isVi ? `Chỉnh sửa ${item.term}` : `Edit ${item.term}`}
                                onClick={() => openEditWordForm(item)}
                                icon={<Pencil className="w-3.5 h-3.5" aria-hidden="true" />}
                              />
                              {item.masteredAt ? (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  icon={<RotateCcw className="w-3 h-3" aria-hidden="true" />}
                                  onClick={() => handleRestoreWord(item)}
                                >
                                  {isVi ? 'Ôn lại' : 'Restore'}
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  icon={<CheckCircle2 className="w-3.5 h-3.5 text-success" aria-hidden="true" />}
                                  onClick={() => handleQuickMaster(item)}
                                >
                                  {isVi ? 'Thuộc' : 'Master'}
                                </Button>
                              )}
                              {isConfirmingDelete ? (
                                <Button
                                  variant="danger"
                                  size="sm"
                                  onClick={() => handleDeleteWord(item)}
                                >
                                  {isVi ? 'Xác nhận xóa' : 'Confirm'}
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title={isVi ? 'Xóa khỏi sổ từ' : 'Delete word'}
                                  aria-label={isVi ? `Xóa ${item.term}` : `Delete ${item.term}`}
                                  onClick={() => handleDeleteWord(item)}
                                  icon={<Trash2 className="w-3.5 h-3.5 text-danger" aria-hidden="true" />}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : mastered.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-muted">
                    {isVi
                      ? 'Chưa có từ nào được đánh dấu "Đã thuộc".'
                      : 'No mastered words yet.'}
                  </p>
                  <p className="text-xs text-subtle">
                    {isVi
                      ? 'Hoàn thành các vòng ôn SM-2 hoặc chọn "Rất dễ" để đưa từ vào danh sách đã thuộc.'
                      : 'Complete SM-2 review rounds or pick "Easy" to graduate words here.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {mastered.map((item) => {
                    const meaning = isVi
                      ? item.meaningVi || item.meaningEn
                      : item.meaningEn || item.meaningVi;
                    return (
                      <div
                        key={item.key}
                        className="rounded-xl border border-success bg-success-soft px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => handlePlayWord(item)}
                          className="flex items-start gap-2 min-w-0 text-left cursor-pointer group"
                        >
                          <Volume2
                            className="w-4 h-4 text-success shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <span className="block text-sm font-semibold text-strong truncate group-hover:text-success">
                              {item.term}
                            </span>
                            {meaning && (
                              <span className="block text-xs text-muted truncate">
                                {meaning}
                              </span>
                            )}
                          </div>
                        </button>

                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<RotateCcw className="w-3 h-3" aria-hidden="true" />}
                          onClick={() => handleRestoreWord(item)}
                        >
                          {isVi ? 'Ôn lại' : 'Review again'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer CTA: Play Mini-Game directly with Personal Notebook */}
            {allWords.length > 0 && onPlayTrickyWordsGame && (
              <div className="px-5 py-3 border-t border-hairline surface-muted flex flex-wrap items-center justify-between gap-2 shrink-0">
                <p className="text-xs text-muted tabular-nums">
                  {isVi
                    ? `Đang lưu ${allWords.length} từ (${dueQueue.length} đến hạn · ${mastered.length} đã thuộc)`
                    : `${allWords.length} saved (${dueQueue.length} due · ${mastered.length} mastered)`}
                </p>
                <Button
                  variant="secondary"
                  size="md"
                  icon={<Gamepad2 className="w-3.5 h-3.5 text-accent" aria-hidden="true" />}
                  onClick={handleJumpToGames}
                >
                  {isVi ? 'Chơi Mini-Game với sổ từ này' : 'Play Mini-Games with these words'}
                </Button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(modalNode, document.body);
}
