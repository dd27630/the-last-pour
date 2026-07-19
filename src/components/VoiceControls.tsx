import { useState } from "react";
import { Volume2, VolumeX, Play } from "lucide-react";
import { isMuted, setMute, speakText } from "../utils/speech";

export function VoiceControls({ lastLine }: { lastLine: string }) {
  const [muted, setLocalMuted] = useState(isMuted());

  // -> HOW MUTE/UNMUTE WORKS: We toggle the local state and the global speech utility mute flag.
  const toggleMute = () => {
    const newVal = !muted;
    setLocalMuted(newVal);
    setMute(newVal);
  };

  // -> HOW TO REPLAY THE LATEST BARTENDER LINE: Call the speech utility with the passed lastLine prop.
  const replay = () => {
    if (lastLine) speakText(lastLine);
  };

  return (
    <div className="flex gap-4 items-center">
      <button
        onClick={toggleMute}
        className="p-3 pixel-border pixel-border-interactive bg-[#2a1f1a] hover:bg-[#3a2a20] text-[#dfcdad]"
        title={muted ? "Unmute Voice" : "Mute Voice"}
      >
        {muted ? <VolumeX size={24} /> : <Volume2 size={24} />}
      </button>
      {lastLine && (
        <button
          onClick={replay}
          className="p-3 pixel-border pixel-border-interactive bg-[#2a1f1a] hover:bg-[#3a2a20] text-[#dfcdad]"
          title="Replay Voice (Click this if autoplay was blocked)"
        >
          <Play size={24} />
        </button>
      )}
    </div>
  );
}
