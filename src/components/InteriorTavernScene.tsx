import { ReactNode, KeyboardEvent, useRef, useEffect } from 'react';
import { ChatEntry } from '../types';
import { VoiceControls } from './VoiceControls';

interface Props {
  children?: ReactNode;
  isAtBar: boolean;
  hidePanel?: boolean;
  onApproachBar: () => void;
  chatLog: ChatEntry[];
  narratorLine: string;
  isThinking: boolean;
  playerInput: string;
  onPlayerInput: (val: string) => void;
  onPlayerSubmit: () => void;
  showPlayerControls: boolean;
  menuOpen: boolean;
  onToggleMenu: () => void;
  orderReady: boolean;
  onStartGame: () => void;
}

export function InteriorTavernScene({
  children,
  isAtBar,
  hidePanel = false,
  onApproachBar,
  chatLog,
  narratorLine,
  isThinking,
  playerInput,
  onPlayerInput,
  onPlayerSubmit,
  showPlayerControls,
  menuOpen,
  onToggleMenu,
  orderReady,
  onStartGame,
}: Props) {
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = chatContainerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chatLog, isThinking]);

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') onPlayerSubmit();
  };

  const lastBartenderLine =
    [...chatLog].reverse().find(e => e.type === 'bartender')?.text ?? '';

  // Dialogue panel height — used to offset narrator and children
  const PANEL_H = (isAtBar && !hidePanel) ? 'calc(46% - 0px)' : '0px';

  return (
    <div className="w-full h-screen relative overflow-hidden bg-black">

      {/* ── FULL-SCREEN BAR BACKGROUND ── */}
      <img
        src="/pic/bar.png"
        alt="Bar interior"
        className="absolute inset-0 w-full h-full object-cover"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* ── BARTENDER CHARACTER ── */}
      {/* human1 in lobby view, human once at bar / in conversation */}
      <div
        className="absolute left-1/2 -translate-x-1/2 z-10 flex items-end justify-center transition-all duration-300"
        style={{
          bottom: PANEL_H,
          height: '55%',
        }}
      >
        <img
          src={isAtBar ? '/pic/human.png' : '/pic/human1.png'}
          alt="Bartender"
          className="h-full w-auto object-contain"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      {/* ── BAR COUNTER CLICK ZONE (INTERIOR / lobby mode only) ── */}
      {!isAtBar && (
        <div
          className="absolute bottom-0 left-0 right-0 z-20 cursor-pointer group flex items-center justify-center hover:bg-yellow-400/10 transition-colors"
          style={{ height: '28%' }}
          onClick={onApproachBar}
        >
          <span className="font-pixel text-yellow-400/0 group-hover:text-yellow-400/90 text-base tracking-widest transition-all duration-200 select-none drop-shadow-[0_2px_6px_rgba(0,0,0,1)]">
            ▲ APPROACH THE BAR
          </span>
        </div>
      )}

      {/* ── NARRATOR CAPTION (subtle overlay, never spoken) ── */}
      {narratorLine && (
        <div
          className="absolute left-0 right-0 z-30 px-6 py-1 bg-black/40 flex justify-center"
          style={{ bottom: isAtBar ? PANEL_H : '1rem' }}
        >
          <p className="font-pixel text-[#c8a87a]/80 text-xs italic text-center tracking-wide drop-shadow">
            ✦ {narratorLine}
          </p>
        </div>
      )}

      {/* ── CENTERED PLAY GAME PROMPT (shown after ordering) ── */}
      {orderReady && !children && (
        <div
          className="absolute left-0 right-0 z-40 flex items-center justify-center pointer-events-none"
          style={{ top: 0, bottom: PANEL_H }}
        >
          <button
            onClick={onStartGame}
            className="pointer-events-auto px-8 py-4 font-pixel text-xl uppercase tracking-widest text-yellow-300 border-4 border-yellow-600 bg-black/70 hover:bg-yellow-900/60 animate-pulse shadow-[0_0_30px_rgba(200,150,0,0.4)] transition-colors"
          >
            ▶ PLAY GAME
          </button>
        </div>
      )}

      {/* ── OVERLAYS: menu, minigame, story note ── */}
      {children && (
        <div
          className="absolute left-0 right-0 z-40 flex items-center justify-center p-4 pointer-events-none"
          style={{ top: 0, bottom: isAtBar ? PANEL_H : 0 }}
        >
          <div className="pointer-events-auto w-full flex items-center justify-center">
            {children}
          </div>
        </div>
      )}

      {/* ── DIALOGUE PANEL (slides up from bottom when at bar) ── */}
      {isAtBar && !hidePanel && (
        <div
          className="absolute bottom-0 left-0 right-0 z-50 bg-[#1a1210]/95 border-t-8 border-[#2e231d] flex flex-col shadow-[0_-10px_40px_rgba(0,0,0,0.7)]"
          style={{ height: '46%', maxHeight: '300px' }}
        >
          {/* Panel header */}
          <div className="flex justify-between items-center px-4 pt-3 pb-2 border-b-2 border-[#2e231d] shrink-0">
            <h3 className="text-yellow-700 font-pixel font-bold text-base uppercase tracking-widest">
              Late Night Tavern
            </h3>
            <VoiceControls lastLine={lastBartenderLine} />
          </div>

          {/* Chat log — scrollable */}
          <div
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto px-4 py-2 flex flex-col gap-2 min-h-0"
          >
            {chatLog.map((entry, i) =>
              entry.type === 'bartender' ? (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-yellow-700/70 font-pixel text-xs shrink-0 mt-0.5 select-none">▌</span>
                  <p className="text-[#e8dcc7] font-pixel text-sm md:text-base leading-relaxed">
                    {entry.text}
                  </p>
                </div>
              ) : (
                <div key={i} className="flex items-start gap-2 justify-end">
                  <p className="text-[#b8a88a]/80 font-pixel text-sm md:text-base leading-relaxed text-right italic">
                    {entry.text}
                  </p>
                  <span className="text-[#a57b56]/40 font-pixel text-xs shrink-0 mt-0.5 select-none">◀</span>
                </div>
              )
            )}

            {isThinking && (
              <div className="flex items-center gap-2">
                <span className="text-yellow-700/70 font-pixel text-xs shrink-0 select-none">▌</span>
                <span className="text-[#e8dcc7]/40 font-pixel text-sm animate-pulse">...</span>
              </div>
            )}
          </div>

          {/* Input + action controls */}
          {showPlayerControls && (
            <div className="px-4 pb-3 pt-2 border-t-2 border-[#2e231d] shrink-0 flex flex-col gap-2">
              <div className="flex gap-2 items-stretch">
                <input
                  type="text"
                  value={playerInput}
                  onChange={e => onPlayerInput(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder="Say something..."
                  maxLength={120}
                  autoFocus
                  className="flex-1 bg-[#0d0906] border-4 border-[#2e231d] focus:border-[#5a4231] text-[#e8dcc7] font-pixel text-sm px-3 py-2 focus:outline-none placeholder-[#5a4231]"
                />
                <button
                  onClick={onPlayerSubmit}
                  disabled={!playerInput.trim()}
                  className="px-4 py-2 font-pixel text-sm uppercase bg-[#4a3629] border-4 border-[#3a261d] text-[#dfcdad] hover:bg-[#5a4231] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  Say it ▶
                </button>
              </div>

              <div className="flex gap-3 flex-wrap items-center">
                <button
                  onClick={onToggleMenu}
                  className={`px-3 py-1 font-pixel text-xs uppercase border-2 tracking-widest transition-colors ${
                    menuOpen
                      ? 'border-yellow-600 text-yellow-500 bg-yellow-900/20'
                      : 'border-[#5a4231] text-[#a57b56] hover:bg-[#2a1f1a]'
                  }`}
                >
                  {menuOpen ? 'Close Menu ✕' : 'See Menu ▼'}
                </button>

                {orderReady && (
                  <button
                    onClick={onStartGame}
                    className="px-3 py-1 font-pixel text-xs uppercase border-2 border-yellow-600 text-yellow-400 hover:bg-yellow-900/30 tracking-widest animate-pulse"
                  >
                    Play Game ▶
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}