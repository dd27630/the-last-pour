import { useState } from 'react';
import { PixelButton } from '../PixelButton';

interface Props {
  onComplete: (success: boolean) => void;
}

// Phases: ROLLING (wait to roll) → SHAKING → HINT (see 1 die, guess) → REVEAL
type Phase = 'ROLLING' | 'SHAKING' | 'HINT' | 'REVEAL';

const renderDice = (value: number, faceDown = false) => (
  <div className={`w-16 h-16 md:w-20 md:h-20 border-4 border-[#3a2a20] rounded flex items-center justify-center relative shadow-[inset_-4px_-4px_0_rgba(0,0,0,0.15)] ${faceDown ? 'bg-[#4a3020]' : 'bg-[#efebe4]'}`}>
    {faceDown ? (
      <span className="text-[#3a2010] font-pixel text-2xl">?</span>
    ) : (
      <>
        {value === 1 && <div className="w-4 h-4 bg-[#1a1008] rounded-full" />}
        {(value === 2 || value === 3) && <div className="absolute top-3 left-3 w-3 h-3 bg-[#1a1008] rounded-full" />}
        {(value === 2 || value === 3) && <div className="absolute bottom-3 right-3 w-3 h-3 bg-[#1a1008] rounded-full" />}
        {value === 3 && <div className="w-3 h-3 bg-[#1a1008] rounded-full" />}
        {(value === 4 || value === 5 || value === 6) && (
          <>
            <div className="absolute top-3 left-3 w-3 h-3 bg-[#1a1008] rounded-full" />
            <div className="absolute top-3 right-3 w-3 h-3 bg-[#1a1008] rounded-full" />
            <div className="absolute bottom-3 left-3 w-3 h-3 bg-[#1a1008] rounded-full" />
            <div className="absolute bottom-3 right-3 w-3 h-3 bg-[#1a1008] rounded-full" />
          </>
        )}
        {value === 5 && <div className="w-3 h-3 bg-[#1a1008] rounded-full" />}
        {value === 6 && (
          <>
            <div className="absolute top-1/2 left-3 -translate-y-1/2 w-3 h-3 bg-[#1a1008] rounded-full" />
            <div className="absolute top-1/2 right-3 -translate-y-1/2 w-3 h-3 bg-[#1a1008] rounded-full" />
          </>
        )}
      </>
    )}
  </div>
);

