'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Delete,
  Hash,
  Lightbulb,
  RotateCcw,
  Trophy,
  Volume2,
} from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { AssetImage } from '@/components/tm-ui/AssetImage';
import { Button } from '@/components/tm-ui/Button';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';

type ClueDir = 'across' | 'down';

interface CrosswordEntry {
  number: number;
  direction: ClueDir;
  item: MemoryPairItem;
  word: string;
  row: number;
  col: number;
  cells: Array<{ r: number; c: number; letter: string }>;
}

interface CrosswordPuzzle {
  rows: number;
  cols: number;
  solution: Record<string, string>;
  numbers: Record<string, number>;
  entries: CrosswordEntry[];
}

function normalizeLetters(term: string): string {
  return Array.from(term.trim())
    .filter((ch) => /\p{L}/u.test(ch))
    .join('')
    .toUpperCase();
}

function cKey(r: number, c: number): string {
  return `${r}:${c}`;
}

function seededShuffle<T>(list: T[], seed: number): T[] {
  const copy = [...list];
  let s = seed * 67 + 19;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function buildCrosswordPuzzle(
  items: MemoryPairItem[],
  roundSeed: number
): CrosswordPuzzle {
  const candidates = seededShuffle(
    items
      .map((item) => ({ item, word: normalizeLetters(item.term) }))
      .filter((entry) => entry.word.length >= 2 && entry.word.length <= 9),
    roundSeed
  );

  if (candidates.length === 0) {
    return { rows: 0, cols: 0, solution: {}, numbers: {}, entries: [] };
  }

  // Sort longest first for better intersections
  const ordered = [...candidates]
    .slice(0, 8)
    .sort((a, b) => b.word.length - a.word.length);

  const grid = new Map<string, string>();
  const rawPlaced: Array<{
    item: MemoryPairItem;
    word: string;
    direction: ClueDir;
    row: number;
    col: number;
  }> = [];

  const placeWord = (
    item: MemoryPairItem,
    word: string,
    direction: ClueDir,
    row: number,
    col: number
  ) => {
    const chars = Array.from(word);
    chars.forEach((ch, idx) => {
      const r = direction === 'across' ? row : row + idx;
      const c = direction === 'across' ? col + idx : col;
      grid.set(cKey(r, c), ch);
    });
    rawPlaced.push({ item, word, direction, row, col });
  };

  const canPlace = (word: string, direction: ClueDir, row: number, col: number): number => {
    const chars = Array.from(word);
    let intersections = 0;

    // Check cell immediately before and after word must be empty
    const beforeR = direction === 'across' ? row : row - 1;
    const beforeC = direction === 'across' ? col - 1 : col;
    const afterR = direction === 'across' ? row : row + chars.length;
    const afterC = direction === 'across' ? col + chars.length : col;
    if (grid.has(cKey(beforeR, beforeC)) || grid.has(cKey(afterR, afterC))) {
      return -1;
    }

    for (let i = 0; i < chars.length; i += 1) {
      const r = direction === 'across' ? row : row + i;
      const c = direction === 'across' ? col + i : col;
      const existing = grid.get(cKey(r, c));

      if (existing) {
        if (existing !== chars[i]) return -1;
        intersections += 1;
      } else {
        // Perpendicular neighbors must be empty to prevent accidental letter adjacency
        if (direction === 'across') {
          if (grid.has(cKey(r - 1, c)) || grid.has(cKey(r + 1, c))) return -1;
        } else {
          if (grid.has(cKey(r, c - 1)) || grid.has(cKey(r, c + 1))) return -1;
        }
      }
    }
    return intersections;
  };

  // Place first word horizontally at (0, 0)
  placeWord(ordered[0].item, ordered[0].word, 'across', 0, 0);

  for (let idx = 1; idx < ordered.length && rawPlaced.length < 5; idx += 1) {
    const cand = ordered[idx];
    const chars = Array.from(cand.word);
    let best: { direction: ClueDir; row: number; col: number; score: number } | null =
      null;

    for (const placed of rawPlaced) {
      const nextDir: ClueDir = placed.direction === 'across' ? 'down' : 'across';
      const placedChars = Array.from(placed.word);

      for (let pi = 0; pi < placedChars.length; pi += 1) {
        for (let ci = 0; ci < chars.length; ci += 1) {
          if (placedChars[pi] !== chars[ci]) continue;
          const intersectR =
            placed.direction === 'across' ? placed.row : placed.row + pi;
          const intersectC =
            placed.direction === 'across' ? placed.col + pi : placed.col;
          const startR = nextDir === 'across' ? intersectR : intersectR - ci;
          const startC = nextDir === 'across' ? intersectC - ci : intersectC;

          const score = canPlace(cand.word, nextDir, startR, startC);
          if (score > 0 && (!best || score > best.score)) {
            best = { direction: nextDir, row: startR, col: startC, score };
          }
        }
      }
    }

    if (best) {
      placeWord(cand.item, cand.word, best.direction, best.row, best.col);
    }
  }

  // Fallback: if no words intersected (disjoint letters), stack a second word cleanly 2 rows below
  if (rawPlaced.length === 1 && ordered.length > 1) {
    placeWord(ordered[1].item, ordered[1].word, 'across', 2, 0);
  }

  // Normalize bounding box to (0..rows-1, 0..cols-1)
  let minR = Infinity;
  let maxR = -Infinity;
  let minC = Infinity;
  let maxC = -Infinity;
  for (const key of grid.keys()) {
    const [r, c] = key.split(':').map(Number);
    minR = Math.min(minR, r);
    maxR = Math.max(maxR, r);
    minC = Math.min(minC, c);
    maxC = Math.max(maxC, c);
  }

  const solution: Record<string, string> = {};
  for (const [key, ch] of grid.entries()) {
    const [r, c] = key.split(':').map(Number);
    solution[cKey(r - minR, c - minC)] = ch;
  }

  // Assign standard crossword clue numbers (top-to-bottom, left-to-right)
  const normalizedPlaced = rawPlaced
    .map((p) => ({
      ...p,
      row: p.row - minR,
      col: p.col - minC,
    }))
    .sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));

  const numbers: Record<string, number> = {};
  let nextNum = 1;
  const entries: CrosswordEntry[] = normalizedPlaced.map((p) => {
    const startKey = cKey(p.row, p.col);
    if (!numbers[startKey]) {
      numbers[startKey] = nextNum;
      nextNum += 1;
    }
    const chars = Array.from(p.word);
    return {
      number: numbers[startKey],
      direction: p.direction,
      item: p.item,
      word: p.word,
      row: p.row,
      col: p.col,
      cells: chars.map((letter, idx) => ({
        r: p.direction === 'across' ? p.row : p.row + idx,
        c: p.direction === 'across' ? p.col + idx : p.col,
        letter,
      })),
    };
  });

  return {
    rows: maxR - minR + 1,
    cols: maxC - minC + 1,
    solution,
    numbers,
    entries,
  };
}

