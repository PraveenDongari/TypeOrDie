import { useCallback, useEffect, useRef, useState } from 'react';
import { AdSlot } from './components/AdSlot';
import { Header } from './components/Header';
import { InstructionsModal } from './components/InstructionsModal';
import { StatsModal } from './components/StatsModal';
import type {
  Difficulty,
  GameMode,
  HudSnapshot,
  PlayerProgress,
  RoundResult,
  ThemeId,
} from './games/type-or-die/config/types';
import { audioEngine } from './games/type-or-die/engine/audioEngine';
import { Game } from './pages/Game';
import { Home } from './pages/Home';
import { recordRoundResult } from './services/statisticsService';
import {
  applyThemeToDocument,
  loadProgress,
  saveProgress,
} from './services/storageService';

type View = 'home' | 'game';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;
  const [view, setView] = useState<View>('home');
  const [showStats, setShowStats] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // Apply persisted theme & audio preference immediately on mount/change
  useEffect(() => {
    applyThemeToDocument(progress.selectedTheme);
  }, [progress.selectedTheme]);

  useEffect(() => {
    audioEngine.setMuted(progress.muted);
  }, [progress.muted]);

  const updateProgress = useCallback((updater: (prev: PlayerProgress) => PlayerProgress) => {
    const next = updater(progressRef.current);
    progressRef.current = next;
    saveProgress(next);
    setProgress(next);
  }, []);

  const handleToggleMute = () => {
    updateProgress((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const handleSelectMode = (mode: GameMode) => {
    updateProgress((prev) => ({ ...prev, selectedMode: mode }));
  };

  const handleSelectDifficulty = (difficulty: Difficulty) => {
    updateProgress((prev) => ({ ...prev, selectedDifficulty: difficulty }));
  };

  const handleSelectTheme = (themeId: ThemeId) => {
    updateProgress((prev) =>
      prev.unlockedThemes.includes(themeId)
        ? { ...prev, selectedTheme: themeId }
        : prev,
    );
  };

  const handleRoundFinished = useCallback(
    (snapshot: HudSnapshot): RoundResult => {
      const prev = progressRef.current;
      const { updatedProgress, result } = recordRoundResult(prev, {
        mode: prev.selectedMode,
        difficulty: prev.selectedDifficulty,
        score: snapshot.score,
        wpm: snapshot.wpm,
        accuracy: snapshot.accuracy,
        correctChars: snapshot.correctChars,
        incorrectChars: snapshot.incorrectChars,
        wordsCompleted: snapshot.wordsCompleted,
        wordsMissed: snapshot.wordsMissed,
        longestCombo: snapshot.highestCombo,
        elapsedSeconds: snapshot.elapsedSeconds,
        bossesDefeated: snapshot.bossesDefeated,
        rewardedLifeUsed: snapshot.rewardedLifeUsed,
      });
      progressRef.current = updatedProgress;
      setProgress(updatedProgress);
      return result;
    },
    [],
  );

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{
        backgroundColor: 'var(--tod-bg)',
        color: 'var(--tod-text)',
      }}
    >
      <Header
        muted={progress.muted}
        onToggleMute={handleToggleMute}
        onOpenStats={() => setShowStats(true)}
        onOpenHelp={() => setShowHelp(true)}
        onGoHome={() => setView('home')}
        inGame={view === 'game'}
      />

      {/* Fixed Banner Slot 1: Above Gameplay Area */}
      <AdSlot position="top" />

      {/* Primary Gameplay / Home Area */}
      <main className="flex flex-1 flex-col items-center justify-center px-3 py-3 sm:px-6 sm:py-4">
        {view === 'home' ? (
          <Home
            progress={progress}
            selectedMode={progress.selectedMode}
            selectedDifficulty={progress.selectedDifficulty}
            onSelectMode={handleSelectMode}
            onSelectDifficulty={handleSelectDifficulty}
            onSelectTheme={handleSelectTheme}
            onStartGame={() => setView('game')}
          />
        ) : (
          <Game
            mode={progress.selectedMode}
            difficulty={progress.selectedDifficulty}
            themeId={progress.selectedTheme}
            onRoundFinished={handleRoundFinished}
            onGoHome={() => setView('home')}
          />
        )}
      </main>

      {/* Fixed Banner Slot 2: Below Gameplay Area */}
      <AdSlot position="bottom" />

      <footer
        className="w-full py-2 text-center text-[11px]"
        style={{ color: 'var(--tod-text-muted)' }}
      >
        Progress saved locally · No account required
      </footer>

      {showStats && (
        <StatsModal
          progress={progress}
          onSelectTheme={handleSelectTheme}
          onClose={() => setShowStats(false)}
        />
      )}

      {showHelp && <InstructionsModal onClose={() => setShowHelp(false)} />}
    </div>
  );
}
