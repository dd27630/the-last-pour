import { useState, useCallback } from 'react';
import { PixelButton } from '../PixelButton';

interface Props {
  onComplete: (success: boolean) => void;
}

const GRID  = 8;
const PIECE = 40;
const FULL  = GRID * PIECE; // 320px

const MANHATTAN_IMAGES = [
  '/pic/manhattan/1.png',
  '/pic/manhattan/2.png',
  '/pic/manhattan/3.png',
  '/pic/manhattan/4.png',
];

function pickImage(): string {
  return MANHATTAN_IMAGES[Math.floor(Math.random() * MANHATTAN_IMAGES.length)];
}

function createShuffled(): number[] {
  const arr = Array.from({ length: GRID * GRID }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.every((v, i) => v === i)) { [arr[0], arr[1]] = [arr[1], arr[0]]; }
  return arr;
}

export function CityInPiecesGame({ onComplete }: Props) {
  const [bgImage,   setBgImage]   = useState<string>(pickImage);
  const [pieces,    setPieces]    = useState<number[]>(createShuffled);
  const [selected,  setSelected]  = useState<number | null>(null);
  const [moves,     setMoves]     = useState(0);
  const [phase,     setPhase]     = useState<'PLAYING' | 'WIN'>('PLAYING');
  const [showRules, setShowRules] = useState(false);

  const correctCount = pieces.filter((p: number, i: number) => p === i).length;

  const handleRestart = () => {
    setBgImage(pickImage());
    setPieces(createShuffled());
    setSelected(null);
    setMoves(0);
    setPhase('PLAYING');
  };

  const handleClick = useCallback((idx: number) => {
    if (phase !== 'PLAYING') return;
    if (selected === null) { setSelected(idx); return; }
    if (selected === idx)  { setSelected(null); return; }

    const next = [...pieces];
    [next[selected], next[idx]] = [next[idx], next[selected]];
    setPieces(next);
    setMoves((m: number) => m + 1);
    setSelected(null);
    if (next.every((v: number, i: number) => v === i)) setPhase('WIN');
  }, [phase, selected, pieces]);

  return (
    <div className="relative flex flex-col items-center w-full py-3 px-4 select-none gap-2">

      {/* Rules overlay */}
      {showRules && (
        <div className="absolute inset-0 z-20 bg-[#0a0806]/96 flex flex-col items-center justify-center gap-5 p-8">
          <h3 className="font-pixel text-yellow-600 text-base uppercase tracking-widest">How to Play</h3>
          <ul className="text-[#d8c8a8] font-pixel text-sm text-left space-y-3 max-w-sm">
            <li>• Click a piece to select it — it glows gold.</li>
            <li>• Click another piece to swap them.</li>
            <li>• <span className="text-green-400">Green border</span> means a piece is in its correct spot.</li>
            <li>• Reassemble all 64 pieces to restore the city.</li>
            <li>• The reference image is shown to the right of the puzzle.</li>
          </ul>
          <button
            onClick={() => setShowRules(false)}
            className="mt-2 px-5 py-2 font-pixel text-xs uppercase border-2 border-[#5a4231] text-[#a57b56] hover:bg-[#2a1f1a] tracking-widest"
          >
            Close ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="w-full flex items-center justify-between">
        <h2 className="font-pixel text-yellow-600 text-base uppercase tracking-widest">City in Pieces</h2>
        <div className="flex items-center gap-2">
          <span className="font-pixel text-[#6a5040] text-[10px]">{correctCount}/{GRID * GRID}</span>
          <span className="font-pixel text-[#6a5040] text-[10px]">{moves} moves</span>
          <button
            onClick={() => setShowRules(true)}
            className="font-pixel text-xs border border-[#5a4231] text-[#a57b56] hover:bg-[#2a1f1a] px-2 py-0.5 tracking-widest"
          >
            ?
          </button>
        </div>
      </div>

      <p className="font-pixel text-[#4a3020] text-[9px] tracking-widest uppercase h-3">
        {phase === 'PLAYING' ? (selected !== null ? '▶ swap with another piece' : 'select a piece') : ''}
      </p>

      {/* Puzzle + Reference side by side */}
      <div className="flex items-start gap-3">

        {/* 8×8 puzzle grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${GRID}, ${PIECE}px)`,
            gridTemplateRows: `repeat(${GRID}, ${PIECE}px)`,
            border: '2px solid #2a1810',
            width: FULL,
            height: FULL,
          }}
        >
          {pieces.map((piece: number, idx: number) => {
            const srcCol     = piece % GRID;
            const srcRow     = Math.floor(piece / GRID);
            const isSelected = idx === selected;
            const isCorrect  = piece === idx;

            return (
              <div
                key={idx}
                onClick={() => handleClick(idx)}
                style={{
                  width:    PIECE,
                  height:   PIECE,
                  overflow: 'hidden',
                  cursor:   phase === 'PLAYING' ? 'pointer' : 'default',
                  boxShadow: isSelected
                    ? 'inset 0 0 0 2px #e0c060'
                    : isCorrect
                      ? 'inset 0 0 0 1px rgba(80,200,80,0.55)'
                      : 'inset 0 0 0 1px rgba(0,0,0,0.45)',
                  zIndex:   isSelected ? 2 : 1,
                  position: 'relative',
                }}
              >
                <img
                  src={bgImage}
                  alt=""
                  draggable={false}
                  style={{
                    display:   'block',
                    width:     FULL,
                    height:    FULL,
                    maxWidth:  'none',
                    marginLeft: -srcCol * PIECE,
                    marginTop:  -srcRow * PIECE,
                    pointerEvents: 'none',
                    imageRendering: 'pixelated',
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Reference thumbnail */}
        <div className="flex flex-col items-center gap-1 pt-1">
          <span className="font-pixel text-[#5a4030] text-[8px] uppercase tracking-widest">Ref</span>
          <img
            src={bgImage}
            alt="reference"
            style={{
              width: 96,
              height: 96,
              imageRendering: 'pixelated',
              border: '1px solid #2a1810',
              display: 'block',
            }}
          />
        </div>

      </div>

      {/* Win */}
      {phase === 'WIN' && (
        <div className="flex flex-col items-center gap-2 mt-2">
          <p className="font-pixel text-green-400 text-base uppercase tracking-widest">City Restored</p>
          <p className="font-pixel text-[#6a5040] text-xs text-center max-w-xs">
            The city assembles itself in amber light. The glass is ready.
          </p>
          <p className="font-pixel text-[#a57b56] text-[10px]">{moves} moves</p>
          <div className="flex gap-4 mt-1">
            <button
              onClick={handleRestart}
              className="px-4 py-2 font-pixel text-xs uppercase border-2 border-[#5a4231] text-[#a57b56] hover:bg-[#1a1008] tracking-widest"
            >
              Retry
            </button>
            <PixelButton onClick={() => onComplete(true)}>Continue ▶</PixelButton>
          </div>
        </div>
      )}
    </div>
  );
}