interface MiniCrosswordActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  onComplete?: (wordsSolved: number) => void;
}

export function MiniCrosswordActivity({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  onComplete,
}: MiniCrosswordActivityProps) {
  const t = messages.games;
  const [roundSeed, setRoundSeed] = useState(1);
  const [values, setValues] = useState<Record<string, string>>({});
  const [activeEntryIdx, setActiveEntryIdx] = useState(0);
  const [activeCellKey, setActiveCellKey] = useState<string | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [checkedWrong, setCheckedWrong] = useState<Set<string>>(new Set());
  const [completedNotified, setCompletedNotified] = useState(false);

  const puzzle = useMemo(
    () => buildCrosswordPuzzle(items, roundSeed),
    [items, roundSeed]
  );

  const activeEntry = puzzle.entries[activeEntryIdx] ?? puzzle.entries[0] ?? null;

  const effectiveActiveKey = useMemo(() => {
    if (activeCellKey && puzzle.solution[activeCellKey]) return activeCellKey;
    const first = activeEntry?.cells[0];
    return first ? cKey(first.r, first.c) : null;
  }, [activeCellKey, activeEntry, puzzle.solution]);

  const activeEntryCellSet = useMemo(() => {
    const set = new Set<string>();
    if (activeEntry) {
      for (const cell of activeEntry.cells) {
        set.add(cKey(cell.r, cell.c));
      }
    }
    return set;
  }, [activeEntry]);

  const solvedEntryIds = useMemo(() => {
    const solved = new Set<string>();
    for (const entry of puzzle.entries) {
      const ok = entry.cells.every(
        (cell) => (values[cKey(cell.r, cell.c)] || '') === cell.letter
      );
      if (ok) solved.add(`${entry.direction}:${entry.number}`);
    }
    return solved;
  }, [puzzle.entries, values]);

  const isGameOver =
    puzzle.entries.length > 0 && solvedEntryIds.size === puzzle.entries.length;

  // Compact on-screen letter bank covering all solution letters
  const letterBank = useMemo(() => {
    const unique = new Set<string>(Object.values(puzzle.solution));
    const extras = 'AEIOURSTLN';
    for (const ch of extras) {
      if (unique.size >= 14) break;
      unique.add(ch);
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [puzzle.solution]);

  useEffect(() => {
    if (!isGameOver || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, puzzle.entries.length));
  }, [isGameOver, completedNotified, puzzle.entries.length, onComplete]);

  useEffect(() => () => stopSpeaking(), []);

  const inputLetter = useCallback(
    (char: string) => {
      if (!effectiveActiveKey || !activeEntry || isGameOver) return;
      const letter = char.toUpperCase();
      setValues((prev) => ({ ...prev, [effectiveActiveKey]: letter }));
      setCheckedWrong((prev) => {
        if (!prev.has(effectiveActiveKey)) return prev;
        const next = new Set(prev);
        next.delete(effectiveActiveKey);
        return next;
      });

      // Advance to next cell in active entry
      const pos = activeEntry.cells.findIndex(
        (cell) => cKey(cell.r, cell.c) === effectiveActiveKey
      );
      if (pos >= 0 && pos < activeEntry.cells.length - 1) {
        const nextCell = activeEntry.cells[pos + 1];
        setActiveCellKey(cKey(nextCell.r, nextCell.c));
      }
    },
    [effectiveActiveKey, activeEntry, isGameOver]
  );

  const handleBackspace = useCallback(() => {
    if (!effectiveActiveKey || !activeEntry || isGameOver) return;
    if (values[effectiveActiveKey]) {
      setValues((prev) => {
        const next = { ...prev };
        delete next[effectiveActiveKey];
        return next;
      });
      return;
    }
    const pos = activeEntry.cells.findIndex(
      (cell) => cKey(cell.r, cell.c) === effectiveActiveKey
    );
    if (pos > 0) {
      const prevCell = activeEntry.cells[pos - 1];
      const prevKey = cKey(prevCell.r, prevCell.c);
      setActiveCellKey(prevKey);
      setValues((prev) => {
        const next = { ...prev };
        delete next[prevKey];
        return next;
      });
    }
  }, [effectiveActiveKey, activeEntry, isGameOver, values]);

  useEffect(() => {
    if (isGameOver || puzzle.entries.length === 0) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault();
        handleBackspace();
      } else if (/^\p{L}$/u.test(event.key)) {
        event.preventDefault();
        inputLetter(event.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isGameOver, puzzle.entries.length, handleBackspace, inputLetter]);

  const handleCellClick = (r: number, c: number) => {
    const key = cKey(r, c);
    if (!puzzle.solution[key]) return;
    setActiveCellKey(key);
    // Find entries containing this cell; cycle if already on one
    const matchingIndices = puzzle.entries
      .map((entry, idx) => ({ entry, idx }))
      .filter(({ entry }) =>
        entry.cells.some((cell) => cell.r === r && cell.c === c)
      )
      .map(({ idx }) => idx);

    if (matchingIndices.length === 1) {
      setActiveEntryIdx(matchingIndices[0]);
    } else if (matchingIndices.length > 1) {
      const currentPos = matchingIndices.indexOf(activeEntryIdx);
      setActiveEntryIdx(
        matchingIndices[(currentPos + 1) % matchingIndices.length]
      );
    }
  };

  const handleRevealLetter = () => {
    if (!effectiveActiveKey || !puzzle.solution[effectiveActiveKey] || isGameOver) {
      return;
    }
    const targetKey =
      values[effectiveActiveKey] === puzzle.solution[effectiveActiveKey]
        ? activeEntry?.cells
            .map((cell) => cKey(cell.r, cell.c))
            .find((k) => values[k] !== puzzle.solution[k]) ?? effectiveActiveKey
        : effectiveActiveKey;

    const correctChar = puzzle.solution[targetKey];
    if (!correctChar) return;
    setHintsUsed((n) => n + 1);
    setValues((prev) => ({ ...prev, [targetKey]: correctChar }));
    setCheckedWrong((prev) => {
      const next = new Set(prev);
      next.delete(targetKey);
      return next;
    });
    playSuccessChime();
  };

  const handleCheck = () => {
    const wrong = new Set<string>();
    for (const [key, expected] of Object.entries(puzzle.solution)) {
      const actual = values[key] || '';
      if (actual && actual !== expected) {
        wrong.add(key);
      }
    }
    setCheckedWrong(wrong);
    if (wrong.size > 0) {
      playGentleTryAgain();
    } else {
      playSuccessChime();
    }
  };

  const handleRestart = () => {
    stopSpeaking();
    setRoundSeed((seed) => seed + 1);
    setValues({});
    setActiveEntryIdx(0);
    setActiveCellKey(null);
    setHintsUsed(0);
    setCheckedWrong(new Set());
    setCompletedNotified(false);
  };

  if (puzzle.entries.length === 0) {
    return (
      <div className="rounded-2xl border border-hairline surface-base p-6 text-center text-sm text-subtle">
        {t.needMoreWords}
      </div>
    );
  }

  if (isGameOver) {
    return (
      <div className="rounded-2xl border border-hairline glass p-6 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent-soft text-accent">
          <Trophy className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong">{t.crosswordOverTitle}</h3>
          <p className="text-sm text-muted">{t.crosswordOverBody}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.wordsDone}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {puzzle.entries.length}/{puzzle.entries.length}
            </p>
          </div>
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {isVi ? 'Lượt gợi ý' : 'Hints used'}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {hintsUsed}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={handleRestart}
          icon={<RotateCcw className="w-4 h-4" aria-hidden="true" />}
        >
          {t.playAgain}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong inline-flex items-center gap-2">
            <Hash className="w-5 h-5 text-accent" aria-hidden="true" />
            {t.crosswordTitle}
          </h3>
          <p className="text-sm text-muted">{t.crosswordPrompt}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted tabular-nums">
          <span>
            {solvedEntryIds.size}/{puzzle.entries.length} {isVi ? 'từ' : 'words'}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleRevealLetter}
            icon={<Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {isVi ? 'Mở 1 chữ' : 'Reveal letter'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleCheck}
          >
            {isVi ? 'Kiểm tra' : 'Check'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Crossword Grid + Touch Letter Bank */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex justify-center overflow-x-auto pb-1">
            <div
              className="grid gap-1.5 p-3 rounded-2xl border border-hairline glass"
              style={{
                gridTemplateColumns: `repeat(${puzzle.cols}, minmax(36px, 46px))`,
              }}
            >
              {Array.from({ length: puzzle.rows }).map((_, r) =>
                Array.from({ length: puzzle.cols }).map((__, c) => {
                  const key = cKey(r, c);
                  const expected = puzzle.solution[key];
                  if (!expected) {
                    return (
                      <div
                        key={key}
                        aria-hidden="true"
                        className="aspect-square rounded-lg"
                      />
                    );
                  }
                  const val = values[key] || '';
                  const isActiveCell = effectiveActiveKey === key;
                  const isInWord = activeEntryCellSet.has(key);
                  const isWrong = checkedWrong.has(key);
                  const num = puzzle.numbers[key];

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleCellClick(r, c)}
                      aria-label={`Row ${r + 1} Col ${c + 1}${val ? ` ${val}` : ''}`}
                      className={`relative aspect-square min-h-[38px] rounded-xl border-2 text-base sm:text-lg font-bold uppercase tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                        isWrong
                          ? 'border-warning bg-warning-soft text-strong'
                          : isActiveCell
                            ? 'border-accent bg-accent-soft text-accent'
                            : isInWord
                              ? 'border-accent surface-base text-strong'
                              : 'border-hairline surface-base text-strong hover:border-hairline-strong'
                      }`}
                    >
                      {num && (
                        <span className="absolute top-0.5 left-1 text-[9px] font-semibold text-subtle leading-none">
                          {num}
                        </span>
                      )}
                      <span>{val}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Touch-friendly letter bank */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {letterBank.map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() => inputLetter(letter)}
                  className="min-w-[40px] min-h-[42px] px-2.5 rounded-xl border border-hairline surface-base hover:border-accent hover:bg-accent-soft text-sm font-bold text-strong cursor-pointer transition-colors"
                >
                  {letter}
                </button>
              ))}
              <button
                type="button"
                onClick={handleBackspace}
                aria-label={isVi ? 'Xóa chữ' : 'Backspace'}
                className="min-w-[46px] min-h-[42px] px-3 rounded-xl border border-hairline surface-muted hover:border-warning text-muted hover:text-strong inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <Delete className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-center text-[11px] text-subtle">
              {isVi
                ? 'Bạn có thể gõ trực tiếp trên bàn phím hoặc chạm các chữ cái ở trên.'
                : 'Type directly on your keyboard or tap letters above.'}
            </p>
          </div>
        </div>

        {/* Clues List */}
        <div className="lg:col-span-5 space-y-3">
          <p className="text-xs font-semibold text-subtle">
            {isVi ? 'Gợi ý ô chữ' : 'Crossword clues'}
          </p>
          <div className="space-y-2">
            {puzzle.entries.map((entry, idx) => {
              const id = `${entry.direction}:${entry.number}`;
              const isSolved = solvedEntryIds.has(id);
              const isSelected = activeEntryIdx === idx;
              const dirText =
                entry.direction === 'across'
                  ? isVi
                    ? 'Ngang'
                    : 'Across'
                  : isVi
                    ? 'Dọc'
                    : 'Down';

              return (
                <div
                  key={id}
                  onClick={() => {
                    setActiveEntryIdx(idx);
                    const firstEmpty =
                      entry.cells.find(
                        (cell) => !values[cKey(cell.r, cell.c)]
                      ) ?? entry.cells[0];
                    if (firstEmpty) {
                      setActiveCellKey(cKey(firstEmpty.r, firstEmpty.c));
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveEntryIdx(idx);
                    }
                  }}
                  className={`rounded-xl border p-3 flex items-center gap-3 transition-colors cursor-pointer ${
                    isSolved
                      ? 'border-success bg-success-soft'
                      : isSelected
                        ? 'surface-selected'
                        : 'border-hairline surface-base hover:border-hairline-strong'
                  }`}
                >
                  <div className="w-11 h-11 rounded-lg overflow-hidden surface-muted border border-hairline shrink-0">
                    <AssetImage
                      assetRef={entry.item.assetRef}
                      altOverride={entry.item.translation || entry.item.term}
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-[11px] font-semibold text-subtle tabular-nums">
                      {entry.number}. {dirText} · {entry.word.length}{' '}
                      {isVi ? 'chữ cái' : 'letters'}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-strong truncate">
                      {entry.item.translation ||
                        (isVi
                          ? 'Nghe phát âm để điền từ'
                          : 'Listen to spell this word')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isSolved && (
                      <CheckCircle2
                        className="w-4 h-4 text-success"
                        aria-hidden="true"
                      />
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t.listen}
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText({
                          text: entry.item.term,
                          locale: learningLocale,
                          accent,
                          rate: audioSpeed,
                          audioUrl: entry.item.audioUrl,
                          voiceProfile,
                        });
                      }}
                      icon={<Volume2 className="w-3.5 h-3.5" aria-hidden="true" />}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-end">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleRestart}
              icon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {t.playAgain}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
