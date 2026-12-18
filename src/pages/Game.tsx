import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, Play, RotateCcw } from 'lucide-react';
import { GameCanvas } from '../components/GameCanvas';
import { GameOverScreen } from '../components/GameOverScreen';
import { ScoreBoard } from '../components/ScoreBoard';
import { TypingInput } from '../components/TypingInput';
import { MODE_MAP } from '../games/type-or-die/config/constants';
import type {
  Difficulty,
  GameMode,
  GameState,
  HudSnapshot,
  RoundResult,
  ThemeId,
} from '../games/type-or-die/config/types';
import { TypeOrDieEngine } from '../games/type-or-die/engine/gameEngine';

interface GameProps {
  mode: GameMode;
  difficulty: Difficulty;
  themeId: ThemeId;
  onRoundFinished: (snapshot: HudSnapshot) => RoundResult;
  onGoHome: () => void;
}

export function Game({
  mode,
  difficulty,
  themeId,
  onRoundFinished,
  onGoHome,
}: GameProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const engineRef = useRef<TypeOrDieEngine | null>(null);
  const onRoundFinishedRef = useRef(onRoundFinished);
  onRoundFinishedRef.current = onRoundFinished;

  const [gameState, setGameState] = useState<GameState>('PLAYING');
  const [typedValue, setTypedValue] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    score: 0,
    lives: MODE_MAP[mode].startingLives,
    maxLives: MODE_MAP[mode].maxLives,
    combo: 0,
    highestCombo: 0,
    multiplier: 1,
    wordsCompleted: 0,
    wordsMissed: 0,
    correctChars: 0,
    incorrectChars: 0,
    wpm: 0,
    accuracy: 100,
    elapsedSeconds: 0,
    timeRemaining: MODE_MAP[mode].timeLimitSeconds,
    wave: 1,
    bossActive: false,
    bossName: null,
    bossHp: 0,
    bossMaxHp: 0,
    bossesDefeated: 0,
    activeWordText: null,
    activeTyped: '',
    hasError: false,
    muted: false,
    rewardedLifeUsed: false,
    streakBanner: null,
  }));

  const focusInput = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    // Focus gently without disruptive scrolling on desktop; mobile can tap directly
    try {
      el.focus({ preventScroll: true });
    } catch {
      el.focus();
    }
  }, []);

  // Create engine once per mount
  if (!engineRef.current) {
    engineRef.current = new TypeOrDieEngine({
      onHudUpdate: (snap) => setHud(snap),
      onGameOver: (snap) => {
        setGameState('GAME_OVER');
        const result = onRoundFinishedRef.current(snap);
        setRoundResult(result);
      },
      onInputSync: (value) => setTypedValue(value),
      onErrorPulse: () => setShakeKey((k) => k + 1),
    });
  }

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setTheme(themeId);
  }, [themeId]);

  // Auto-focus typing input on game start (desktop & tablets)
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setTheme(themeId);
    setRoundResult(null);
    setGameState('PLAYING');
    engine.start(mode, difficulty);

    const isFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: fine)').matches;
    if (isFinePointer || (typeof window !== 'undefined' && window.innerWidth >= 640)) {
      window.setTimeout(focusInput, 60);
    }

    return () => {
      engine.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, difficulty]);

  // Pause automatically if tab is hidden so player never loses lives unfairly
  useEffect(() => {
    const onVisChange = () => {
      if (document.hidden && engineRef.current?.state === 'PLAYING') {
        engineRef.current.pause();
        setGameState('PAUSED');
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  const handleTogglePause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.state === 'PLAYING') {
      engine.pause();
      setGameState('PAUSED');
    } else if (engine.state === 'PAUSED') {
      engine.resume();
      setGameState('PLAYING');
      window.setTimeout(focusInput, 40);
    }
  }, [focusInput]);

  // Global keyboard handler:
  // - Escape toggles Pause
  // - Printable keys & Backspace work immediately on desktop even if input lost focus
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (gameState === 'PLAYING' || gameState === 'PAUSED')) {
        e.preventDefault();
        handleTogglePause();
        return;
      }

      if (gameState !== 'PLAYING') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const inputEl = inputRef.current;
      const isFocusedOnInput = document.activeElement === inputEl;
      if (isFocusedOnInput) return;

      // Ignore if typing inside another input/textarea
      const tag = (document.activeElement?.tagName ?? '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const engine = engineRef.current;
      if (!engine) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        focusInput();
        const cur = engine.getActiveTyped();
        engine.handleInput(cur.slice(0, -1));
      } else if (e.key.length === 1) {
        e.preventDefault();
        focusInput();
        engine.appendText(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, handleTogglePause, focusInput]);

  const handleRestart = () => {
    const engine = engineRef.current;
    if (!engine) return;
    setRoundResult(null);
    setGameState('PLAYING');
    engine.start(mode, difficulty);
    window.setTimeout(focusInput, 40);
  };

  const handleGrantExtraLife = () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.grantRewardedExtraLife()) {
      setRoundResult(null);
      setGameState('PLAYING');
      window.setTimeout(focusInput, 40);
    }
  };

  const handleInputChange = (val: string) => {
    engineRef.current?.handleInput(val);
  };

  const handleSelectWord = useCallback(
    (wordId: number) => {
      engineRef.current?.selectWordById(wordId);
      focusInput();
    },
    [focusInput],
  );

  const usesLives = MODE_MAP[mode].usesLives;

  return (
    <div
      className="relative mx-auto w-full max-w-[1240px] overflow-hidden rounded-lg border shadow-sm"
      style={{
        backgroundColor: 'var(--tod-surface)',
        borderColor: 'var(--tod-border)',
      }}
    >
      <ScoreBoard
        hud={hud}
        usesLives={usesLives}
        isPaused={gameState === 'PAUSED'}
        onTogglePause={handleTogglePause}
      />

      {/* Streak / Boss transient notice bar */}
      {hud.streakBanner && gameState === 'PLAYING' && (
        <div
          className="pointer-events-none absolute left-1/2 top-16 z-10 -translate-x-1/2 rounded-md border px-3.5 py-1 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--tod-surface-elevated)',
            borderColor: 'var(--tod-warn)',
            color: 'var(--tod-warn)',
          }}
        >
          {hud.streakBanner}
        </div>
      )}

      {engineRef.current && (
        <GameCanvas
          engine={engineRef.current}
          onFocusInput={focusInput}
          onSelectWord={handleSelectWord}
        />
      )}

      <TypingInput
        inputRef={inputRef}
        value={typedValue}
        activeWordText={hud.activeWordText}
        hasError={hud.hasError}
        shakeKey={shakeKey}
        disabled={gameState !== 'PLAYING'}
        onChange={handleInputChange}
        onQuickRestart={handleRestart}
      />

      {/* Pause Overlay */}
      {gameState === 'PAUSED' && (
        <div
          className="absolute inset-0 z-20 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(9, 13, 19, 0.78)' }}
        >
          <div
            className="w-full max-w-xs rounded-lg border p-6 text-center shadow-xl"
            style={{
              backgroundColor: 'var(--tod-surface)',
              borderColor: 'var(--tod-border)',
              color: 'var(--tod-text)',
            }}
          >
            <h2 className="font-display text-3xl font-extrabold tracking-tight">Paused</h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--tod-text-muted)' }}>
              Press Escape or Resume to jump back in.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--tod-accent)',
                  color: 'var(--tod-accent-ink)',
                }}
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="flex items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--tod-surface-elevated)',
                  borderColor: 'var(--tod-border)',
                  color: 'var(--tod-text)',
                }}
              >
                <RotateCcw className="h-4 w-4" />
                <span>Restart</span>
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="flex items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--tod-bg)',
                  borderColor: 'var(--tod-border)',
                  color: 'var(--tod-text-muted)',
                }}
              >
                <Home className="h-4 w-4" />
                <span>Home</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Dashboard */}
      {gameState === 'GAME_OVER' && roundResult && (
        <GameOverScreen
          result={roundResult}
          onRestart={handleRestart}
          onGoHome={onGoHome}
          onGrantExtraLife={handleGrantExtraLife}
        />
      )}
    </div>
  );
}
