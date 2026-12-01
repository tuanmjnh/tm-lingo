'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Ear,
  Gamepad2,
  Headphones,
  Layers,
  ListOrdered,
  Play,
  Puzzle,
  SpellCheck,
  Timer,
  Trophy,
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

export type MiniGameId =
  | 'memory'
  | 'word'
  | 'sprint'
  | 'listen'
  | 'guess'
  | 'sentence'
  | 'dictation';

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
  const t = messages.games;

  const games: Array<{
    id: MiniGameId;
    title: string;
    description: string;
    icon: typeof Gamepad2;
    available: boolean;
  }> = [
    {
      id: 'memory',
      title: t.memoryTitle,
      description: t.memoryDesc,
      icon: Layers,
      available: items.length >= 2,
    },
    {
      id: 'word',
      title: t.spellTitle,
      description: t.spellDesc,
      icon: SpellCheck,
      available: items.length >= 2,
    },
    {
      id: 'sprint',
      title: t.sprintTitle,
      description: t.sprintDesc,
      icon: Timer,
      available: items.length >= 3,
    },
    {
      id: 'listen',
      title: t.listenTitle,
      description: t.listenDesc,
      icon: Ear,
      available: items.length >= 3,
    },
    {
      id: 'guess',
      title: t.guessTitle,
      description: t.guessDesc,
      icon: Puzzle,
      available: items.length >= 1,
    },
    {
      id: 'sentence',
      title: t.sentenceTitle,
      description: t.sentenceDesc,
      icon: ListOrdered,
      available: items.length >= 1,
    },
    {
      id: 'dictation',
      title: t.dictationTitle,
      description: t.dictationDesc,
      icon: Headphones,
      available: items.length >= 1,
    },
  ];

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
      <div className="space-y-1">
        <h3 className="text-lg font-bold text-strong inline-flex items-center gap-2">
          <Gamepad2 className="w-5 h-5 text-accent" aria-hidden="true" />
          {t.heading}
        </h3>
        <p className="text-sm text-muted leading-relaxed">{t.description}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {games.map((game) => {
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
                <div className="flex items-center gap-2">
                  {best > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-warning-soft text-warning text-[10px] font-semibold tabular-nums">
                      <Trophy className="w-3 h-3" aria-hidden="true" />
                      {isVi ? `Kỷ lục ${best}` : `Best ${best}`}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-subtle group-hover:text-accent">
                    <Play className="w-3 h-3" aria-hidden="true" />
                    {t.play}
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-strong">{game.title}</p>
                <p className="text-xs text-muted leading-relaxed">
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
