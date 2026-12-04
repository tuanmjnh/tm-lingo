'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Swords,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';
import { speakText, stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  playCelebrationFanfare,
  playGentleTryAgain,
  playSuccessChime,
} from '@/lib/audio/soundEffects';
import { AssetImage } from '@/components/tm-ui/AssetImage';
import { Button } from '@/components/tm-ui/Button';

interface FamilyCoPlayActivityProps {
  items: MemoryPairItem[];
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  learnerName?: string;
  onComplete?: (wordsPracticed: number) => void;
}

type CoPlayMode = 'turns' | 'duel';

interface CoPlayRound {
  target: MemoryPairItem;
  choices: MemoryPairItem[];
}

function buildCoPlayRounds(items: MemoryPairItem[], maxRounds = 8): CoPlayRound[] {
  const usable = items.filter((item) => item.term.trim().length > 0);
  if (usable.length < 2) return [];
  const totalRounds = Math.min(maxRounds, Math.max(4, usable.length));
  const rounds: CoPlayRound[] = [];

  for (let i = 0; i < totalRounds; i += 1) {
    const target = usable[i % usable.length];
    const distractors = usable
      .filter((x) => x.id !== target.id)
      .slice(0, 3);
    const pool = [target, ...distractors];
    const shift = (i + 1) % pool.length;
    const rotated = [...pool.slice(shift), ...pool.slice(0, shift)];
    rounds.push({ target, choices: rotated });
  }
  return rounds;
}

