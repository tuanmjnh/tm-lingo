'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Grid3X3,
  Lightbulb,
  RotateCcw,
  Trophy,
  Volume2,
} from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { Button } from '@/components/tm-ui/Button';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';

interface CellCoord {
  r: number;
  c: number;
}

type Orientation = 'horizontal' | 'vertical' | 'diagonal';

interface PlacedWord {
  item: MemoryPairItem;
  normalized: string;
  cells: CellCoord[];
  orientation: Orientation;
}

interface WordSearchBoard {
  size: number;
  grid: string[][];
  placed: PlacedWord[];
}

const FILLER_LETTERS = 'ETAOINSHRDLCUMWFGYPBVKJXQZ';

function normalizeWord(term: string): string {
  return Array.from(term.trim())
    .filter((ch) => /\p{L}/u.test(ch))
    .join('')
    .toUpperCase();
}

function nextRand(state: { seed: number }): number {
  state.seed = (state.seed * 9301 + 49297) % 233280;
  return state.seed / 233280;
}

function buildWordSearchBoard(
  items: MemoryPairItem[],
  allowDiagonal: boolean,
  roundSeed: number
): WordSearchBoard {
  const rng = { seed: roundSeed * 137 + 41 };
  const candidates = items
    .map((item) => ({ item, normalized: normalizeWord(item.term) }))
    .filter((entry) => entry.normalized.length >= 2 && entry.normalized.length <= 8);

  // Shuffle deterministically
  const shuffled = [...candidates];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand(rng) * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  const chosen = shuffled.slice(0, 5);
  const longest = chosen.reduce(
    (max, entry) => Math.max(max, entry.normalized.length),
    5
  );
  const size = Math.min(8, Math.max(6, longest + 1));
  const grid: string[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => '')
  );

  const directions: Array<{ dr: number; dc: number; orientation: Orientation }> =
    allowDiagonal
      ? [
          { dr: 0, dc: 1, orientation: 'horizontal' },
          { dr: 1, dc: 0, orientation: 'vertical' },
          { dr: 1, dc: 1, orientation: 'diagonal' },
        ]
      : [
          { dr: 0, dc: 1, orientation: 'horizontal' },
          { dr: 1, dc: 0, orientation: 'vertical' },
        ];

  const placed: PlacedWord[] = [];
  const sortedByLength = [...chosen].sort(
    (a, b) => b.normalized.length - a.normalized.length
  );

  for (const entry of sortedByLength) {
    const chars = Array.from(entry.normalized);
    let didPlace = false;

    for (let attempt = 0; attempt < 80 && !didPlace; attempt += 1) {
      const dir = directions[Math.floor(nextRand(rng) * directions.length)];
      const maxRow = dir.dr === 0 ? size - 1 : size - chars.length;
      const maxCol = dir.dc === 0 ? size - 1 : size - chars.length;
      if (maxRow < 0 || maxCol < 0) continue;

      const startR = Math.floor(nextRand(rng) * (maxRow + 1));
      const startC = Math.floor(nextRand(rng) * (maxCol + 1));

      let fits = true;
      const cells: CellCoord[] = [];
      for (let k = 0; k < chars.length; k += 1) {
        const r = startR + dir.dr * k;
        const c = startC + dir.dc * k;
        const existing = grid[r][c];
        if (existing && existing !== chars[k]) {
          fits = false;
          break;
        }
        cells.push({ r, c });
      }

      if (fits) {
        cells.forEach((cell, idx) => {
          grid[cell.r][cell.c] = chars[idx];
        });
        placed.push({
          item: entry.item,
          normalized: entry.normalized,
          cells,
          orientation: dir.orientation,
        });
        didPlace = true;
      }
    }
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (!grid[r][c]) {
        const letterIdx = Math.floor(nextRand(rng) * FILLER_LETTERS.length);
        grid[r][c] = FILLER_LETTERS[letterIdx];
      }
    }
  }

  return { size, grid, placed };
}

