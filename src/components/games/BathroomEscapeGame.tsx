import { useState, useEffect, useCallback, useRef } from 'react';
import { PixelButton } from '../PixelButton';

interface Props {
  onComplete: (success: boolean) => void;
}

// ─── Map ──────────────────────────────────────────────────────────────────────
const COLS = 19;
const ROWS = 13;
const CELL = 36;
const CANDLE_COUNT = 3;

const RAW_MAP = [
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,1,1,1,0,1,1,1,1,0,1,1,1,1,0,1,1,1,0],
  [0,1,0,1,0,1,0,0,1,0,1,0,0,1,0,1,0,1,0],
  [0,1,0,1,1,1,0,0,1,1,1,0,0,1,1,1,0,1,0],
  [0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0],
  [0,1,1,1,1,1,0,1,1,1,1,1,0,1,1,1,1,1,0],
  [0,0,0,1,0,1,0,1,0,0,0,1,0,1,0,0,0,0,0],
  [0,1,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,1,0],
  [0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0],
  [0,1,0,1,1,1,0,1,1,1,1,1,0,1,1,1,0,1,0],
  [0,1,0,1,0,1,0,0,0,0,0,1,0,1,0,1,0,1,0],
  [0,1,1,1,0,1,1,1,1,1,1,1,1,1,0,1,1,1,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
];

const PLAYER_START    = { c: 1,  r: 1  };
const MIRROR_POS      = { c: 9,  r: 5  };
const EXIT_POS        = { c: 17, r: 11 };
const APPARITION_START = { c: 17, r: 1  };

const RESERVED = new Set([
  `${PLAYER_START.c},${PLAYER_START.r}`,
  `${MIRROR_POS.c},${MIRROR_POS.r}`,
  `${EXIT_POS.c},${EXIT_POS.r}`,
  `${APPARITION_START.c},${APPARITION_START.r}`,
]);

function isWalkable(c: number, r: number): boolean {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
  return RAW_MAP[r][c] === 1;
}

function randomCandles(): { c: number; r: number }[] {
  const pool: { c: number; r: number }[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (RAW_MAP[r][c] === 1 && !RESERVED.has(`${c},${r}`)) pool.push({ c, r });
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, CANDLE_COUNT);
}

// BFS: one step toward target
function bfsStep(fc: number, fr: number, tc: number, tr: number): { c: number; r: number } {
  if (fc === tc && fr === tr) return { c: fc, r: fr };
  const dirs = [{ dc: 0, dr: -1 }, { dc: 0, dr: 1 }, { dc: -1, dr: 0 }, { dc: 1, dr: 0 }];
  const visited = new Set<string>([`${fc},${fr}`]);
  const queue: Array<{ c: number; r: number; first: { c: number; r: number } }> = [];
  for (const d of dirs) {
    const nc = fc + d.dc, nr = fr + d.dr;
    if (isWalkable(nc, nr)) { visited.add(`${nc},${nr}`); queue.push({ c: nc, r: nr, first: { c: nc, r: nr } }); }
  }
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.c === tc && cur.r === tr) return cur.first;
    for (const d of dirs) {
      const nc = cur.c + d.dc, nr = cur.r + d.dr, key = `${nc},${nr}`;
      if (isWalkable(nc, nr) && !visited.has(key)) { visited.add(key); queue.push({ c: nc, r: nr, first: cur.first }); }
    }
  }
  return { c: fc, r: fr };
}

type Phase = 'START' | 'COLLECT' | 'RITUAL' | 'ESCAPE' | 'WIN' | 'LOSE';
type Pos = { c: number; r: number };

