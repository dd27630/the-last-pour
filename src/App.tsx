import { useState, useRef, useCallback, useEffect } from 'react';
import { DRINKS, Drink, ChatEntry } from './types';
import { callBartender, ConversationTurn } from './utils/api';
import { speakText, stopSpeaking } from './utils/speech';
import { startTavernAudio, enterMinigame, exitMinigame } from './utils/audio';

import { ExteriorTavernScene } from './components/ExteriorTavernScene';
import { InteriorTavernScene } from './components/InteriorTavernScene';
import { DrinkMenuOverlay } from './components/DrinkMenuOverlay';
import { MiniGameShell } from './components/MiniGameShell';
import { StoryNoteOverlay } from './components/StoryNoteOverlay';
import { HighOrLowGame } from './components/games/HighOrLowGame';
import { EqualPartsGame } from './components/games/EqualPartsGame';
import { RumorMatchGame } from './components/games/RumorMatchGame';
import { CityInPiecesGame } from './components/games/CityInPiecesGame';
import { BlackjackGame } from './components/games/BlackjackGame';
import { BathroomEscapeGame } from './components/games/BathroomEscapeGame';

type GameState = 'EXTERIOR' | 'INTERIOR' | 'AT_BAR' | 'MINIGAME' | 'STORY_NOTE';

const MAX_HISTORY_TURNS = 3; // last 3 exchanges = 6 entries
const IDLE_TIMEOUT_MS = 18000;

