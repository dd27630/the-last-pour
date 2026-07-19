import { useState, useCallback } from 'react';
import { PixelButton } from '../PixelButton';

interface Props {
  onComplete: (success: boolean) => void;
}

const SUITS = ['♠', '♥', '♦', '♣'] as const;
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
type Suit = (typeof SUITS)[number];
type Rank = (typeof RANKS)[number];

interface PlayingCard { suit: Suit; rank: Rank; }
type Phase = 'START' | 'PLAYING' | 'ROUND_END' | 'GAME_WIN' | 'GAME_LOSE';
type RoundResult = 'WIN' | 'LOSE' | 'PUSH';

function shuffle<T>(a: T[]): T[] {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function freshDeck(): PlayingCard[] {
  return shuffle(SUITS.flatMap(suit => RANKS.map(rank => ({ suit, rank }))));
}

function handValue(hand: PlayingCard[]): number {
  let total = 0, aces = 0;
  for (const c of hand) {
    if (c.rank === 'A') { aces++; total += 11; }
    else if (['J', 'Q', 'K'].includes(c.rank)) total += 10;
    else total += parseInt(c.rank);
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}

function pickFlavor(
  r: RoundResult, pt: number, dt: number,
  pBust: boolean, dBust: boolean, isMatchEnd: boolean,
): string {
  if (pBust) {
    return isMatchEnd
      ? "One card past the edge. The house takes the night."
      : "One too many. The glass stays on the bar.";
  }
  if (r === 'WIN') {
    if (pt === 21) return "Twenty-one. The bartender sets the bottle down and nods.";
    if (pt === 20) return "Twenty. Knew exactly when to stop. That's rare in here.";
    if (dBust)     return "The house went over. Fortune favors the reckless tonight.";
    return isMatchEnd
      ? "Close enough. The night ends in your favor."
      : "Closer than the house. You take it.";
  }
  if (r === 'LOSE') {
    if (dt === 21) return "Bartender had twenty-one all along. The house always knows.";
    return isMatchEnd
      ? "The house takes the night. Some things don't change."
      : "Not this round. The bar stays quiet.";
  }
  return "Even. Neither side blinks. Deal again.";
}

function CardBack() {
  return (
    <div style={{
      width: 48, height: 66,
      background: '#1e1208',
      border: '2px solid #4a2e1a',
      borderRadius: 4,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0,
    }}>
      <div style={{
        width: 34, height: 52, borderRadius: 2,
        background: 'repeating-linear-gradient(45deg, #2e1a10 0px, #2e1a10 3px, #1a0e07 3px, #1a0e07 9px)',
        border: '1px solid #3a2014',
      }} />
    </div>
  );
}

function CardFace({ card }: { card: PlayingCard }) {
  const isRed = card.suit === '♥' || card.suit === '♦';
  const col = isRed ? '#b83030' : '#1a1a2a';
  return (
    <div style={{
      width: 48, height: 66,
      background: '#f2ece0',
      border: '2px solid #999',
      borderRadius: 4,
      position: 'relative',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0,
    }}>
      <span style={{ position: 'absolute', top: 2, left: 4, fontSize: 9, fontFamily: 'monospace', color: col, lineHeight: 1, fontWeight: 'bold' }}>
        {card.rank}
      </span>
      <span style={{ fontSize: 20, color: col, lineHeight: 1 }}>{card.suit}</span>
      <span style={{ position: 'absolute', bottom: 2, right: 4, fontSize: 9, fontFamily: 'monospace', color: col, lineHeight: 1, fontWeight: 'bold', transform: 'rotate(180deg)' }}>
        {card.rank}
      </span>
    </div>
  );
}

export function BlackjackGame({ onComplete }: Props) {
  const [deck,      setDeck]      = useState<PlayingCard[]>(() => freshDeck());
  const [pHand,     setPHand]     = useState<PlayingCard[]>([]);
  const [dHand,     setDHand]     = useState<PlayingCard[]>([]);
  const [phase,     setPhase]     = useState<Phase>('START');
  const [pWins,     setPWins]     = useState(0);
  const [dWins,     setDWins]     = useState(0);
  const [roundN,    setRoundN]    = useState(1);
  const [result,    setResult]    = useState<RoundResult | null>(null);
  const [flavor,    setFlavor]    = useState('');
  const [revealed,  setRevealed]  = useState(false);
  const [showRules, setShowRules] = useState(false);

  const resolveRound = useCallback((
    pCards: PlayingCard[], dCards: PlayingCard[], pBust: boolean,
  ) => {
    const pt = handValue(pCards);
    const dt = handValue(dCards);
    const dBust = dt > 21;

    let r: RoundResult;
    if (pBust)              r = 'LOSE';
    else if (dBust || pt > dt) r = 'WIN';
    else if (pt < dt)       r = 'LOSE';
    else                    r = 'PUSH';

    const newPW = pWins + (r === 'WIN'  ? 1 : 0);
    const newDW = dWins + (r === 'LOSE' ? 1 : 0);
    const isEnd = newPW >= 2 || newDW >= 2;

    setFlavor(pickFlavor(r, pt, dt, pBust, dBust, isEnd));
    setResult(r);
    setRevealed(true);
    setPWins(newPW);
    setDWins(newDW);

    if (newPW >= 2)      setPhase('GAME_WIN');
    else if (newDW >= 2) setPhase('GAME_LOSE');
    else { setRoundN(n => n + 1); setPhase('ROUND_END'); }
  }, [pWins, dWins]);

  const startRound = useCallback(() => {
    const d = freshDeck();
    setPHand([d[0], d[2]]);
    setDHand([d[1], d[3]]);
    setDeck(d.slice(4));
    setPhase('PLAYING');
    setResult(null);
    setFlavor('');
    setRevealed(false);
  }, []);

  const handleHit = useCallback(() => {
    const [card, ...rest] = deck;
    const newHand = [...pHand, card];
    setDeck(rest);
    setPHand(newHand);
    if (handValue(newHand) > 21) {
      setRevealed(true);
      resolveRound(newHand, dHand, true);
    }
  }, [deck, pHand, dHand, resolveRound]);

  const handleStand = useCallback(() => {
    let dCards = [...dHand];
    let d = [...deck];
    while (handValue(dCards) < 17) { dCards.push(d.shift()!); }
    setDHand(dCards);
    setDeck(d);
    resolveRound(pHand, dCards, false);
  }, [deck, dHand, pHand, resolveRound]);

  const handleRestart = () => {
    setPWins(0); setDWins(0); setRoundN(1);
    setResult(null); setFlavor(''); setRevealed(false);
    setPHand([]); setDHand([]);
    setPhase('START');
  };

  const pTotal   = handValue(pHand);
  const dVisible = dHand.length > 0 ? handValue([dHand[0]]) : 0;

  const resultColor = result === 'WIN' ? '#60c060' : result === 'LOSE' ? '#e04040' : '#c09050';

  return (
    <div className="relative flex flex-col items-center w-full select-none gap-4 px-4 py-2">

      {/* Rules overlay */}
      {showRules && (
        <div className="absolute inset-0 z-20 bg-[#0a0806]/96 flex flex-col items-center justify-center gap-5 p-8">
          <h3 className="font-pixel text-yellow-600 text-base uppercase tracking-widest">Rules</h3>
          <ul className="text-[#d8c8a8] font-pixel text-sm text-left space-y-2 max-w-sm">
            <li>• Get closer to 21 than the bartender without going over.</li>
            <li>• Number cards = face value. J Q K = 10. Ace = 1 or 11.</li>
            <li>• <span className="text-yellow-400">Hit</span> to draw. <span className="text-yellow-400">Stand</span> to end your turn.</li>
            <li>• Bartender hits under 17, stands on 17 or above.</li>
            <li>• Go over 21 and you bust — round lost.</li>
            <li>• First to win <span className="text-green-400">2 rounds</span> wins the match.</li>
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
      <div className="w-full max-w-sm flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="font-pixel text-[10px] text-[#6a5040] uppercase tracking-widest">Round {roundN}</span>
          <span className="font-pixel text-[11px] text-[#c09050]">You {pWins}</span>
          <span className="font-pixel text-[11px] text-[#7a4030]">Bar {dWins}</span>
        </div>
        <button
          onClick={() => setShowRules(true)}
          className="font-pixel text-xs border border-[#5a4231] text-[#a57b56] hover:bg-[#2a1f1a] px-2 py-0.5 tracking-widest"
        >
          ?
        </button>
      </div>

      {/* Bartender hand */}
      <div className="w-full max-w-sm">
        <p className="font-pixel text-[9px] text-[#5a3828] uppercase tracking-widest mb-2">Bartender</p>
        <div className="flex items-center gap-3">
          <div className="flex gap-1 flex-wrap">
            {dHand.map((card, i) =>
              i === 1 && !revealed
                ? <CardBack key={i} />
                : <CardFace key={i} card={card} />
            )}
          </div>
          {dHand.length > 0 && (
            <span className="font-pixel text-sm text-[#8a6040]">
              {revealed ? handValue(dHand) : `${dVisible} + ?`}
            </span>
          )}
        </div>
      </div>

      <div className="w-full max-w-sm border-t border-[#2a1810]" />

      {/* Player hand */}
      <div className="w-full max-w-sm">
        <p className="font-pixel text-[9px] text-[#5a3828] uppercase tracking-widest mb-2">You</p>
        <div className="flex items-center gap-3">
          <div className="flex gap-1 flex-wrap">
            {pHand.map((card, i) => <CardFace key={i} card={card} />)}
          </div>
          {pHand.length > 0 && (
            <span
              className="font-pixel text-sm"
              style={{ color: pTotal > 21 ? '#e04040' : pTotal >= 20 ? '#60c060' : '#c09050' }}
            >
              {pTotal}{pTotal > 21 ? ' BUST' : pTotal === 21 ? ' !' : ''}
            </span>
          )}
        </div>
      </div>

      {/* Action buttons */}
      {phase === 'START' && (
        <PixelButton onClick={startRound}>Deal Cards ▶</PixelButton>
      )}

      {phase === 'PLAYING' && (
        <div className="flex gap-3">
          {pTotal < 21 && (
            <button
              onClick={handleHit}
              className="px-6 py-2 font-pixel text-xs uppercase border-2 border-[#c07030] text-[#e09040] hover:bg-[#2a1808] tracking-widest"
            >
              Hit
            </button>
          )}
          <button
            onClick={handleStand}
            className="px-6 py-2 font-pixel text-xs uppercase border-2 border-[#5a4231] text-[#a57b56] hover:bg-[#1a1008] tracking-widest"
          >
            Stand
          </button>
        </div>
      )}

      {phase === 'ROUND_END' && (
        <div className="flex flex-col items-center gap-2">
          <p className="font-pixel text-xs tracking-widest" style={{ color: resultColor }}>
            {result === 'WIN' ? '▲ Round Won' : result === 'LOSE' ? '▼ Round Lost' : '— Push'}
          </p>
          <button
            onClick={startRound}
            className="px-5 py-2 font-pixel text-xs uppercase border-2 border-[#5a4231] text-[#a57b56] hover:bg-[#1a1008] tracking-widest"
          >
            Next Round ▶
          </button>
        </div>
      )}

      {(phase === 'GAME_WIN' || phase === 'GAME_LOSE') && (
        <div className="flex flex-col items-center gap-2">
          <p
            className="font-pixel text-base uppercase tracking-widest"
            style={{ color: phase === 'GAME_WIN' ? '#60c060' : '#e04040' }}
          >
            {phase === 'GAME_WIN' ? 'You Win' : 'House Wins'}
          </p>
          <div className="flex gap-3 mt-1">
            <button
              onClick={handleRestart}
              className="px-4 py-2 font-pixel text-xs uppercase border-2 border-[#5a4231] text-[#a57b56] hover:bg-[#1a1008] tracking-widest"
            >
              Retry
            </button>
            <PixelButton onClick={() => onComplete(phase === 'GAME_WIN')}>Continue ▶</PixelButton>
          </div>
        </div>
      )}

      {/* Bartender flavor line */}
      {flavor && (
        <p className="font-pixel text-[10px] text-[#6a5040] text-center italic max-w-xs">
          "{flavor}"
        </p>
      )}
    </div>
  );
}