export function BathroomEscapeGame({ onComplete }: Props) {
  const [phase,      setPhase]      = useState<Phase>('START');
  const [player,     setPlayer]     = useState<Pos>(PLAYER_START);
  const [candlesLeft, setCandlesLeft] = useState<Pos[]>(() => randomCandles());
  const [apparition, setApparition] = useState<Pos>(APPARITION_START);
  const [exitOpen,   setExitOpen]   = useState(false);
  const [flash,      setFlash]      = useState(false);

  // Derived — no separate state to avoid double-counting
  const candlesHeld = CANDLE_COUNT - candlesLeft.length;

  const tickRef       = useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseRef      = useRef<Phase>('START');
  const playerRef     = useRef<Pos>(PLAYER_START);
  const apparitionRef = useRef<Pos>(APPARITION_START);
  const exitOpenRef   = useRef(false);

  useEffect(() => { phaseRef.current = phase; },          [phase]);
  useEffect(() => { playerRef.current = player; },        [player]);
  useEffect(() => { apparitionRef.current = apparition; }, [apparition]);
  useEffect(() => { exitOpenRef.current = exitOpen; },    [exitOpen]);

  // Apparition tick
  useEffect(() => {
    if (phase !== 'ESCAPE') { if (tickRef.current) clearInterval(tickRef.current); return; }
    tickRef.current = setInterval(() => {
      const p = playerRef.current, a = apparitionRef.current;
      const next = bfsStep(a.c, a.r, p.c, p.r);
      setApparition(next);
      if (next.c === p.c && next.r === p.r) { clearInterval(tickRef.current!); setPhase('LOSE'); }
    }, 220);
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [phase]);

  const tryMove = useCallback((dc: number, dr: number) => {
    if (phaseRef.current !== 'COLLECT' && phaseRef.current !== 'ESCAPE') return;
    setPlayer(prev => {
      const nc = prev.c + dc, nr = prev.r + dr;
      if (!isWalkable(nc, nr)) return prev;

      // Collect candle — pure filter, no side effects inside updater
      setCandlesLeft(cl => cl.filter(cc => !(cc.c === nc && cc.r === nr)));

      // Exit
      if (phaseRef.current === 'ESCAPE' && exitOpenRef.current && nc === EXIT_POS.c && nr === EXIT_POS.r) {
        if (tickRef.current) clearInterval(tickRef.current);
        setPhase('WIN');
      }

      return { c: nc, r: nr };
    });
  }, []);

  // Mirror trigger: all candles collected + player on mirror tile
  useEffect(() => {
    if (phase !== 'COLLECT') return;
    if (player.c !== MIRROR_POS.c || player.r !== MIRROR_POS.r) return;
    if (candlesLeft.length > 0) return;
    setFlash(true);
    const t1 = setTimeout(() => {
      setFlash(false);
      setPhase('RITUAL');
      const t2 = setTimeout(() => {
        setPhase('ESCAPE');
        setExitOpen(true);
        setApparition(APPARITION_START);
      }, 2200);
      return () => clearTimeout(t2);
    }, 800);
    return () => clearTimeout(t1);
  }, [player, candlesLeft.length, phase]);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowUp'    || e.key === 'w') tryMove(0, -1);
      if (e.key === 'ArrowDown'  || e.key === 's') tryMove(0,  1);
      if (e.key === 'ArrowLeft'  || e.key === 'a') tryMove(-1, 0);
      if (e.key === 'ArrowRight' || e.key === 'd') tryMove(1,  0);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tryMove]);

  const restart = () => {
    if (tickRef.current) clearInterval(tickRef.current);
    setPhase('COLLECT');
    setPlayer(PLAYER_START);
    setCandlesLeft(randomCandles());
    setApparition(APPARITION_START);
    setExitOpen(false);
    setFlash(false);
  };

  // ─── Colours ──────────────────────────────────────────────────────────────
  const isRitual = phase === 'RITUAL' || phase === 'ESCAPE';
  const floorCol = isRitual ? '#1a0a0a' : '#1c1410';
  const wallCol  = isRitual ? '#2a0808' : '#0d0a08';
  const gridBg   = isRitual ? '#0e0404' : '#080604';

  // ─── Screens ──────────────────────────────────────────────────────────────
  if (phase === 'START') {
    return (
      <div className="flex flex-col items-center justify-center gap-6 py-8 px-6 select-none">
        <h2 className="font-pixel text-red-700 text-lg uppercase tracking-widest">Bathroom Escape</h2>
        <div className="text-[#8a6040] font-pixel text-xs text-center max-w-xs space-y-2 leading-relaxed">
          <p>They say if you light three candles, face the mirror, and speak her name…</p>
          <p className="text-[#6a3030]">…she answers.</p>
          <p className="mt-3 text-[#a08060]">Collect all 3 candles. Reach the mirror. Escape before she catches you.</p>
        </div>
        <div className="text-[#5a4030] font-pixel text-[10px] text-center space-y-1">
          <p>Move: Arrow keys / WASD</p>
          <p>On mobile: use the D-pad below</p>
        </div>
        <PixelButton onClick={restart}>Begin ▶</PixelButton>
      </div>
    );
  }

  if (phase === 'WIN') {
    return (
      <div className="flex flex-col items-center justify-center gap-5 py-8 px-6 select-none">
        <h2 className="font-pixel text-green-500 text-base uppercase tracking-widest">You Escaped</h2>
        <p className="font-pixel text-[#8a7050] text-xs text-center max-w-xs leading-relaxed">
          You burst through the door and into the corridor. The candles go dark behind you. Her reflection fades. The glass is cold in your hand.
        </p>
        <div className="flex gap-4 mt-2">
          <button onClick={restart} className="font-pixel text-xs border-2 border-[#5a4231] text-[#a57b56] hover:bg-[#1a1008] px-4 py-2 uppercase tracking-widest">Retry</button>
          <PixelButton onClick={() => onComplete(true)}>Continue ▶</PixelButton>
        </div>
      </div>
    );
  }

  if (phase === 'LOSE') {
    return (
      <div className="flex flex-col items-center justify-center gap-5 py-8 px-6 select-none">
        <h2 className="font-pixel text-red-600 text-base uppercase tracking-widest">She Found You</h2>
        <p className="font-pixel text-[#7a4030] text-xs text-center max-w-xs leading-relaxed">
          The mirror goes dark. The candles snuff out one by one. You don't remember the rest.
        </p>
        <div className="flex gap-4 mt-2">
          <button onClick={restart} className="font-pixel text-xs border-2 border-[#5a4231] text-[#a57b56] hover:bg-[#1a1008] px-4 py-2 uppercase tracking-widest">Try Again</button>
          <button onClick={() => onComplete(false)} className="font-pixel text-xs border border-[#3a2020] text-[#6a3030] hover:bg-[#1a0808] px-4 py-2 uppercase tracking-widest">Give Up</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-2 py-2 select-none transition-colors duration-700 ${flash ? 'bg-red-950' : ''}`}>

      {/* Header */}
      <div className="flex items-center justify-between w-full px-4">
        <h2 className={`font-pixel text-sm uppercase tracking-widest ${isRitual ? 'text-red-700' : 'text-[#a57b56]'}`}>
          Bathroom Escape
        </h2>
        <div className="flex items-center gap-3">
          <div className="flex gap-1">
            {Array.from({ length: CANDLE_COUNT }).map((_, i) => (
              <span key={i} className={`font-pixel text-sm ${i < candlesHeld ? 'text-yellow-400' : 'text-[#3a2a20]'}`}>🕯</span>
            ))}
          </div>
          {exitOpen && <span className="font-pixel text-[10px] text-green-500 uppercase tracking-widest animate-pulse">Exit Open</span>}
        </div>
      </div>

      {/* Status */}
      <p className={`font-pixel text-[10px] uppercase tracking-widest h-4 ${isRitual ? 'text-red-600 animate-pulse' : 'text-[#5a4030]'}`}>
        {phase === 'RITUAL'
          ? '— BLOODY MARY —'
          : phase === 'ESCAPE'
            ? '▶ She is coming — reach the exit'
            : candlesLeft.length > 0
              ? `▶ Collect candles  (${candlesHeld}/${CANDLE_COUNT})`
              : '▶ Reach the mirror'}
      </p>

      {/* Maze */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${COLS}, ${CELL}px)`,
        gridTemplateRows: `repeat(${ROWS}, ${CELL}px)`,
        background: gridBg,
        border: `2px solid ${isRitual ? '#4a0808' : '#1a1008'}`,
        position: 'relative',
      }}>
        {RAW_MAP.map((row, r) =>
          row.map((tile, c) => {
            const isPlayer     = player.c === c && player.r === r;
            const isApparition = phase === 'ESCAPE' && apparition.c === c && apparition.r === r;
            const isMirror     = MIRROR_POS.c === c && MIRROR_POS.r === r;
            const isExit       = EXIT_POS.c === c && EXIT_POS.r === r;
            const hasCandle    = candlesLeft.some(cc => cc.c === c && cc.r === r);

            let bg = tile === 0 ? wallCol : floorCol;
            if (isMirror && tile === 1) bg = isRitual ? '#3a0a0a' : '#1e1a28';
            if (isExit && exitOpen)     bg = '#0a1f0a';

            return (
              <div
                key={`${r}-${c}`}
                style={{
                  width: CELL, height: CELL, background: bg, boxSizing: 'border-box',
                  border: tile === 0 ? `1px solid ${isRitual ? '#300606' : '#0a0806'}` : undefined,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: CELL * 0.55, lineHeight: 1, position: 'relative',
                }}
              >
                {isMirror && tile === 1 && (
                  <span style={{ fontSize: CELL * 0.6, opacity: isRitual ? 1 : 0.7 }}>
                    {isRitual ? '👁' : '🪞'}
                  </span>
                )}
                {isExit && exitOpen && <span style={{ fontSize: CELL * 0.55 }}>🚪</span>}
                {hasCandle && <span style={{ fontSize: CELL * 0.5 }}>🕯</span>}
                {isApparition && (
                  <span style={{ fontSize: CELL * 0.65, position: 'absolute', zIndex: 4, filter: 'hue-rotate(300deg)' }}>👻</span>
                )}
                {isPlayer && (
                  <span style={{ fontSize: CELL * 0.55, position: 'absolute', zIndex: 5 }}>🧍</span>
                )}
              </div>
            );
          })
        )}

        {phase === 'RITUAL' && (
          <div style={{
            position: 'absolute', inset: 0, zIndex: 10, background: 'rgba(80,0,0,0.55)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none',
          }}>
            <span className="font-pixel text-red-400 text-lg uppercase tracking-[0.3em] animate-pulse">
              Bloody Mary
            </span>
          </div>
        )}
      </div>

      {/* D-pad */}
      <div className="flex flex-col items-center gap-1 mt-1">
        <button onClick={() => tryMove(0, -1)}  className="w-10 h-10 font-pixel text-base border border-[#3a2a20] text-[#7a5a40] hover:bg-[#2a1810] bg-[#1a1008]">▲</button>
        <div className="flex gap-1">
          <button onClick={() => tryMove(-1, 0)} className="w-10 h-10 font-pixel text-base border border-[#3a2a20] text-[#7a5a40] hover:bg-[#2a1810] bg-[#1a1008]">◀</button>
          <button onClick={() => tryMove(0,  1)} className="w-10 h-10 font-pixel text-base border border-[#3a2a20] text-[#7a5a40] hover:bg-[#2a1810] bg-[#1a1008]">▼</button>
          <button onClick={() => tryMove(1,  0)} className="w-10 h-10 font-pixel text-base border border-[#3a2a20] text-[#7a5a40] hover:bg-[#2a1810] bg-[#1a1008]">▶</button>
        </div>
      </div>

    </div>
  );
}
