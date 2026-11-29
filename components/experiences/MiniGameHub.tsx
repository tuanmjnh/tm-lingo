'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Ear,
  Gamepad2,
  Layers,
  Play,
  Puzzle,
  SpellCheck,
  Timer,
} from 'lucide-react';
import type { VoiceProfile } from '@/packages/contracts/types';
import type { UiMessages } from '@/lib/i18n/messages';
import { stopSpeaking } from '@/lib/audio/speechPlayer';
import {
  MemoryMatchActivity,
  type MemoryPairItem,
} from '@/components/experiences/renderers/MemoryMatchActivity';
import { WordBuilderActivity } from '@/components/experiences/renderers/WordBuilderActivity';
import { PictureSprintActivity } from '@/components/experiences/renderers/PictureSprintActivity';
import { ListenPickActivity } from '@/components/experiences/renderers/ListenPickActivity';
import { WordGuessActivity } from '@/components/experiences/renderers/WordGuessActivity';

export type MiniGameId = 'memory' | 'word' | 'sprint' | 'listen' | 'guess';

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
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-subtle group-hover:text-accent">
                  <Play className="w-3 h-3" aria-hidden="true" />
                  {t.play}
                </span>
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
