'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  BookOpenCheck,
  Box,
  Ear,
  FileSearch,
  Gamepad2,
  Grid3X3,
  Hash,
  Headphones,
  Layers,
  Link2,
  ListOrdered,
  Play,
  Puzzle,
  Sparkles,
  SpellCheck,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { stopSpeaking } from '@/lib/audio/speechPlayer';
import { GameStageOverlay } from '@/components/experiences/GameStageOverlay';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';
import { ModuleLoadingFallback } from '@/components/tm-ui/ModuleLoadingFallback';

const WordImageConnectActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/WordImageConnectActivity').then(
      (m) => m.WordImageConnectActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const WordCatcherActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/WordCatcherActivity').then(
      (m) => m.WordCatcherActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const WordBlocks3DActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/WordBlocks3DActivity').then(
      (m) => m.WordBlocks3DActivity
    ),
  {
    ssr: false,
    loading: () => <ModuleLoadingFallback variant="card" />,
  }
);
const FamilyCoPlayActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/FamilyCoPlayActivity').then(
      (m) => m.FamilyCoPlayActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const MemoryMatchActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/MemoryMatchActivity').then(
      (m) => m.MemoryMatchActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const WordBuilderActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/WordBuilderActivity').then(
      (m) => m.WordBuilderActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const ListenPickActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/ListenPickActivity').then(
      (m) => m.ListenPickActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const WordGuessActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/WordGuessActivity').then(
      (m) => m.WordGuessActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const SentenceBuilderActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/SentenceBuilderActivity').then(
      (m) => m.SentenceBuilderActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const DictationPracticeActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/DictationPracticeActivity').then(
      (m) => m.DictationPracticeActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const WordSearchActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/WordSearchActivity').then(
      (m) => m.WordSearchActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const TrueFalseBlitzActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/TrueFalseBlitzActivity').then(
      (m) => m.TrueFalseBlitzActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const ContextClozeActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/ContextClozeActivity').then(
      (m) => m.ContextClozeActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const MiniCrosswordActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/MiniCrosswordActivity').then(
      (m) => m.MiniCrosswordActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);
const SpotMistakeActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/SpotMistakeActivity').then(
      (m) => m.SpotMistakeActivity
    ),
  { loading: () => <ModuleLoadingFallback variant="card" /> }
);

export type MiniGameId =
  | 'coplay'
  | 'connect'
  | 'catch'
  | 'blocks3d'
  | 'memory'
  | 'truefalse'
  | 'listen'
  | 'dictation'
  | 'word'
  | 'crossword'
  | 'wordsearch'
  | 'guess'
  | 'fillblank'
  | 'sentence'
  | 'mistake'
  // Legacy aliases retained for backwards compatibility with saved bestScores
  | 'bubble'
  | 'sprint';

export type MiniGameCategory =
  | 'all'
  | 'recommended'
  | 'interactive'
  | 'visual'
  | 'listening'
  | 'spelling'
  | 'context';

export type { MemoryPairItem };

interface MiniGameHubProps {
  items: MemoryPairItem[];
  messages: UiMessages;
  learningLocale: string;
  isVi: boolean;
  audioSpeed?: number;
  voiceProfile?: VoiceProfile | null;
  accent?: string;
  preschoolAssist?: boolean;
  learnerAgeYears?: number;
  learnerName?: string;
  bestScores?: Record<string, number>;
  onGameComplete?: (game: MiniGameId, wordsCount: number) => void;
}