export function HighOrLowGame({ onComplete }: Props) {
  const [round,     setRound]     = useState(1);
  const [wins,      setWins]      = useState(0);
  const [loss,      setLoss]      = useState(0);
  const [phase,     setPhase]     = useState<Phase>('ROLLING');
  const [dice,      setDice]      = useState([1, 1, 1]);
  const [hintIdx,   setHintIdx]   = useState(0);   // which die is revealed in HINT
  const [guess,     setGuess]     = useState<'BIG' | 'SMALL' | null>(null);
  const [showRules, setShowRules] = useState(false);

  const handleRoll = () => {
    setPhase('SHAKING');
    setTimeout(() => {
      const d = [
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ];
      setDice(d);
      setHintIdx(Math.floor(Math.random() * 3)); // reveal a random die
      setPhase('HINT');
    }, 1400);
  };

  const handleGuess = (pick: 'BIG' | 'SMALL') => {
    setGuess(pick);
    const total = dice[0] + dice[1] + dice[2];
    const isBig = total >= 11;
    const won = (pick === 'BIG' && isBig) || (pick === 'SMALL' && !isBig);
    if (won) setWins(w => w + 1); else setLoss(l => l + 1);
    setPhase('REVEAL');
  };

  const nextAction = () => {
    const newWins = wins + (guess && ((guess === 'BIG') === (dice[0]+dice[1]+dice[2] >= 11)) ? 0 : 0);
    if (wins >= 2) { onComplete(true);  return; }
    if (loss >= 2) { onComplete(false); return; }
    setPhase('ROLLING');
    setGuess(null);
    setRound(r => r + 1);
    void newWins;
  };

  const total = dice[0] + dice[1] + dice[2];
  const roundWon = guess !== null && ((guess === 'BIG') === (total >= 11));

  return (
    <div className="flex flex-col items-center justify-between w-[600px] max-w-[90vw] h-full text-center relative">

      {/* Rules overlay */}
      {showRules && (
        <div className="absolute inset-0 z-10 bg-[#0d0906]/95 border-4 border-[#3a261d] flex flex-col items-center justify-center gap-4 p-6">
          <h3 className="font-pixel text-yellow-600 text-lg uppercase tracking-widest">How to Play</h3>
          <ul className="text-[#e8dcc7] font-pixel text-sm text-left space-y-3 max-w-xs">
            <li>• Roll three dice each round.</li>
            <li>• The bartender reveals <span className="text-yellow-400">one die</span> — the others stay hidden.</li>
            <li>• Guess whether the <span className="text-blue-400">total is Small (3–10)</span> or <span className="text-red-400">Big (11–18)</span>.</li>
            <li>• Win 2 rounds first to earn your drink.</li>
          </ul>
          <button onClick={() => setShowRules(false)}
            className="mt-2 px-5 py-2 font-pixel text-sm uppercase border-2 border-[#5a4231] text-[#a57b56] hover:bg-[#2a1f1a] tracking-widest">
            Close ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between w-full px-8 text-[#a57b56] font-pixel text-xl tracking-widest uppercase">
        <span>Round {round}/3</span>
        <div className="flex items-center gap-4">
          <span>W: {wins} / L: {loss}</span>
          <button onClick={() => setShowRules(true)}
            className="text-xs border border-[#5a4231] text-[#a57b56] hover:bg-[#2a1f1a] px-2 py-0.5 font-pixel tracking-widest">
            ?
          </button>
        </div>
      </div>

      {/* Center content */}
      <div className="flex-1 flex flex-col items-center justify-center w-full gap-6">

        {/* Dice area */}
        <div className="flex gap-4 md:gap-6 items-center justify-center min-h-[120px]">
          {phase === 'ROLLING' && (
            <div className="w-24 h-32 md:w-32 md:h-40 bg-[#c25a3a] border-4 border-[#4a2316] relative flex items-center justify-center animate-[bounce_2s_infinite]">
              <div className="absolute top-0 w-full h-4 bg-[#4a2316]" />
              <span className="text-3xl rotate-180">🎲</span>
            </div>
          )}
          {phase === 'SHAKING' && (
            <div className="w-24 h-32 md:w-32 md:h-40 bg-[#c25a3a] border-4 border-[#4a2316] relative flex items-center justify-center origin-bottom animate-wiggle">
              <div className="absolute bottom-0 w-full h-4 bg-[#4a2316]" />
              <span className="text-3xl text-white font-bold animate-spin">✦</span>
            </div>
          )}
          {(phase === 'HINT' || phase === 'REVEAL') && (
            <div className="flex gap-3 md:gap-5 items-center">
              {dice.map((d, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  {renderDice(d, phase === 'HINT' && i !== hintIdx)}
                  {phase === 'HINT' && (
                    <span className="font-pixel text-[9px] uppercase tracking-wider" style={{ color: i === hintIdx ? '#e0c080' : '#5a4231' }}>
                      {i === hintIdx ? 'revealed' : 'hidden'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Phase message */}
        <div className="min-h-[60px] flex flex-col items-center justify-center gap-2">
          {phase === 'ROLLING' && (
            <p className="font-pixel text-[#7a6050] text-sm tracking-wide">Shake the cup to roll</p>
          )}
          {phase === 'SHAKING' && (
            <p className="font-pixel text-[#dfcdad] text-base animate-pulse tracking-widest">Shaking...</p>
          )}
          {phase === 'HINT' && (
            <div className="flex flex-col items-center gap-1">
              <p className="font-pixel text-yellow-600 text-sm tracking-wide">
                One die shows <span className="text-yellow-300 text-lg">{dice[hintIdx]}</span>
              </p>
              <p className="font-pixel text-[#7a6050] text-xs">What's the total?</p>
            </div>
          )}
          {phase === 'REVEAL' && (
            <div className="flex flex-col items-center gap-2">
              <p className="font-pixel text-[#dfcdad] text-lg">
                Total: <span className="text-white text-2xl font-bold">{total}</span>
                <span className="text-[#a57b56] text-sm ml-2">({total >= 11 ? 'Big' : 'Small'})</span>
              </p>
              <p className={`font-pixel text-base px-3 py-1 border ${roundWon ? 'text-green-400 border-green-800 bg-green-900/20' : 'text-red-400 border-red-900 bg-red-900/20'}`}>
                {roundWon ? 'You read it right.' : 'Wrong call.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Action buttons */}
      <div className="w-full pb-4 flex justify-center">
        {phase === 'ROLLING' && (
          <PixelButton onClick={handleRoll} className="w-48 bg-[#3a2a18] hover:bg-[#4a3828]">
            Roll Dice ▶
          </PixelButton>
        )}
        {phase === 'HINT' && (
          <div className="flex gap-4">
            <PixelButton onClick={() => handleGuess('SMALL')} className="w-36 bg-blue-900/50 hover:bg-blue-800/70">
              Small (3–10)
            </PixelButton>
            <PixelButton onClick={() => handleGuess('BIG')} className="w-36 bg-red-900/50 hover:bg-red-800/70">
              Big (11–18)
            </PixelButton>
          </div>
        )}
        {phase === 'REVEAL' && (
          <PixelButton onClick={nextAction} className="w-48 bg-[#4a3629] hover:bg-[#5a4231]">
            {(wins >= 2 || loss >= 2) ? 'Finish Game' : 'Next Round'}
          </PixelButton>
        )}
      </div>
    </div>
  );
}