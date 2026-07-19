import { useState, useCallback } from 'react';
import { PixelButton } from '../PixelButton';

interface Props {
  onComplete: (success: boolean) => void;
}

const CARD_TYPES = [
  { img: '/pic/margarita/actress.png'  },
  { img: '/pic/margarita/bartender.png'},
  { img: '/pic/margarita/beach.png'    },
  { img: '/pic/margarita/farmer.png'   },
  { img: '/pic/margarita/ganster.png'  },
  { img: '/pic/margarita/machine.png'  },
  { img: '/pic/margarita/socialite.png'},
  { img: '/pic/margarita/toast.png'    },
] as const;

const TOTAL_PAIRS = CARD_TYPES.length;
const MAX_MISSES  = 8;
// Card width (72) + gap (8) = 80px stride per cell
const STRIDE = 80;

interface CardState {
  typeIdx: number;
  solved:  boolean;
}

interface SwapAnim {
  sa: number;
  sb: number;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function createDeck(): CardState[] {
  return shuffle(
    CARD_TYPES.flatMap((_, typeIdx) => [
      { typeIdx, solved: false },
      { typeIdx, solved: false },
    ])
  );
}


export function RumorMatchGame({ onComplete }: Props) {
  const [cards,     setCards]     = useState<CardState[]>(createDeck);
  const [selected,  setSelected]  = useState<number[]>([]);
  const [locked,    setLocked]    = useState(false);
  const [moves,     setMoves]     = useState(0);
  const [misses,    setMisses]    = useState(0);
  const [phase,     setPhase]     = useState<'PLAYING' | 'WIN' | 'LOSE'>('PLAYING');
  const [swapAnim,  setSwapAnim]  = useState<SwapAnim | null>(null);
  const [showRules, setShowRules] = useState(false);

  const pairsFound = cards.filter(c => c.solved).length / 2;

  const handleRestart = () => {
    setCards(createDeck());
    setSelected([]);
    setLocked(false);
    setMoves(0);
    setMisses(0);
    setPhase('PLAYING');
    setSwapAnim(null);
  };

  const handleClick = useCallback((idx: number) => {
    if (locked || phase !== 'PLAYING' || cards[idx].solved || selected.includes(idx) || selected.length >= 2) return;

    const next = [...selected, idx];
    setSelected(next);
    if (next.length < 2) return;

    setMoves(m => m + 1);
    setLocked(true);

    const [a, b] = next;
    const matched = cards[a].typeIdx === cards[b].typeIdx;

    if (matched) {
      setTimeout(() => {
        const settled = cards.map((c, i) =>
          i === a || i === b ? { ...c, solved: true } : c
        );

        if (settled.filter(c => c.solved).length / 2 === TOTAL_PAIRS) {
          setCards(settled);
          setSelected([]);
          setLocked(false);
          setPhase('WIN');
          return;
        }

        // Pick 2 random unsolved cards to visually swap
        const unsolved = settled.map((c, i) => (!c.solved ? i : -1)).filter(i => i !== -1);
        if (unsolved.length < 2) {
          setCards(settled);
          setSelected([]);
          setLocked(false);
          return;
        }
        const ri = Math.floor(Math.random() * unsolved.length);
        let rj = Math.floor(Math.random() * (unsolved.length - 1));
        if (rj >= ri) rj++;
        const sa = unsolved[ri];
        const sb = unsolved[rj];

        // Commit settled cards + start slide animation in one render.
        // CSS transition fires: previous transform was translate(0,0),
        // new transform is translate(dx,dy) with transition now set.
        setCards(settled);
        setSwapAnim({ sa, sb });

        // After the 450ms slide completes, do the actual data swap and clear anim.
        setTimeout(() => {
          setCards(prev => {
            const s = [...prev];
            [s[sa], s[sb]] = [s[sb], s[sa]];
            return s;
          });
          setSwapAnim(null);
          setSelected([]);
          setLocked(false);
        }, 460);
      }, 500);

    } else {
      const newMisses = misses + 1;
      setMisses(newMisses);
      setTimeout(() => {
        setSelected([]);
        setLocked(false);
        if (newMisses >= MAX_MISSES) setPhase('LOSE');
      }, 800);
    }
  }, [locked, phase, cards, selected, misses]);

  return (
    <div className="relative flex flex-col items-center w-full py-4 px-4 select-none gap-2">

      {/* Rules overlay */}
      {showRules && (
        <div className="absolute inset-0 z-20 bg-[#0a0806]/96 flex flex-col items-center justify-center gap-5 p-8">
          <h3 className="font-pixel text-yellow-600 text-base uppercase tracking-widest">How to Play</h3>
          <ul className="text-[#d8c8a8] font-pixel text-sm text-left space-y-3 max-w-sm">
            <li>• Flip 2 cards to find a matching pair.</li>
            <li>• A matched pair stays revealed.</li>
            <li>• <span className="text-yellow-400">After each match</span>, two hidden cards slide to swap positions — the legend shifts.</li>
            <li>• You have <span className="text-red-400">{MAX_MISSES} wrong guesses</span> before the rumor is lost.</li>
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
      <div className="w-full flex items-center justify-between mb-1">
        <h2 className="font-pixel text-yellow-600 text-base uppercase tracking-widest">Rumor Match</h2>
        <div className="flex items-center gap-3">
          <span className="font-pixel text-[#6a5040] text-xs">{pairsFound}/{TOTAL_PAIRS} pairs</span>
          <span className="font-pixel text-xs" style={{ color: misses > 8 ? '#e04030' : '#7a4030' }}>
            ✗ {misses}/{MAX_MISSES}
          </span>
          <button
            onClick={() => setShowRules(true)}
            className="font-pixel text-xs border border-[#5a4231] text-[#a57b56] hover:bg-[#2a1f1a] px-2 py-0.5 tracking-widest"
          >
            ?
          </button>
        </div>
      </div>

      <p className="font-pixel text-[#4a3020] text-[9px] tracking-widest uppercase">
        {phase === 'PLAYING' ? 'A fragmented legend — match the pieces' : ''}
      </p>

      {/* 4×4 grid — overflow:visible lets cards slide out of cell bounds during animation */}
      <div className="grid grid-cols-4 gap-2 mt-1" style={{ overflow: 'visible' }}>
        {cards.map((card, idx) => {
          const type     = CARD_TYPES[card.typeIdx];
          const revealed = selected.includes(idx) || card.solved;
          const active   = selected.includes(idx) && !card.solved;

          // Compute sliding transform for the two swapping cards
          let tx = 0, ty = 0, zIdx = 1, useSwapTx = false;
          if (swapAnim) {
            if (idx === swapAnim.sa) {
              tx = (swapAnim.sb % 4 - swapAnim.sa % 4) * STRIDE;
              ty = (Math.floor(swapAnim.sb / 4) - Math.floor(swapAnim.sa / 4)) * STRIDE;
              zIdx = 10; useSwapTx = true;
            } else if (idx === swapAnim.sb) {
              tx = (swapAnim.sa % 4 - swapAnim.sb % 4) * STRIDE;
              ty = (Math.floor(swapAnim.sa / 4) - Math.floor(swapAnim.sb / 4)) * STRIDE;
              zIdx = 5; useSwapTx = true;
            }
          }

          return (
            <div
              key={idx}
              onClick={() => handleClick(idx)}
              className="border-2"
              style={{
                width: 72,
                height: 72,
                position: 'relative',
                overflow: 'hidden',
                cursor: (card.solved || locked || phase !== 'PLAYING') ? 'default' : 'pointer',
                background: '#0e0a07',
                borderColor: card.solved ? '#50a06088'
                  : active ? '#e0c060cc'
                  : '#2a1810',
                boxShadow: card.solved ? '0 0 8px rgba(80,160,96,0.25)'
                  : active ? '0 0 10px rgba(224,192,96,0.4)'
                  : 'none',
                zIndex: zIdx,
                transform: `translate(${tx}px, ${ty}px)`,
                transition: useSwapTx
                  ? 'transform 0.45s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.15s'
                  : 'border-color 0.15s, box-shadow 0.15s',
              }}
            >
              {revealed ? (
                <>
                  {/* Center-cropped image */}
                  <img
                    src={type.img}
                    alt=""
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center',
                      display: 'block',
                      imageRendering: 'pixelated',
                    }}
                  />
                  {/* Solved checkmark overlay */}
                  {card.solved && (
                    <div
                      className="absolute inset-0 flex items-end justify-end p-0.5"
                      style={{ background: 'rgba(0,0,0,0.25)' }}
                    >
                      <span className="font-pixel text-[8px] text-green-400">✓</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1" style={{ opacity: 0.35 }}>
                  <div className="w-2 h-2 rotate-45 border border-[#5a3828]" />
                  <div className="w-5 h-px bg-[#3a2418]" />
                  <div className="w-2 h-2 rotate-45 border border-[#5a3828]" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="font-pixel text-[#2a1810] text-[9px] tracking-widest mt-1">{moves} moves</p>

      {/* Win */}
      {phase === 'WIN' && (
        <div className="flex flex-col items-center gap-2 mt-2">
          <p className="font-pixel text-green-400 text-base uppercase tracking-widest">Legend Restored</p>
          <p className="font-pixel text-[#6a5040] text-xs text-center max-w-xs">
            All fragments matched. The rumor settles — for now.
          </p>
          <p className="font-pixel text-[#a57b56] text-[10px]">{moves} moves · {misses} mistakes</p>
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

      {/* Lose */}
      {phase === 'LOSE' && (
        <div className="flex flex-col items-center gap-2 mt-2">
          <p className="font-pixel text-red-400 text-base uppercase tracking-widest">Rumor Lost</p>
          <p className="font-pixel text-[#6a5040] text-xs text-center max-w-xs">
            Too many wrong turns. The legend dissolves back into silence.
          </p>
          <p className="font-pixel text-[#8a3030] text-[10px]">{misses} mistakes · {pairsFound} pairs found</p>
          <div className="flex gap-4 mt-1">
            <button
              onClick={handleRestart}
              className="px-4 py-2 font-pixel text-xs uppercase border-2 border-[#5a4231] text-[#a57b56] hover:bg-[#1a1008] tracking-widest"
            >
              Retry
            </button>
            <PixelButton onClick={() => onComplete(false)}>Give Up</PixelButton>
          </div>
        </div>
      )}
    </div>
  );
}