export function MiniGameHub({
  items,
  messages,
  learningLocale,
  isVi,
  audioSpeed,
  voiceProfile,
  accent,
  preschoolAssist = true,
  learnerAgeYears,
  learnerName,
  bestScores,
  onGameComplete,
}: MiniGameHubProps) {
  const [activeGame, setActiveGame] = useState<MiniGameId | null>(null);
  const [category, setCategory] = useState<MiniGameCategory>('all');
  const t = messages.games;

  const effectiveAge =
    typeof learnerAgeYears === 'number' && learnerAgeYears > 0
      ? learnerAgeYears
      : preschoolAssist
        ? 4
        : 10;

  const games: Array<{
    id: MiniGameId;
    title: string;
    description: string;
    icon: typeof Gamepad2;
    available: boolean;
    category: Exclude<MiniGameCategory, 'all' | 'recommended'>;
    skillLabel: string;
    minAge: number;
    maxAge: number;
    ageRange: string;
    fullBleed?: boolean;
    featuredNew?: boolean;
  }> = [
    {
      id: 'connect',
      title: t.connectTitle,
      description: t.connectDesc,
      icon: Link2,
      available: items.length >= 2,
      category: 'interactive',
      skillLabel: isVi ? 'Kéo dây nối cặp' : 'Wire matching',
      minAge: 3,
      maxAge: 14,
      ageRange: isVi ? '3–14 tuổi' : 'Ages 3–14',
      fullBleed: true,
      featuredNew: true,
    },
    {
      id: 'catch',
      title: t.catchTitle,
      description: t.catchDesc,
      icon: Sparkles,
      available: items.length >= 2,
      category: 'interactive',
      skillLabel: isVi ? 'Hành động hứng từ' : 'Arcade catcher',
      minAge: 3,
      maxAge: 15,
      ageRange: isVi ? '3–15 tuổi' : 'Ages 3–15',
      fullBleed: true,
      featuredNew: true,
    },
    {
      id: 'blocks3d',
      title: t.blocks3dTitle,
      description: t.blocks3dDesc,
      icon: Box,
      available: items.length >= 2,
      category: 'interactive',
      skillLabel: isVi ? 'Không gian 3D' : '3D exploration',
      minAge: 3,
      maxAge: 18,
      ageRange: isVi ? '3–18 tuổi' : 'Ages 3–18',
      fullBleed: true,
      featuredNew: true,
    },
    {
      id: 'coplay',
      title: isVi ? 'Chơi cùng con (2 người)' : 'Family Co-Play (2 Players)',
      description: isVi
        ? 'Bố mẹ & bé chơi luân phiên hoặc đua tốc độ chia đôi màn hình ngay trên 1 thiết bị.'
        : 'Parent & child play turn-by-turn or race side-by-side on one shared device.',
      icon: Users,
      available: items.length >= 2,
      category: 'interactive',
      skillLabel: isVi ? '2 người trên 1 máy' : '2P Family Mode',
      minAge: 3,
      maxAge: 18,
      ageRange: isVi ? '3–18 tuổi' : 'Ages 3–18',
      fullBleed: true,
      featuredNew: true,
    },
    {
      id: 'memory',
      title: t.memoryTitle,
      description: t.memoryDesc,
      icon: Layers,
      available: items.length >= 2,
      category: 'visual',
      skillLabel: isVi ? 'Lật thẻ ghi nhớ' : 'Visual memory',
      minAge: 3,
      maxAge: 11,
      ageRange: isVi ? '3–11 tuổi' : 'Ages 3–11',
    },
    {
      id: 'truefalse',
      title: t.trueFalseTitle,
      description: t.trueFalseDesc,
      icon: Zap,
      available: items.length >= 2,
      category: 'visual',
      skillLabel: isVi ? 'Phản xạ Đúng/Sai' : 'Rapid reflex',
      minAge: 3,
      maxAge: 18,
      ageRange: isVi ? '3–18 tuổi' : 'Ages 3–18',
    },
    {
      id: 'listen',
      title: t.listenTitle,
      description: t.listenDesc,
      icon: Ear,
      available: items.length >= 3,
      category: 'listening',
      skillLabel: isVi ? 'Luyện tai không gợi ý' : 'Pure listening',
      minAge: 4,
      maxAge: 18,
      ageRange: isVi ? '4–18 tuổi' : 'Ages 4–18',
    },
    {
      id: 'dictation',
      title: t.dictationTitle,
      description: t.dictationDesc,
      icon: Headphones,
      available: items.length >= 1,
      category: 'listening',
      skillLabel: isVi ? 'Nghe chép chính tả' : 'Dictation',
      minAge: 8,
      maxAge: 18,
      ageRange: isVi ? '8–18 tuổi' : 'Ages 8–18',
    },
    {
      id: 'word',
      title: t.spellTitle,
      description: t.spellDesc,
      icon: SpellCheck,
      available: items.length >= 2,
      category: 'spelling',
      skillLabel: isVi ? 'Ghép chữ cái' : 'Spelling tiles',
      minAge: 5,
      maxAge: 14,
      ageRange: isVi ? '5–14 tuổi' : 'Ages 5–14',
    },
    {
      id: 'guess',
      title: t.guessTitle,
      description: t.guessDesc,
      icon: Puzzle,
      available: items.length >= 1,
      category: 'spelling',
      skillLabel: isVi ? 'Đoán chữ bí ẩn' : 'Letter puzzle',
      minAge: 6,
      maxAge: 18,
      ageRange: isVi ? '6–18 tuổi' : 'Ages 6–18',
    },
    {
      id: 'wordsearch',
      title: t.wordSearchTitle,
      description: t.wordSearchDesc,
      icon: Grid3X3,
      available: items.length >= 2,
      category: 'spelling',
      skillLabel: isVi ? 'Săn từ trên bảng' : 'Word search',
      minAge: 6,
      maxAge: 18,
      ageRange: isVi ? '6–18 tuổi' : 'Ages 6–18',
    },
    {
      id: 'crossword',
      title: t.crosswordTitle,
      description: t.crosswordDesc,
      icon: Hash,
      available: items.length >= 2,
      category: 'spelling',
      skillLabel: isVi ? 'Ô chữ giao nhau' : 'Crossword',
      minAge: 6,
      maxAge: 18,
      ageRange: isVi ? '6–18 tuổi' : 'Ages 6–18',
    },
    {
      id: 'fillblank',
      title: t.clozeTitle,
      description: t.clozeDesc,
      icon: BookOpenCheck,
      available: items.length >= 2,
      category: 'context',
      skillLabel: isVi ? 'Điền từ ngữ cảnh' : 'Context cloze',
      minAge: 7,
      maxAge: 18,
      ageRange: isVi ? '7–18 tuổi' : 'Ages 7–18',
    },
    {
      id: 'sentence',
      title: t.sentenceTitle,
      description: t.sentenceDesc,
      icon: ListOrdered,
      available: items.length >= 1,
      category: 'context',
      skillLabel: isVi ? 'Xếp cấu trúc câu' : 'Sentence order',
      minAge: 7,
      maxAge: 18,
      ageRange: isVi ? '7–18 tuổi' : 'Ages 7–18',
    },
    {
      id: 'mistake',
      title: t.mistakeTitle,
      description: t.mistakeDesc,
      icon: FileSearch,
      available: items.length >= 2,
      category: 'context',
      skillLabel: isVi ? 'Bắt lỗi & sửa câu' : 'Error spotting',
      minAge: 9,
      maxAge: 18,
      ageRange: isVi ? '9–18 tuổi' : 'Ages 9–18',
    },
  ];

  const ageMatchedGames = games.filter(
    (game) => effectiveAge >= game.minAge && effectiveAge <= game.maxAge
  );

  const categories: Array<{ id: MiniGameCategory; label: string }> = [
    { id: 'all', label: isVi ? `Tất cả (${games.length})` : `All (${games.length})` },
    {
      id: 'recommended',
      label: isVi
        ? `Phù hợp ${effectiveAge} tuổi (${ageMatchedGames.length})`
        : `Age ${effectiveAge} picks (${ageMatchedGames.length})`,
    },
    { id: 'interactive', label: isVi ? 'Tương tác & 3D' : 'Interactive & 3D' },
    { id: 'visual', label: isVi ? 'Hình ảnh & Phản xạ' : 'Visual & Reflex' },
    { id: 'listening', label: isVi ? 'Nghe hiểu' : 'Listening' },
    { id: 'spelling', label: isVi ? 'Chính tả & Ô chữ' : 'Spelling & Grid' },
    { id: 'context', label: isVi ? 'Ngữ cảnh & Câu' : 'Context & Grammar' },
  ];

  const visibleGames =
    category === 'all'
      ? games
      : category === 'recommended'
        ? ageMatchedGames.length > 0
          ? ageMatchedGames
          : games
        : games.filter((game) => game.category === category);

  const activeGameMeta = games.find((game) => game.id === activeGame) ?? null;

  const handleBack = () => {
    stopSpeaking();
    setActiveGame(null);
  };

  if (activeGame && activeGameMeta) {
    return (
      <GameStageOverlay
        title={activeGameMeta.title}
        backLabel={t.backToGames}
        fullscreenEnterLabel={t.fullscreenEnter}
        fullscreenExitLabel={t.fullscreenExit}
        focusStageLabel={t.focusStage}
        inlineStageLabel={t.inlineStage}
        fullBleed={activeGameMeta.fullBleed}
        onClose={handleBack}
      >
        {activeGame === 'connect' && (
          <WordImageConnectActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            onComplete={(matchedCount) =>
              onGameComplete?.('connect', Math.max(1, matchedCount))
            }
          />
        )}

        {activeGame === 'catch' && (
          <WordCatcherActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            preschoolAssist={preschoolAssist}
            onComplete={(caughtCount) =>
              onGameComplete?.('catch', Math.max(1, caughtCount))
            }
          />
        )}

        {activeGame === 'blocks3d' && (
          <WordBlocks3DActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            preschoolAssist={preschoolAssist}
            onComplete={(solvedCount) =>
              onGameComplete?.('blocks3d', Math.max(1, solvedCount))
            }
          />
        )}

        {activeGame === 'coplay' && (
          <FamilyCoPlayActivity
            items={items}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            learnerName={learnerName}
            onComplete={(wordsPracticed) =>
              onGameComplete?.('coplay', Math.max(1, wordsPracticed))
            }
          />
        )}

        {activeGame === 'memory' && (
          <MemoryMatchActivity
            items={items}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            preschoolAssist={preschoolAssist}
            onComplete={() => onGameComplete?.('memory', items.length)}
          />
        )}

        {activeGame === 'truefalse' && (
          <TrueFalseBlitzActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            onComplete={(correctAnswers) =>
              onGameComplete?.('truefalse', Math.max(1, correctAnswers))
            }
          />
        )}

        {activeGame === 'word' && (
          <WordBuilderActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            onComplete={(wordsSolved) =>
              onGameComplete?.('word', Math.max(1, wordsSolved))
            }
          />
        )}

        {activeGame === 'crossword' && (
          <MiniCrosswordActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            onComplete={(wordsSolved) =>
              onGameComplete?.('crossword', Math.max(1, wordsSolved))
            }
          />
        )}

        {activeGame === 'wordsearch' && (
          <WordSearchActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            preschoolAssist={preschoolAssist}
            onComplete={(wordsFound) =>
              onGameComplete?.('wordsearch', Math.max(1, wordsFound))
            }
          />
        )}

        {activeGame === 'listen' && (
          <ListenPickActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            onComplete={(correctAnswers) =>
              onGameComplete?.('listen', Math.max(1, correctAnswers))
            }
          />
        )}

        {activeGame === 'guess' && (
          <WordGuessActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            onComplete={(wordsSolved) =>
              onGameComplete?.('guess', Math.max(1, wordsSolved))
            }
          />
        )}

        {activeGame === 'fillblank' && (
          <ContextClozeActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            onComplete={(sentencesSolved) =>
              onGameComplete?.('fillblank', Math.max(1, sentencesSolved))
            }
          />
        )}

        {activeGame === 'mistake' && (
          <SpotMistakeActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            onComplete={(sentencesFixed) =>
              onGameComplete?.('mistake', Math.max(1, sentencesFixed))
            }
          />
        )}

        {activeGame === 'sentence' && (
          <SentenceBuilderActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            onComplete={(sentencesSolved) =>
              onGameComplete?.('sentence', Math.max(1, sentencesSolved))
            }
          />
        )}

        {activeGame === 'dictation' && (
          <DictationPracticeActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            isVi={isVi}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            onComplete={(itemsSolved) =>
              onGameComplete?.('dictation', Math.max(1, itemsSolved))
            }
          />
        )}
      </GameStageOverlay>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-strong inline-flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-accent" aria-hidden="true" />
            {t.heading}
          </h3>
          <p className="text-sm text-muted leading-relaxed">{t.description}</p>
        </div>

        {/* Interactive skill & age filter bar */}
        <div
          role="group"
          aria-label={isVi ? 'Lọc trò chơi theo kỹ năng' : 'Filter games by skill'}
          className="flex items-center gap-1 p-1 rounded-xl surface-muted-strong max-w-full overflow-x-auto no-scrollbar sm:flex-wrap"
        >
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'glass-strong text-strong shadow-soft'
                    : 'text-muted hover:text-strong'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {visibleGames.map((game) => {
          const Icon = game.icon;
          const best = bestScores?.[game.id] ?? 0;
          return (
            <button
              key={game.id}
              type="button"
              disabled={!game.available}
              onClick={() => setActiveGame(game.id)}
              aria-label={`${t.play}: ${game.title}`}
              className={`group text-left rounded-2xl border border-hairline glass p-4 space-y-3 transition-colors ${
                game.available
                  ? 'hover:border-accent hover:bg-accent-soft cursor-pointer'
                  : 'opacity-50 cursor-default'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex items-center gap-2 text-[11px] font-semibold">
                  {best > 0 ? (
                    <span className="inline-flex items-center gap-1 text-warning tabular-nums">
                      <Trophy className="w-3 h-3" aria-hidden="true" />
                      {isVi ? `Kỷ lục ${best}` : `Best ${best}`}
                    </span>
                  ) : game.featuredNew ? (
                    <span className="text-accent font-semibold">
                      {isVi ? 'Mới' : 'New'}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1 text-subtle group-hover:text-accent whitespace-nowrap shrink-0">
                    <Play className="w-3 h-3" aria-hidden="true" />
                    {t.play}
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-strong">{game.title}</p>
                <p className="text-[11px] text-subtle flex items-center gap-1.5">
                  <span>{game.skillLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{game.ageRange}</span>
                </p>
                <p className="text-xs text-muted leading-relaxed pt-0.5">
                  {game.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {items.length < 2 && (
        <p className="text-xs text-subtle">{t.needMoreWords}</p>
      )}
    </div>
  );
}
