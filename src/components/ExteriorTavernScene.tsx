import { PixelButton } from './PixelButton';

export function ExteriorTavernScene({ onEnter }: { onEnter: () => void }) {
  return (
    <div
      className="w-full h-screen relative overflow-hidden cursor-pointer group"
      onClick={onEnter}
    >
      {/* Full-screen tavern exterior */}
      <img
        src="/pic/tavern.png"
        alt="Tavern exterior"
        className="absolute inset-0 w-full h-full object-cover"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Subtle hover darkening */}
      <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors" />

      {/* Enter prompt — bottom center */}
      <div className="absolute bottom-10 left-0 right-0 flex justify-center z-10">
        <PixelButton className="animate-pulse shadow-[0_0_20px_rgba(0,0,0,0.9)]">
          Click to Enter
        </PixelButton>
      </div>
    </div>
  );
}