function appendHistory(
  prev: ConversationTurn[],
  userMsg: string,
  bartenderReply: string,
): ConversationTurn[] {
  return [
    ...prev,
    { role: 'user' as const, text: userMsg },
    { role: 'bartender' as const, text: bartenderReply },
  ].slice(-(MAX_HISTORY_TURNS * 2));
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('EXTERIOR');
  const [chatLog, setChatLog] = useState<ChatEntry[]>([]);
  const [narratorLine, setNarratorLine] = useState('');
  const [playerInput, setPlayerInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [orderReady, setOrderReady] = useState(false);
  const [selectedDrink, setSelectedDrink] = useState<Drink | null>(null);
  const [history, setHistory] = useState<ConversationTurn[]>([]);
  const [turnCount, setTurnCount] = useState(0);

  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isThinkingRef = useRef(false);
  const menuOpenRef = useRef(false);
  const gameStateRef = useRef<GameState>('EXTERIOR');

  useEffect(() => { isThinkingRef.current = isThinking; }, [isThinking]);
  useEffect(() => { menuOpenRef.current = menuOpen; }, [menuOpen]);
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);

  const clearIdle = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
  }, []);

  const IDLE_NUDGES = [
    "Take your time.",
    "Let me know when you're ready.",
    "Menu's right there if you want a look.",
    "No rush.",
    "Something on your mind?",
  ];

  const scheduleIdle = useCallback((_currentHistory: ConversationTurn[], _currentTurnCount: number) => {
    clearIdle();
    idleTimerRef.current = setTimeout(() => {
      if (gameStateRef.current !== 'AT_BAR' || isThinkingRef.current || menuOpenRef.current) return;
      const line = IDLE_NUDGES[Math.floor(Math.random() * IDLE_NUDGES.length)];
      setChatLog(prev => [...prev, { type: 'bartender', text: line, source: 'fallback' as const }]);
      speakText(line);
      setMenuOpen(true);
    }, IDLE_TIMEOUT_MS);
  }, [clearIdle]);

  // ── Scene transitions ──

  const handleEnterTavern = () => {
    setGameState('INTERIOR');
    setNarratorLine('You push open the heavy door. The smell of oak and whiskey pulls you in.');
    startTavernAudio();
  };

  const handleApproachBar = async () => {
    setGameState('AT_BAR');
    setNarratorLine('You pull up a stool and settle in.');
    setIsThinking(true);

    const resp = await callBartender(
      '[a customer just sat down at the bar]',
      'First interaction of the night. Brief, natural greeting — no need to mention drinks yet.',
      [],
      0,
    );

    setChatLog([{ type: 'bartender', text: resp.bartenderText, source: resp.source }]);
    speakText(resp.bartenderText);
    const freshHistory = appendHistory([], '[sat down]', resp.bartenderText);
    setHistory(freshHistory);
    setTurnCount(1);
    setIsThinking(false);
    if (resp.revealMenu && !menuOpen) setMenuOpen(true);
    scheduleIdle(freshHistory, 1);
  };

  // ── Player sends a message ──

  const handlePlayerMessage = async () => {
    const text = playerInput.trim();
    if (!text || isThinking) return;
    setPlayerInput('');
    clearIdle();

    setChatLog(prev => [...prev, { type: 'player', text }]);
    setIsThinking(true);

    const nextTurnCount = turnCount + 1;
    const resp = await callBartender(text, undefined, history, nextTurnCount);

    setChatLog(prev => [...prev, { type: 'bartender', text: resp.bartenderText, source: resp.source }]);
    speakText(resp.bartenderText);
    const newHistory = appendHistory(history, text, resp.bartenderText);
    setHistory(newHistory);
    setTurnCount(nextTurnCount);
    setIsThinking(false);
    if (resp.revealMenu && !menuOpen) setMenuOpen(true);
    scheduleIdle(newHistory, nextTurnCount);
  };

  // ── Drink selection ──

  const handleSelectDrink = async (drink: Drink) => {
    setSelectedDrink(drink);
    setMenuOpen(false);
    clearIdle();
    setIsThinking(true);
    setOrderReady(false);

    const playerMsg = `I'll have a ${drink.name}.`;
    setChatLog(prev => [...prev, { type: 'player', text: playerMsg }]);

    const ctx = drink.isPlayable
      ? `Player ordered ${drink.name}. It's available. React naturally — maybe mention there's a small wager involved.`
      : `Player asked for ${drink.name}. Not in stock tonight. Brief, genuine — suggest they pick something else.`;

    const nextTurnCount = turnCount + 1;
    const resp = await callBartender(playerMsg, ctx, history, nextTurnCount);

    setChatLog(prev => [...prev, { type: 'bartender', text: resp.bartenderText, source: resp.source }]);
    speakText(resp.bartenderText);
    const newHistory = appendHistory(history, playerMsg, resp.bartenderText);
    setHistory(newHistory);
    setTurnCount(nextTurnCount);
    setIsThinking(false);

    if (drink.isPlayable) {
      setOrderReady(true);
      setNarratorLine(`You ordered: ${drink.name}`);
    } else {
      setNarratorLine(`${drink.name} isn't available tonight.`);
      setTimeout(() => setMenuOpen(true), 1800);
    }
  };

  const handleStartGame = () => {
    if (!selectedDrink?.isPlayable) return;
    clearIdle();
    setOrderReady(false);
    setMenuOpen(false);
    enterMinigame();
    setGameState('MINIGAME');
  };

  // ── Game complete → story note ──

  const handleGameComplete = (_success: boolean) => {
    stopSpeaking();
    exitMinigame();
    setGameState('STORY_NOTE');
  };

  // ── Close story note → back to conversation ──

  const handleCloseNote = async () => {
    setGameState('AT_BAR');
    setNarratorLine('You fold the note and slip it into your pocket.');
    setOrderReady(false);
    setIsThinking(true);

    const nextTurnCount = turnCount + 1;
    const resp = await callBartender(
      '[sets the empty glass on the counter]',
      `Player just finished a game to earn their ${selectedDrink?.name ?? 'drink'} and read the story note. Ask how the game went or offer another round.`,
      history,
      nextTurnCount,
    );

    setChatLog(prev => [...prev, { type: 'bartender', text: resp.bartenderText, source: resp.source }]);
    speakText(resp.bartenderText);
    const newHistory = appendHistory(history, '[finished the game]', resp.bartenderText);
    setHistory(newHistory);
    setTurnCount(nextTurnCount);
    setIsThinking(false);
    scheduleIdle(newHistory, nextTurnCount);
  };

  const renderGame = () => {
    switch (selectedDrink?.gameId) {
      case 'high_low':
        return <HighOrLowGame onComplete={handleGameComplete} />;
      case 'equal_parts':
        return <EqualPartsGame onComplete={handleGameComplete} />;
      case 'rumor_match':
        return <RumorMatchGame onComplete={handleGameComplete} />;
      case 'city_pieces':
        return <CityInPiecesGame onComplete={handleGameComplete} />;
      case 'blackjack':
        return <BlackjackGame onComplete={handleGameComplete} />;
      case 'bathroom_escape':
        return <BathroomEscapeGame onComplete={handleGameComplete} />;
      default:
        return null;
    }
  };

  if (gameState === 'EXTERIOR') {
    return <ExteriorTavernScene onEnter={handleEnterTavern} />;
  }

  const showPlayerControls = gameState === 'AT_BAR' && !isThinking;

  return (
    <InteriorTavernScene
      isAtBar={gameState !== 'INTERIOR'}
      hidePanel={gameState === 'MINIGAME' || gameState === 'STORY_NOTE'}
      onApproachBar={handleApproachBar}
      chatLog={chatLog}
      narratorLine={narratorLine}
      isThinking={isThinking}
      playerInput={playerInput}
      onPlayerInput={setPlayerInput}
      onPlayerSubmit={handlePlayerMessage}
      showPlayerControls={showPlayerControls}
      menuOpen={menuOpen}
      onToggleMenu={() => setMenuOpen(v => !v)}
      orderReady={orderReady}
      onStartGame={handleStartGame}
    >
      {menuOpen && (
        <DrinkMenuOverlay drinks={DRINKS} onSelect={handleSelectDrink} />
      )}

      {gameState === 'MINIGAME' && (
        <MiniGameShell
          title={`${selectedDrink?.name ?? 'Drink'} Challenge`}
          onExit={() => { clearIdle(); exitMinigame(); setGameState('AT_BAR'); }}
        >
          {renderGame()}
        </MiniGameShell>
      )}

      {gameState === 'STORY_NOTE' && (
        <StoryNoteOverlay
          noteText={selectedDrink?.storyNote ?? 'A worn piece of paper.'}
          onContinue={handleCloseNote}
        />
      )}
    </InteriorTavernScene>
  );
}