import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  title: string;
  onExit: () => void;
}

export function MiniGameShell({ children, title, onExit }: Props) {
  return (
    <div className="w-full bg-[#1c120c] border-8 border-[#2e231d] flex flex-col shadow-[0_20px_50px_rgba(0,0,0,0.8)] z-40 relative" style={{ minHeight: '80vh', maxHeight: '92vh' }}>
      <div className="bg-[#2a1f1a] p-2 border-b-4 border-[#3a261d] flex justify-between items-center pl-4 pr-1">
        <h2 className="text-[#dfcdad] text-xl uppercase tracking-widest font-pixel">{title}</h2>
        <button 
          onClick={onExit}
          className="text-red-500 hover:text-red-400 hover:bg-black/80 font-pixel font-bold uppercase tracking-widest text-sm bg-black/50 px-3 py-1 border-2 border-red-900 cursor-pointer"
        >
          X EXIT
        </button>
      </div>
      <div className="flex-1 relative overflow-y-auto bg-[#140e0b] flex flex-col p-4 items-center justify-center">
        {children}
      </div>
    </div>
  );
}
