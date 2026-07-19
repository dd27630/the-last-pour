import { useState, useEffect, useRef } from 'react';
import { PixelButton } from '../PixelButton';

interface Props {
  onComplete: (success: boolean) => void;
}

const INGREDIENTS = [
  { name: 'Gin',      ind: '#7addb0', accent: '#50aa78', label: '#3a8858' },
  { name: 'Campari',  ind: '#e87060', accent: '#c04030', label: '#a03020' },
  { name: 'Vermouth', ind: '#e0b850', accent: '#b08030', label: '#906020' },
];

const SPEEDS  = [2.5,  2.0,  3.2];
const OFFSETS = [0,    1.3,  2.6 ];

const BAR_H       = 220;  // px, fixed bar height
const TARGET_PCT  = 50;
const TARGET_HALF = 17;   // ±17% zone
const WIN_ACC     = 22;   // each bar ±22
const WIN_SPREAD  = 22;   // spread between all three
const TICK_MS     = 30;   // ~33 fps via setInterval

function calcScore(vals: number[]): number {
  const accs = vals.map(v => Math.max(0, 100 - Math.abs(v - TARGET_PCT) * (100 / WIN_ACC)));
  const spread = Math.max(...vals) - Math.min(...vals);
  const balance = Math.max(0, 100 - spread * (100 / WIN_SPREAD));
  return Math.round((accs.reduce((a, b) => a + b, 0) + balance) / 4);
}

function isWin(vals: number[]): boolean {
  return vals.every(v => Math.abs(v - TARGET_PCT) <= WIN_ACC)
    && (Math.max(...vals) - Math.min(...vals)) <= WIN_SPREAD;
}

