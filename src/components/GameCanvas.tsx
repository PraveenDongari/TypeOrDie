import { useEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { DANGER_ZONE_HEIGHT } from '../games/type-or-die/config/constants';
import type { FallingWord } from '../games/type-or-die/config/types';
import type { TypeOrDieEngine } from '../games/type-or-die/engine/gameEngine';

interface WordHitBox {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface GameCanvasProps {
  engine: TypeOrDieEngine;
  onFocusInput: () => void;
  onSelectWord: (wordId: number) => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [text];
}

export function GameCanvas({ engine, onFocusInput, onSelectWord }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hitBoxesRef = useRef<WordHitBox[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth;
    let height = container.clientHeight;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(260, Math.floor(rect.width));
      height = Math.max(280, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.setViewport(width, height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;

    const drawBoss = (word: FallingWord, typed: string, isLocked: boolean, hasError: boolean) => {
      const theme = engine.theme;
      const boxMaxWidth = Math.min(width - 40, 660);
      const fontSize = width < 520 ? 16 : 20;
      ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;

      const lines = wrapText(ctx, word.text, boxMaxWidth - 40);
      const lineHeight = fontSize * 1.48;
      const padX = 24;
      const headerHeight = 36;
      const padBottom = 20;
      const boxHeight = headerHeight + lines.length * lineHeight + padBottom;
      const boxX = (width - boxMaxWidth) / 2;
      const boxY = Math.max(12, word.y - boxHeight / 2);

      hitBoxesRef.current.push({
        id: word.id,
        x: boxX,
        y: boxY,
        w: boxMaxWidth,
        h: boxHeight,
      });

      // Boss outer container
      ctx.fillStyle = word.hitFlash && word.hitFlash > 0 ? theme.accent : theme.wordBg;
      drawRoundedRect(ctx, boxX, boxY, boxMaxWidth, boxHeight, 8);
      ctx.fill();

      ctx.lineWidth = isLocked ? 2 : 1.5;
      ctx.strokeStyle =
        hasError && isLocked
          ? theme.danger
          : isLocked
            ? theme.warn
            : theme.accent;
      ctx.stroke();

      // Boss header & shield bar
      ctx.font = `700 12px "DM Sans", system-ui, sans-serif`;
      ctx.fillStyle = theme.accent;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`BOSS · ${word.bossName ?? 'GUARDIAN'}`, boxX + padX, boxY + 18);

      const maxHp = word.bossMaxHp ?? 1;
      const hp = word.bossHp ?? 1;
      const segW = 24;
      const segGap = 4;
      const totalSegW = maxHp * segW + (maxHp - 1) * segGap;
      const segStartX = boxX + boxMaxWidth - padX - totalSegW;
      for (let i = 0; i < maxHp; i++) {
        ctx.fillStyle = i < hp ? theme.accent : theme.border;
        drawRoundedRect(ctx, segStartX + i * (segW + segGap), boxY + 13, segW, 8, 2);
        ctx.fill();
      }

      // Draw wrapped phrase with char-by-char highlight
      ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textBaseline = 'middle';
      let globalCharIdx = 0;
      lines.forEach((line, lineIdx) => {
        const lineW = ctx.measureText(line).width;
        let cursorX = width / 2 - lineW / 2;
        const baselineY = boxY + headerHeight + 8 + lineIdx * lineHeight + lineHeight / 2 - 4;

        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          const chW = ctx.measureText(ch).width;
          if (isLocked && globalCharIdx < typed.length) {
            ctx.fillStyle = theme.good;
          } else if (isLocked && globalCharIdx === typed.length && hasError) {
            ctx.fillStyle = theme.danger;
          } else {
            ctx.fillStyle = theme.text;
          }
          ctx.textAlign = 'left';
          ctx.fillText(ch, cursorX, baselineY);
          cursorX += chW;
          globalCharIdx += 1;
        }
        // Account for space consumed by wrapping between lines
        if (lineIdx < lines.length - 1 && word.text[globalCharIdx] === ' ') {
          globalCharIdx += 1;
        }
      });
    };

    const drawWord = (word: FallingWord, typed: string, isLocked: boolean, hasError: boolean) => {
      const theme = engine.theme;
      const fontSize = width < 520 ? 16 : word.text.length > 11 ? 17 : 19;
      ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
      const textWidth = ctx.measureText(word.text).width;

      const prefixTag =
        word.kind === 'bonus' ? '2.5x · ' : word.kind === 'heart' ? '+1 ♥ · ' : '';
      ctx.font = `700 11px "DM Sans", system-ui, sans-serif`;
      const tagWidth = prefixTag ? ctx.measureText(prefixTag).width : 0;

      const padX = 16;
      const boxW = textWidth + tagWidth + padX * 2;
      const boxH = fontSize + 20;

      // Clamp box horizontally so words never clip off-screen
      const centerX = Math.max(boxW / 2 + 8, Math.min(width - boxW / 2 - 8, word.x * width));
      const boxX = centerX - boxW / 2;
      const boxY = word.y - boxH / 2;

      hitBoxesRef.current.push({
        id: word.id,
        x: boxX - 6,
        y: boxY - 6,
        w: boxW + 12,
        h: boxH + 12,
      });

      const dangerY = height - DANGER_ZONE_HEIGHT;
      const proximity = Math.max(0, Math.min(1, word.y / Math.max(1, dangerY)));

      let borderColor = theme.wordBorder;
      if (word.kind === 'bonus') borderColor = theme.warn;
      if (word.kind === 'heart') borderColor = '#f45b69';
      if (proximity > 0.78) borderColor = theme.danger;
      if (isLocked) borderColor = hasError ? theme.danger : theme.good;

      ctx.fillStyle = theme.wordBg;
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 6);
      ctx.fill();

      ctx.lineWidth = isLocked ? 2 : 1;
      ctx.strokeStyle = borderColor;
      ctx.stroke();

      let cursorX = boxX + padX;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      if (prefixTag) {
        ctx.font = `700 10px "DM Sans", system-ui, sans-serif`;
        ctx.fillStyle = word.kind === 'bonus' ? theme.warn : '#f45b69';
        ctx.fillText(prefixTag, cursorX, word.y + 0.5);
        cursorX += tagWidth;
      }

      ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
      if (isLocked && typed.length > 0) {
        const matched = word.text.slice(0, typed.length);
        const rest = word.text.slice(typed.length);
        ctx.fillStyle = theme.good;
        ctx.fillText(matched, cursorX, word.y);
        cursorX += ctx.measureText(matched).width;

        if (rest.length > 0) {
          if (hasError) {
            ctx.fillStyle = theme.danger;
            ctx.fillText(rest[0], cursorX, word.y);
            cursorX += ctx.measureText(rest[0]).width;
            ctx.fillStyle = theme.text;
            ctx.fillText(rest.slice(1), cursorX, word.y);
          } else {
            ctx.fillStyle = theme.text;
            ctx.fillText(rest, cursorX, word.y);
          }
        }
      } else {
        ctx.fillStyle = proximity > 0.8 ? theme.danger : theme.text;
        ctx.fillText(word.text, cursorX, word.y);
      }

      // Subtle target underline under locked word
      if (isLocked) {
        const pct = Math.min(1, typed.length / Math.max(1, word.text.length));
        ctx.fillStyle = hasError ? theme.danger : theme.good;
        ctx.fillRect(boxX + 4, boxY + boxH - 3, (boxW - 8) * Math.max(0.08, pct), 2);
      }
    };

    const render = () => {
      const theme = engine.theme;
      ctx.save();

      // Screen shake on impact
      if (engine.shakeTime > 0) {
        const sx = (Math.random() - 0.5) * 2 * engine.shakeIntensity;
        const sy = (Math.random() - 0.5) * 2 * engine.shakeIntensity;
        ctx.translate(sx, sy);
      }

      // Arena background
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, width, height);

      // Subtle tactical grid
      ctx.strokeStyle = theme.canvasGrid;
      ctx.lineWidth = 1;
      const gridStep = width < 520 ? 36 : 48;
      ctx.beginPath();
      for (let x = gridStep; x < width; x += gridStep) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height - DANGER_ZONE_HEIGHT);
      }
      for (let y = gridStep; y < height - DANGER_ZONE_HEIGHT; y += gridStep) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Danger zone
      const dangerY = height - DANGER_ZONE_HEIGHT;
      ctx.fillStyle = theme.dangerZone;
      ctx.fillRect(0, dangerY, width, DANGER_ZONE_HEIGHT);

      if (engine.dangerFlash > 0) {
        ctx.fillStyle = `rgba(229, 72, 77, ${Math.min(0.35, engine.dangerFlash * 0.35)})`;
        ctx.fillRect(0, dangerY - 24, width, DANGER_ZONE_HEIGHT + 24);
      }

      // Crisp danger threshold line
      ctx.strokeStyle = theme.danger;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(0, dangerY);
      ctx.lineTo(width, dangerY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = `600 11px "DM Sans", system-ui, sans-serif`;
      ctx.fillStyle = theme.danger;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DANGER ZONE', width / 2, dangerY + DANGER_ZONE_HEIGHT / 2);

      // Falling words
      hitBoxesRef.current = [];
      const locked = engine.getLockedWord();
      const typed = engine.getActiveTyped();
      const hasError = engine.hasErrorFlash();

      for (const word of engine.words) {
        const isLocked = locked?.id === word.id;
        if (word.kind === 'boss') {
          drawBoss(word, typed, isLocked, hasError);
        } else {
          drawWord(word, typed, isLocked, hasError);
        }
      }

      // Particles
      for (const p of engine.particles) {
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Floating score popups
      for (const ft of engine.floatingTexts) {
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.font = `700 ${Math.round(13 * ft.scale)}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.fillStyle = ft.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [engine]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) {
      onFocusInput();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    // Check newest/topmost drawn boxes last so overlapping words select the visually front one
    const boxes = hitBoxesRef.current;
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        onSelectWord(b.id);
        return;
      }
    }
    onFocusInput();
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      className="relative h-[420px] sm:h-[520px] lg:h-[600px] w-full select-none overflow-hidden cursor-text"
      style={{ backgroundColor: 'var(--tod-bg)' }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