export function FamilyCoPlayActivity({
  items,
  learningLocale,
  isVi,
  audioSpeed = 0.95,
  voiceProfile,
  accent,
  learnerName,
  onComplete,
}: FamilyCoPlayActivityProps) {
  const [mode, setMode] = useState<CoPlayMode>('turns');
  const [p1Name, setP1Name] = useState(learnerName || (isVi ? 'Bé' : 'Child'));
  const [p2Name, setP2Name] = useState(isVi ? 'Bố / Mẹ' : 'Parent');
  const [started, setStarted] = useState(false);

  const rounds = useMemo(() => buildCoPlayRounds(items, 8), [items]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [roundWinner, setRoundWinner] = useState<0 | 1 | 'miss' | null>(null);
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const currentRound = rounds[roundIndex] ?? null;
  const activeTurnPlayer: 0 | 1 = (roundIndex % 2) as 0 | 1;

  const speakTarget = (item: MemoryPairItem) => {
    stopSpeaking();
    speakText({
      text: item.term,
      locale: learningLocale,
      rate: audioSpeed,
      accent,
      voiceProfile,
      audioUrl: item.audioUrl,
    });
  };

  useEffect(() => {
    if (!started || finished || !currentRound) return;
    speakTarget(currentRound.target);
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, roundIndex, finished]);

  const startMatch = (chosenMode: CoPlayMode) => {
    setMode(chosenMode);
    setRoundIndex(0);
    setScores([0, 0]);
    setRoundWinner(null);
    setPickedOptionId(null);
    setFinished(false);
    setStarted(true);
  };

  const advanceRound = (finalScores: [number, number]) => {
    setTimeout(() => {
      if (roundIndex + 1 >= rounds.length) {
        stopSpeaking();
        playCelebrationFanfare();
        setFinished(true);
        onComplete?.(Math.max(1, finalScores[0] + finalScores[1]));
      } else {
        setRoundWinner(null);
        setPickedOptionId(null);
        setRoundIndex((i) => i + 1);
      }
    }, 950);
  };

  const handleAnswer = (player: 0 | 1, optionId: string) => {
    if (!currentRound || roundWinner !== null) return;
    setPickedOptionId(optionId);
    const isCorrect = optionId === currentRound.target.id;

    if (isCorrect) {
      playSuccessChime();
      const nextScores: [number, number] = [
        scores[0] + (player === 0 ? 1 : 0),
        scores[1] + (player === 1 ? 1 : 0),
      ];
      setScores(nextScores);
      setRoundWinner(player);
      advanceRound(nextScores);
    } else {
      playGentleTryAgain();
      if (mode === 'turns') {
        setRoundWinner('miss');
        advanceRound(scores);
      } else {
        // In split duel, wrong tap gives the point to the other player
        const other: 0 | 1 = player === 0 ? 1 : 0;
        const nextScores: [number, number] = [
          scores[0] + (other === 0 ? 1 : 0),
          scores[1] + (other === 1 ? 1 : 0),
        ];
        setScores(nextScores);
        setRoundWinner(other);
        advanceRound(nextScores);
      }
    }
  };

  if (rounds.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted">
        {isVi
          ? 'Cần ít nhất 2 từ vựng để bắt đầu chế độ Chơi cùng con.'
          : 'At least 2 vocabulary words are needed to start Family Co-Play.'}
      </div>
    );
  }

  // Pre-match Lobby
  if (!started) {
    return (
      <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent-soft text-accent">
            <Users className="w-6 h-6" aria-hidden="true" />
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-strong">
            {isVi
              ? 'Chế độ Chơi cùng con (2 người trên 1 máy)'
              : 'Family Co-Play Arena (2 Players, 1 Device)'}
          </h3>
          <p className="text-sm text-muted max-w-lg mx-auto">
            {isVi
              ? `Cùng nhau ôn ${rounds.length} lượt từ vựng bằng cách thay phiên trả lời hoặc đua tốc độ chia đôi màn hình.`
              : `Practice ${rounds.length} vocabulary rounds together — take turns or race side-by-side!`}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-strong">
              {isVi ? 'Người chơi 1 (Bên trái)' : 'Player 1'}
            </label>
            <input
              type="text"
              maxLength={24}
              value={p1Name}
              onChange={(e) => setP1Name(e.target.value)}
              className="field w-full"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-strong">
              {isVi ? 'Người chơi 2 (Bên phải)' : 'Player 2'}
            </label>
            <input
              type="text"
              maxLength={24}
              value={p2Name}
              onChange={(e) => setP2Name(e.target.value)}
              className="field w-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-hairline surface-muted p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-base font-bold text-strong inline-flex items-center gap-2">
                <Users className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>{isVi ? 'Luân phiên cùng học' : 'Turn-by-Turn Co-Play'}</span>
              </p>
              <p className="text-xs text-muted leading-relaxed">
                {isVi
                  ? 'Bố mẹ và bé thay phiên nhau nghe từ và chọn đáp án đúng. Nhẹ nhàng, hợp với cả điện thoại nhỏ.'
                  : 'Take turns listening and picking the right match. Calm pace, great on phones.'}
              </p>
            </div>
            <Button
              variant="primary"
              size="lg"
              block
              onClick={() => startMatch('turns')}
            >
              {isVi ? 'Chơi luân phiên' : 'Start Turn Mode'}
            </Button>
          </div>

          <div className="rounded-2xl border border-hairline surface-muted p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-base font-bold text-strong inline-flex items-center gap-2">
                <Swords className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>{isVi ? 'Đua tốc độ 2 nửa màn hình' : 'Split-Screen Speed Duel'}</span>
              </p>
              <p className="text-xs text-muted leading-relaxed">
                {isVi
                  ? 'Hai bảng đáp án đặt song song — ai chạm đúng từ vừa nghe nhanh hơn sẽ ghi điểm!'
                  : 'Two independent pads side by side — first player to tap the right word scores!'}
              </p>
            </div>
            <Button
              variant="secondary"
              size="lg"
              block
              onClick={() => startMatch('duel')}
            >
              {isVi ? 'Đua tốc độ 2 người' : 'Start Split Duel'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Match Finished Celebration
  if (finished) {
    const tie = scores[0] === scores[1];
    const winnerName = scores[0] > scores[1] ? p1Name : p2Name;

    return (
      <div className="max-w-lg mx-auto p-6 text-center space-y-6">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-accent-soft text-accent">
          <Trophy className="w-7 h-7" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-bold text-strong">
            {tie
              ? isVi
                ? 'Hòa siêu gay cấn! Cả nhà đều giỏi!'
                : 'A thrilling tie! Great teamwork!'
              : isVi
                ? `${winnerName} giành cúp vòng này!`
                : `${winnerName} wins this match!`}
          </h3>
          <p className="text-sm text-muted">
            {isVi
              ? `Cả hai đã cùng nhau ôn luyện ${rounds.length} lượt từ vựng.`
              : `You practiced ${rounds.length} vocabulary rounds together.`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 py-4 border-y border-hairline tabular-nums">
          <div className="space-y-1">
            <p className="text-xs text-subtle truncate">{p1Name}</p>
            <p className="text-3xl font-bold text-strong">{scores[0]}</p>
          </div>
          <div className="space-y-1 border-l border-hairline">
            <p className="text-xs text-subtle truncate">{p2Name}</p>
            <p className="text-3xl font-bold text-accent">{scores[1]}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Button
            variant="primary"
            size="lg"
            icon={<RotateCcw className="w-4 h-4" />}
            onClick={() => startMatch(mode)}
          >
            {isVi ? 'Chơi lại ván mới' : 'Rematch'}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => setStarted(false)}
          >
            {isVi ? 'Đổi chế độ chơi' : 'Switch Mode'}
          </Button>
        </div>
      </div>
    );
  }

  // Active Match Screen
  return (
    <div className="h-full flex flex-col justify-between gap-4 p-3 sm:p-5 max-w-5xl mx-auto w-full">
      {/* Scoreboard Bar */}
      <div className="grid grid-cols-3 items-center gap-2 rounded-2xl border border-hairline surface-muted px-4 py-3 tabular-nums">
        <div
          className={`flex items-center gap-2 ${
            mode === 'turns' && activeTurnPlayer === 0
              ? 'text-accent font-bold'
              : 'text-strong'
          }`}
        >
          <span className="text-xs sm:text-sm truncate">{p1Name}</span>
          <span className="text-lg sm:text-xl font-bold">{scores[0]}</span>
        </div>

        <div className="text-center">
          <p className="text-xs font-semibold text-strong">
            {isVi ? `Vòng ${roundIndex + 1}/${rounds.length}` : `Round ${roundIndex + 1}/${rounds.length}`}
          </p>
          <p className="text-[11px] text-subtle">
            {mode === 'turns'
              ? isVi
                ? `Lượt của ${activeTurnPlayer === 0 ? p1Name : p2Name}`
                : `${activeTurnPlayer === 0 ? p1Name : p2Name}’s turn`
              : isVi
                ? 'Đua tốc độ 2 bên'
                : 'Speed Duel'}
          </p>
        </div>

        <div
          className={`flex items-center justify-end gap-2 ${
            mode === 'turns' && activeTurnPlayer === 1
              ? 'text-accent font-bold'
              : 'text-strong'
          }`}
        >
          <span className="text-lg sm:text-xl font-bold">{scores[1]}</span>
          <span className="text-xs sm:text-sm truncate">{p2Name}</span>
        </div>
      </div>

      {/* Central Target Prompt + Audio */}
      {currentRound && (
        <div className="rounded-2xl border border-hairline surface-base p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-xs text-subtle">
              {isVi
                ? 'Nghe và chạm nhanh vào đáp án tương ứng:'
                : 'Listen and tap the matching card:'}
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-strong tracking-tight">
              {currentRound.target.term}
            </p>
            {roundWinner !== null && (
              <p className="text-xs font-semibold text-success inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {roundWinner === 'miss'
                    ? isVi
                      ? `Nghĩa đúng: ${currentRound.target.translation || currentRound.target.term}`
                      : `Meaning: ${currentRound.target.translation || currentRound.target.term}`
                    : isVi
                      ? `+1 điểm cho ${roundWinner === 0 ? p1Name : p2Name}!`
                      : `+1 point to ${roundWinner === 0 ? p1Name : p2Name}!`}
                </span>
              </p>
            )}
          </div>
          <Button
            variant="secondary"
            size="lg"
            icon={<Volume2 className="w-4 h-4" />}
            onClick={() => speakTarget(currentRound.target)}
          >
            {isVi ? 'Nghe lại' : 'Replay'}
          </Button>
        </div>
      )}

      {/* Playing Pads */}
      {currentRound && mode === 'turns' ? (
        <div className="grid grid-cols-2 gap-3 flex-1">
          {currentRound.choices.map((choice) => {
            const isRight = choice.id === currentRound.target.id;
            const isPicked = pickedOptionId === choice.id;
            let cls = 'border-hairline surface-base hover:border-accent';
            if (roundWinner !== null) {
              if (isRight) cls = 'border-success bg-success-soft text-success';
              else if (isPicked) cls = 'border-danger bg-danger-soft text-danger';
              else cls = 'border-hairline surface-muted opacity-55';
            }
            return (
              <button
                key={choice.id}
                type="button"
                disabled={roundWinner !== null}
                onClick={() => handleAnswer(activeTurnPlayer, choice.id)}
                className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer disabled:cursor-default ${cls}`}
              >
                {choice.assetRef && (
                  <div className="w-20 h-16 sm:w-28 sm:h-20 rounded-xl overflow-hidden surface-muted flex items-center justify-center">
                    <AssetImage
                      assetRef={choice.assetRef}
                      altOverride={choice.term}
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                )}
                <span className="text-sm sm:text-base font-bold text-strong line-clamp-2">
                  {choice.translation || choice.term}
                </span>
              </button>
            );
          })}
        </div>
      ) : currentRound ? (
        /* Split-Screen 2-Player Duel Pads */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
          {([0, 1] as const).map((playerIdx) => (
            <div
              key={playerIdx}
              className="rounded-2xl border border-hairline surface-muted p-3.5 space-y-2.5 flex flex-col"
            >
              <p className="text-xs font-bold text-strong flex items-center justify-between">
                <span>{playerIdx === 0 ? p1Name : p2Name}</span>
                <span className="text-accent tabular-nums">
                  {scores[playerIdx]} {isVi ? 'điểm' : 'pts'}
                </span>
              </p>
              <div className="grid grid-cols-2 gap-2 flex-1">
                {currentRound.choices.map((choice) => {
                  const isRight = choice.id === currentRound.target.id;
                  let cls = 'border-hairline surface-base hover:border-accent';
                  if (roundWinner !== null) {
                    cls = isRight
                      ? 'border-success bg-success-soft text-success'
                      : 'border-hairline surface-base opacity-55';
                  }
                  return (
                    <button
                      key={`${playerIdx}-${choice.id}`}
                      type="button"
                      disabled={roundWinner !== null}
                      onClick={() => handleAnswer(playerIdx, choice.id)}
                      className={`rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      {choice.assetRef && (
                        <div className="w-14 h-12 rounded-lg overflow-hidden surface-muted flex items-center justify-center">
                          <AssetImage
                            assetRef={choice.assetRef}
                            altOverride={choice.term}
                            className="w-full h-full object-contain p-0.5"
                          />
                        </div>
                      )}
                      <span className="text-xs font-bold text-strong line-clamp-2">
                        {choice.translation || choice.term}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