function getLineCells(start: CellCoord, end: CellCoord): CellCoord[] | null {
  const dr = end.r - start.r;
  const dc = end.c - start.c;
  if (dr === 0 && dc === 0) return [start];

  const absR = Math.abs(dr);
  const absC = Math.abs(dc);
  if (dr !== 0 && dc !== 0 && absR !== absC) return null;

  const steps = Math.max(absR, absC);
  const stepR = dr === 0 ? 0 : dr / absR;
  const stepC = dc === 0 ? 0 : dc / absC;

  const cells: CellCoord[] = [];
  for (let i = 0; i <= steps; i += 1) {
    cells.push({ r: start.r + stepR * i, c: start.c + stepC * i });
  }
  return cells;
}

function cellKey(r: number, c: number): string {
  return `${r}:${c}`;
}

interface WordSearchActivityProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  preschoolAssist?: boolean;
  onComplete?: (wordsFound: number) => void;
}

export function WordSearchActivity({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed = 0.9,
  voiceProfile = null,
  accent,
  preschoolAssist = false,
  onComplete,
}: WordSearchActivityProps) {
  const t = messages.games;
  const [roundSeed, setRoundSeed] = useState(1);
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [anchorCell, setAnchorCell] = useState<CellCoord | null>(null);
  const [hoverCell, setHoverCell] = useState<CellCoord | null>(null);
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [completedNotified, setCompletedNotified] = useState(false);

  const board = useMemo(
    () => buildWordSearchBoard(items, !preschoolAssist, roundSeed),
    [items, preschoolAssist, roundSeed]
  );

  const nextUnfound = useMemo(
    () => board.placed.find((entry) => !foundIds.includes(entry.item.id)) ?? null,
    [board.placed, foundIds]
  );

  const foundCellSet = useMemo(() => {
    const set = new Set<string>();
    for (const entry of board.placed) {
      if (foundIds.includes(entry.item.id)) {
        for (const cell of entry.cells) {
          set.add(cellKey(cell.r, cell.c));
        }
      }
    }
    return set;
  }, [board.placed, foundIds]);

  const previewLine = useMemo(() => {
    if (!anchorCell) return new Set<string>();
    const target = hoverCell ?? anchorCell;
    const line = getLineCells(anchorCell, target) ?? [anchorCell];
    return new Set(line.map((cell) => cellKey(cell.r, cell.c)));
  }, [anchorCell, hoverCell]);

  const hintStartKey = useMemo(() => {
    if (hintTier < 3 || !nextUnfound || nextUnfound.cells.length === 0) {
      return null;
    }
    const first = nextUnfound.cells[0];
    return cellKey(first.r, first.c);
  }, [hintTier, nextUnfound]);

  const isGameOver =
    board.placed.length > 0 && foundIds.length >= board.placed.length;

  useEffect(() => {
    if (!isGameOver || completedNotified) return;
    setCompletedNotified(true);
    playCelebrationFanfare();
    onComplete?.(Math.max(1, board.placed.length));
  }, [isGameOver, completedNotified, board.placed.length, onComplete]);

  useEffect(() => () => stopSpeaking(), []);

  const tryCommitSelection = (start: CellCoord, end: CellCoord) => {
    const line = getLineCells(start, end);
    if (!line || line.length < 2) {
      setAnchorCell(null);
      setHoverCell(null);
      return;
    }

    const forward = line.map((c) => board.grid[c.r][c.c]).join('');
    const backward = [...line]
      .reverse()
      .map((c) => board.grid[c.r][c.c])
      .join('');

    const matched = board.placed.find(
      (entry) =>
        !foundIds.includes(entry.item.id) &&
        (entry.normalized === forward || entry.normalized === backward)
    );

    if (matched) {
      playSuccessChime();
      setFoundIds((prev) => [...prev, matched.item.id]);
      setHintTier(0);
      setFeedback(
        isVi
          ? `Tìm thấy từ "${matched.item.term}"!`
          : `Found "${matched.item.term}"!`
      );
      speakText({
        text: matched.item.term,
        locale: learningLocale,
        accent,
        rate: audioSpeed,
        audioUrl: matched.item.audioUrl,
        voiceProfile,
      });
    } else {
      playGentleTryAgain();
      setFeedback(
        isVi
          ? 'Chưa đúng từ mục tiêu — thử chọn chữ đầu và chữ cuối của từ nhé.'
          : 'Not a target word yet — tap the first and last letter of a word.'
      );
    }

    setAnchorCell(null);
    setHoverCell(null);
  };

  const handleCellClick = (r: number, c: number) => {
    if (isGameOver) return;
    setFeedback(null);
    if (!anchorCell) {
      setAnchorCell({ r, c });
      setHoverCell({ r, c });
      return;
    }
    if (anchorCell.r === r && anchorCell.c === c) {
      setAnchorCell(null);
      setHoverCell(null);
      return;
    }
    tryCommitSelection(anchorCell, { r, c });
  };

  const handleHint = () => {
    if (!nextUnfound || isGameOver) return;
    const nextTier = Math.min(3, hintTier + 1) as 1 | 2 | 3;
    setHintTier(nextTier);
    setHintsUsed((n) => n + 1);

    if (nextTier === 1) {
      speakText({
        text: nextUnfound.item.term,
        locale: learningLocale,
        accent,
        rate: audioSpeed,
        audioUrl: nextUnfound.item.audioUrl,
        voiceProfile,
      });
      setFeedback(
        isVi
          ? `Gợi ý 1/3: Đang đọc từ "${nextUnfound.item.term}"${nextUnfound.item.translation ? ` (${nextUnfound.item.translation})` : ''}.`
          : `Hint 1/3: Listen for "${nextUnfound.item.term}"${nextUnfound.item.translation ? ` (${nextUnfound.item.translation})` : ''}.`
      );
    } else if (nextTier === 2) {
      const dirLabel =
        nextUnfound.orientation === 'horizontal'
          ? isVi
            ? 'hàng ngang'
            : 'horizontal'
          : nextUnfound.orientation === 'vertical'
            ? isVi
              ? 'cột dọc'
              : 'vertical'
            : isVi
              ? 'đường chéo'
              : 'diagonal';
      const first = nextUnfound.cells[0];
      setFeedback(
        isVi
          ? `Gợi ý 2/3: Từ "${nextUnfound.item.term}" nằm theo ${dirLabel}, bắt đầu ở hàng ${first.r + 1}, cột ${first.c + 1}.`
          : `Hint 2/3: "${nextUnfound.item.term}" runs ${dirLabel}, starting at row ${first.r + 1}, col ${first.c + 1}.`
      );
    } else {
      setFeedback(
        isVi
          ? `Gợi ý 3/3: Đã đánh dấu chữ cái đầu tiên của từ "${nextUnfound.item.term}" trên bảng.`
          : `Hint 3/3: Highlighted the starting letter of "${nextUnfound.item.term}" on the grid.`
      );
    }
  };

  const handleRestart = () => {
    stopSpeaking();
    setRoundSeed((seed) => seed + 1);
    setFoundIds([]);
    setAnchorCell(null);
    setHoverCell(null);
    setHintTier(0);
    setHintsUsed(0);
    setFeedback(null);
    setCompletedNotified(false);
  };

  if (board.placed.length === 0) {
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
          <h3 className="text-lg font-bold text-strong">{t.wordSearchOverTitle}</h3>
          <p className="text-sm text-muted">{t.wordSearchOverBody}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
          <div className="rounded-xl border border-hairline surface-base p-3">
            <p className="text-[11px] font-semibold text-subtle">
              {t.wordSearchFound}
            </p>
            <p className="text-xl font-bold text-strong tabular-nums">
              {foundIds.length}/{board.placed.length}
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
            <Grid3X3 className="w-5 h-5 text-accent" aria-hidden="true" />
            {t.wordSearchTitle}
          </h3>
          <p className="text-sm text-muted">{t.wordSearchPrompt}</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-muted tabular-nums">
          <span>
            {t.wordSearchFound}: {foundIds.length}/{board.placed.length}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleHint}
            disabled={!nextUnfound}
            icon={<Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {t.wordSearchHint}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Letter Grid */}
        <div className="lg:col-span-7 flex justify-center">
          <div
            role="group"
            aria-label={t.wordSearchTitle}
            className="grid gap-1.5 p-3 rounded-2xl border border-hairline glass w-full max-w-[440px]"
            style={{
              gridTemplateColumns: `repeat(${board.size}, minmax(0, 1fr))`,
            }}
          >
            {board.grid.map((row, r) =>
              row.map((letter, c) => {
                const key = cellKey(r, c);
                const isFound = foundCellSet.has(key);
                const isSelected = previewLine.has(key);
                const isAnchor = anchorCell?.r === r && anchorCell?.c === c;
                const isHintStart = hintStartKey === key;

                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={`${letter} (${r + 1}, ${c + 1})`}
                    aria-pressed={isSelected || isFound}
                    onClick={() => handleCellClick(r, c)}
                    onMouseEnter={() => {
                      if (anchorCell) setHoverCell({ r, c });
                    }}
                    className={`aspect-square min-h-[40px] sm:min-h-[44px] rounded-xl border text-base sm:text-lg font-bold uppercase tabular-nums transition-colors cursor-pointer select-none flex items-center justify-center ${
                      isAnchor || isSelected
                        ? 'border-accent bg-accent-soft text-accent'
                        : isFound
                          ? 'border-success bg-success-soft text-success'
                          : isHintStart
                            ? 'border-warning bg-warning-soft text-strong'
                            : 'border-hairline surface-base text-strong hover:border-accent hover:bg-surface'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Target Word Checklist */}
        <div className="lg:col-span-5 space-y-3">
          <p className="text-xs font-semibold text-subtle">
            {isVi ? 'Danh sách từ cần tìm' : 'Words to find'}
          </p>
          <div className="space-y-2">
            {board.placed.map((entry) => {
              const found = foundIds.includes(entry.item.id);
              return (
                <div
                  key={entry.item.id}
                  className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                    found
                      ? 'border-success bg-success-soft'
                      : 'border-hairline surface-base'
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-bold truncate ${
                        found ? 'text-success line-through' : 'text-strong'
                      }`}
                    >
                      {entry.item.term}
                    </p>
                    {entry.item.translation && (
                      <p className="text-xs text-muted truncate">
                        {entry.item.translation}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {found && (
                      <CheckCircle2
                        className="w-4 h-4 text-success"
                        aria-hidden="true"
                      />
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`${t.listen}: ${entry.item.term}`}
                      onClick={() =>
                        speakText({
                          text: entry.item.term,
                          locale: learningLocale,
                          accent,
                          rate: audioSpeed,
                          audioUrl: entry.item.audioUrl,
                          voiceProfile,
                        })
                      }
                      icon={<Volume2 className="w-3.5 h-3.5" aria-hidden="true" />}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {feedback && (
            <p className="text-xs font-medium text-muted rounded-xl border border-hairline surface-muted px-3 py-2">
              {feedback}
            </p>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-subtle">
              {anchorCell
                ? isVi
                  ? 'Đang chọn chữ đầu — chạm chữ cuối của từ để chốt.'
                  : 'First letter selected — tap the last letter to finish.'
                : isVi
                  ? 'Chạm chữ đầu tiên rồi chạm chữ cuối cùng của từ.'
                  : 'Tap the first letter, then tap the last letter of a word.'}
            </span>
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
