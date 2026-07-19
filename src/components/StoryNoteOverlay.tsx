import { PixelButton } from './PixelButton';

interface Props {
  noteText: string;
  onContinue: () => void;
}

export function StoryNoteOverlay({ noteText, onContinue }: Props) {
  return (
    <div className="relative w-full max-w-md aspect-[3/2] shadow-[10px_10px_0_rgba(0,0,0,0.6)] transform -rotate-1 flex flex-col items-center justify-center pointer-events-auto overflow-hidden">
      {/* note.png as the paper background */}
      <img
        src="/pic/note.png"
        alt="Note paper"
        className="absolute inset-0 w-full h-full object-cover"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Text on top of note */}
      <div className="relative z-10 px-8 py-6 flex flex-col items-center gap-6 w-full h-full justify-center">
        <p className="font-pixel text-[#3a2010] text-lg md:text-xl leading-relaxed text-center italic drop-shadow-sm">
          "{noteText}"
        </p>
        <PixelButton
          onClick={onContinue}
          className="bg-[#8c3b24] hover:bg-[#a64b32] text-[#f2dac2] border-none shadow-[3px_3px_0_#4a2e15]"
        >
          Put away note
        </PixelButton>
      </div>
    </div>
  );
}