export function EqualPartsGame({ onComplete }: Props) {
  const [phase,         setPhase]         = useState<'PLAYING' | 'RESULT'>('PLAYING');
  const [positions,     setPositions]     = useState([50, 50, 50]);
  const [stopped,       setStopped]       = useState([false, false, false]);
  const [stoppedValues, setStoppedValues] = useState([50, 50, 50]);
  const [score,         setScore]         = useState(0);
  const [success,       setSuccess]       = useState(false);
  const [showRules,     setShowRules]     = useState(false);
  const [restartKey,    setRestartKey]    = useState(0);

  // Refs for interval callback (avoids stale closures)
  const stoppedRef     = useRef([false, false, false]);
  const stoppedValsRef = useRef([50, 50, 50]);
  const posRef         = useRef([50, 50, 50]);

  // Animation loop — restarts when restartKey changes
  useEffect(() => {
    stoppedRef.current    = [false, false, false];
    stoppedValsRef.current = [50, 50, 50];
    posRef.current        = [50, 50, 50];

    const t0 = Date.now();
    const id = setInterval(() => {
      const t = (Date.now() - t0) / 1000;
      const next = SPEEDS.map((spd, i) => {
        if (stoppedRef.current[i]) return stoppedValsRef.current[i];
        return TARGET_PCT + (TARGET_PCT - 8) * Math.sin(t * spd + OFFSETS[i]);
      });
      posRef.current = next;
      setPositions([...next]);
    }, TICK_MS);

    return () => clearInterval(id);
  }, [restartKey]);

  const handleStop = (i: number) => {
    if (stoppedRef.current[i] || phase !== 'PLAYING') return;

    stoppedRef.current[i]    = true;
    stoppedValsRef.current[i] = posRef.current[i];

    const newStopped = [...stoppedRef.current] as [boolean, boolean, boolean];
    const newVals    = [...stoppedValsRef.current] as [number, number, number];

    setStopped(newStopped);
    setStoppedValues(newVals);

    if (newStopped.every(Boolean)) {
      const s = calcScore(newVals);
      const w = isWin(newVals);
      setScore(s);
      setSuccess(w);
      setTimeout(() => setPhase('RESULT'), 0);
    }
  };

  const handleRestart = () => {
    setStopped([false, false, false]);
    setStoppedValues([50, 50, 50]);
    setScore(0);
    setPhase('PLAYING');
    setRestartKey(k => k + 1);
  };

  const allStopped  = stopped.every(Boolean);
  const pendingIdx  = stopped.findIndex(s => !s);

  return (
    <div className="relative flex flex-col items-center w-full py-4 px-6 select-none">

      {/* ── Rules overlay ── */}
      {showRules && (
        <div className="absolute inset-0 z-20 bg-[#0a0806]/96 flex flex-col items-center justify-center gap-5 p-8">
          <h3 className="font-pixel text-yellow-600 text-base uppercase tracking-widest">How to Play</h3>
          <ul className="text-[#d8c8a8] font-pixel text-sm text-left space-y-3 max-w-sm">
            <li>• Three ingredients move up and down in their columns.</li>
            <li>• <span className="text-green-400">Click a column</span> to freeze it at that position.</li>
            <li>• The <span className="text-green-400">green zone</span> in the middle is the target.</li>
            <li>• Stop all three bars <span className="text-yellow-400">close to center</span> and <span className="text-yellow-400">close to each other</span> to win.</li>
            <li>• A Negroni is equal parts — balance is everything.</li>
          </ul>
          <button
            onClick={() => setShowRules(false)}
            className="mt-2 px-5 py-2 font-pixel text-xs uppercase border-2 border-[#5a4231] text-[#a57b56] hover:bg-[#2a1f1a] tracking-widest"
          >
            Close ✕
          </button>
        </div>
      )}

      {/* ── Header ── */}
      <div className="w-full flex items-center justify-between mb-1">
        <h2 className="font-pixel text-yellow-600 text-base uppercase tracking-widest">Equal Parts</h2>
        <button
          onClick={() => setShowRules(true)}
          className="font-pixel text-xs border border-[#5a4231] text-[#a57b56] hover:bg-[#2a1f1a] px-2 py-0.5 tracking-widest"
        >
          ?
        </button>
      </div>

      <p className="font-pixel text-[#6a5040] text-xs tracking-wide mb-3 h-4">
        {phase === 'PLAYING' && !allStopped && 'Click each column to stop the pour'}
        {phase === 'PLAYING' &&  allStopped && 'Reading the glass...'}
      </p>

      {/* ── Three columns ── */}
      <div className="flex gap-8 items-start justify-center">
        {INGREDIENTS.map((ing, i) => {
          const pos      = positions[i];
          const val      = stoppedValues[i];
          const isGood   = Math.abs(val - TARGET_PCT) <= WIN_ACC;
          const canClick = phase === 'PLAYING' && !stopped[i];
          const isNext   = canClick && i === pendingIdx;

          return (
            <div
              key={i}
              className={`flex flex-col items-center gap-2 ${canClick ? 'cursor-pointer' : 'cursor-default'}`}
              onClick={() => handleStop(i)}
            >
              {/* Ingredient name */}
              <span className="font-pixel text-xs uppercase tracking-widest" style={{ color: stopped[i] ? ing.accent : '#5a4844' }}>
                {ing.name}
              </span>

              {/* ▼ CLICK pulse */}
              <span className={`font-pixel text-[10px] tracking-widest h-3 ${isNext ? 'text-yellow-500 animate-pulse' : 'opacity-0'}`}>
                ▼ click
              </span>

              {/* Bar container */}
              <div
                className="relative border-2 border-[#2e2218] overflow-hidden"
                style={{ width: 68, height: BAR_H, background: '#0a0806' }}
              >
                {/* Subtle track */}
                <div className="absolute inset-0" style={{ background: `${ing.ind}08` }} />

                {/* Target zone */}
                <div
                  className="absolute left-0 right-0"
                  style={{
                    top:    `${TARGET_PCT - TARGET_HALF}%`,
                    height: `${TARGET_HALF * 2}%`,
                    background: 'rgba(80,200,100,0.12)',
                    borderTop:    '1px solid rgba(80,200,100,0.40)',
                    borderBottom: '1px solid rgba(80,200,100,0.40)',
                  }}
                />
                {/* "TARGET" micro-label */}
                <div
                  className="absolute left-0 right-0 flex items-center justify-center pointer-events-none"
                  style={{ top: `${TARGET_PCT - TARGET_HALF}%`, height: `${TARGET_HALF * 2}%` }}
                >
                  <span className="font-pixel text-[7px] text-green-400/50 uppercase tracking-widest">target</span>
                </div>

                {/* Center hairline */}
                <div className="absolute left-0 right-0" style={{ top: '50%', height: 1, background: 'rgba(80,200,100,0.25)' }} />

                {/* Deviation fill (stopped) */}
                {stopped[i] && (
                  <div
                    className="absolute left-2 right-2"
                    style={{
                      top:    `${Math.min(val, TARGET_PCT)}%`,
                      height: `${Math.abs(val - TARGET_PCT)}%`,
                      background: isGood ? 'rgba(80,220,80,0.15)' : 'rgba(210,60,40,0.15)',
                    }}
                  />
                )}

                {/* Moving / frozen indicator */}
                <div
                  className="absolute left-0 right-0"
                  style={{
                    height: 8,
                    top: `calc(${pos}% - 4px)`,
                    background: stopped[i] ? (isGood ? '#68d058' : '#c84038') : ing.ind,
                    boxShadow: stopped[i]
                      ? (isGood ? '0 0 10px #68d05888' : '0 0 10px #c8403888')
                      : `0 0 12px ${ing.ind}cc`,
                    transition: stopped[i] ? 'background 0.3s' : 'none',
                  }}
                />
              </div>

              {/* Per-bar result */}
              <span className="font-pixel text-sm h-5 flex items-center">
                {stopped[i]
                  ? (isGood ? <span className="text-green-400">✓</span> : <span className="text-red-400">✗</span>)
                  : <span className="text-[#2e231d]">·</span>
                }
              </span>
              {stopped[i] && (
                <span className="font-pixel text-[9px]" style={{ color: isGood ? '#68d058' : '#c84038' }}>
                  {isGood ? 'on target' : 'off target'}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Result ── */}
      <div className="flex flex-col items-center gap-3 mt-4 min-h-[100px] justify-center">
        {phase === 'RESULT' && (
          <>
            {/* Score */}
            <div className="flex flex-col items-center gap-1">
              <p className="font-pixel text-[#6a5040] text-[10px] uppercase tracking-widest">Balance Score</p>
              <p className="font-pixel text-4xl text-white leading-none">{score}</p>
              <div className="flex gap-4 mt-1">
                {stoppedValues.map((val, i) => {
                  const acc = Math.max(0, Math.round(100 - Math.abs(val - TARGET_PCT) * (100 / WIN_ACC)));
                  const ok  = Math.abs(val - TARGET_PCT) <= WIN_ACC;
                  return (
                    <div key={i} className="text-center">
                      <p className="font-pixel text-[8px] uppercase" style={{ color: INGREDIENTS[i].label }}>{INGREDIENTS[i].name}</p>
                      <p className="font-pixel text-xs" style={{ color: ok ? '#68d058' : '#c84038' }}>{acc}%</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Win / lose */}
            <p className={`font-pixel text-base uppercase tracking-widest ${success ? 'text-green-400' : 'text-red-400'}`}>
              {success ? 'Perfect Balance' : 'Off Measure'}
            </p>
            <p className="font-pixel text-[#6a5040] text-xs text-center">
              {success ? 'Three equal parts. The glass is ready.' : 'The balance is off. Every part must be equal.'}
            </p>

            <div className="flex gap-4 mt-1">
              <button
                onClick={handleRestart}
                className="px-4 py-2 font-pixel text-xs uppercase border-2 border-[#5a4231] text-[#a57b56] hover:bg-[#1a1008] tracking-widest"
              >
                Retry
              </button>
              <PixelButton onClick={() => onComplete(success)}>
                {success ? 'Continue ▶' : 'Give Up'}
              </PixelButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
}