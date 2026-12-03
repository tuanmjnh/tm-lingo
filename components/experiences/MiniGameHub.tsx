'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  BookOpenCheck,
  Ear,
  Gamepad2,
  Grid3X3,
  Headphones,
  Layers,
  ListOrdered,
  Play,
  Puzzle,
  SpellCheck,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import dynamic from 'next/dynamic';
import { stopSpeaking } from '@/lib/audio/speechPlayer';
import type { MemoryPairItem } from '@/components/experiences/renderers/MemoryMatchActivity';
import { ModuleLoadingFallback } from '@/components/tm-ui/ModuleLoadingFallback';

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
const PictureSprintActivity = dynamic(
  () =>
    import('@/components/experiences/renderers/PictureSprintActivity').then(
      (m) => m.PictureSprintActivity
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

export type MiniGameId =
  | 'memory'
  | 'truefalse'
  | 'word'
  | 'wordsearch'
  | 'sprint'
  | 'listen'
  | 'guess'
  | 'fillblank'
  | 'sentence'
  | 'dictation';

export type MiniGameCategory =
  | 'all'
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
  bestScores,
  onGameComplete,
}: MiniGameHubProps) {
  const [activeGame, setActiveGame] = useState<MiniGameId | null>(null);
  const [category, setCategory] = useState<MiniGameCategory>('all');
  const t = messages.games;

  const games: Array<{
    id: MiniGameId;
    title: string;
    description: string;
    icon: typeof Gamepad2;
    available: boolean;
    category: Exclude<MiniGameCategory, 'all'>;
    skillLabel: string;
    ageRange: string;
  }> = [
    {
      id: 'memory',
      title: t.memoryTitle,
      description: t.memoryDesc,
      icon: Layers,
      available: items.length >= 2,
      category: 'visual',
      skillLabel: isVi ? 'Ghi nhớ hình' : 'Visual memory',
      ageRange: isVi ? '3–11 tuổi' : 'Ages 3–11',
    },
    {
      id: 'truefalse',
      title: t.trueFalseTitle,
      description: t.trueFalseDesc,
      icon: Zap,
      available: items.length >= 2,
      category: 'visual',
      skillLabel: isVi ? 'Phản xạ hình & từ' : 'Rapid reflex',
      ageRange: isVi ? '3–18 tuổi' : 'Ages 3–18',
    },
    {
      id: 'sprint',
      title: t.sprintTitle,
      description: t.sprintDesc,
      icon: Timer,
      available: items.length >= 3,
      category: 'listening',
      skillLabel: isVi ? 'Nghe & phản xạ' : 'Listening speed',
      ageRange: isVi ? '3–14 tuổi' : 'Ages 3–14',
    },
    {
      id: 'listen',
      title: t.listenTitle,
      description: t.listenDesc,
      icon: Ear,
      available: items.length >= 3,
      category: 'listening',
      skillLabel: isVi ? 'Luyện nghe' : 'Listening',
      ageRange: isVi ? '4–18 tuổi' : 'Ages 4–18',
    },
    {
      id: 'word',
      title: t.spellTitle,
      description: t.spellDesc,
      icon: SpellCheck,
      available: items.length >= 2,
      category: 'spelling',
      skillLabel: isVi ? 'Đánh vần' : 'Spelling',
      ageRange: isVi ? '5–14 tuổi' : 'Ages 5–14',
    },
    {
      id: 'wordsearch',
      title: t.wordSearchTitle,
      description: t.wordSearchDesc,
      icon: Grid3X3,
      available: items.length >= 2,
      category: 'spelling',
      skillLabel: isVi ? 'Ô chữ mặt chữ' : 'Word search',
      ageRange: isVi ? '6–18 tuổi' : 'Ages 6–18',
    },
    {
      id: 'guess',
      title: t.guessTitle,
      description: t.guessDesc,
      icon: Puzzle,
      available: items.length >= 1,
      category: 'spelling',
      skillLabel: isVi ? 'Đoán chữ' : 'Letter puzzle',
      ageRange: isVi ? '6–18 tuổi' : 'Ages 6–18',
    },
    {
      id: 'fillblank',
      title: t.clozeTitle,
      description: t.clozeDesc,
      icon: BookOpenCheck,
      available: items.length >= 2,
      category: 'context',
      skillLabel: isVi ? 'Ngữ cảnh câu' : 'Context cloze',
      ageRange: isVi ? '7–18 tuổi' : 'Ages 7–18',
    },
    {
      id: 'sentence',
      title: t.sentenceTitle,
      description: t.sentenceDesc,
      icon: ListOrdered,
      available: items.length >= 1,
      category: 'context',
      skillLabel: isVi ? 'Cấu trúc câu' : 'Sentence order',
      ageRange: isVi ? '7–18 tuổi' : 'Ages 7–18',
    },
    {
      id: 'dictation',
      title: t.dictationTitle,
      description: t.dictationDesc,
      icon: Headphones,
      available: items.length >= 1,
      category: 'listening',
      skillLabel: isVi ? 'Nghe chép' : 'Dictation',
      ageRange: isVi ? '8–18 tuổi' : 'Ages 8–18',
    },
  ];

  const categories: Array<{ id: MiniGameCategory; label: string }> = [
    { id: 'all', label: isVi ? `Tất cả (${games.length})` : `All (${games.length})` },
    { id: 'visual', label: isVi ? 'Hình ảnh & Phản xạ' : 'Visual & Reflex' },
    { id: 'listening', label: isVi ? 'Nghe hiểu' : 'Listening' },
    { id: 'spelling', label: isVi ? 'Chính tả & Ô chữ' : 'Spelling & Grid' },
    { id: 'context', label: isVi ? 'Ngữ cảnh & Câu' : 'Context & Grammar' },
  ];

  const visibleGames =
    category === 'all'
      ? games
      : games.filter((game) => game.category === category);

  const activeGameMeta = games.find((game) => game.id === activeGame) ?? null;

  const handleBack = () => {
    stopSpeaking();
    setActiveGame(null);
  };

  if (activeGame && activeGameMeta) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl border border-hairline surface-base text-xs font-semibold text-muted hover:bg-surface cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.backToGames}</span>
          </button>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-subtle">
            <Gamepad2 className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            {activeGameMeta.title}
          </p>
        </div>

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

        {activeGame === 'sprint' && (
          <PictureSprintActivity
            items={items}
            messages={messages}
            learningLocale={learningLocale}
            audioSpeed={audioSpeed}
            voiceProfile={voiceProfile}
            accent={accent}
            onComplete={(correctAnswers) =>
              onGameComplete?.('sprint', Math.max(1, correctAnswers))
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
      </div>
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

        {/* Interactive skill filter bar */}
        <div
          role="group"
          aria-label={isVi ? 'Lọc trò chơi theo kỹ năng' : 'Filter games by skill'}
          className="flex flex-wrap items-center gap-1 p-1 rounded-xl surface-muted-strong"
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
                  {best > 0 && (
                    <span className="inline-flex items-center gap-1 text-warning tabular-nums">
                      <Trophy className="w-3 h-3" aria-hidden="true" />
                      {isVi ? `Kỷ lục ${best}` : `Best ${best}`}
                    </span>
                  )}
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
