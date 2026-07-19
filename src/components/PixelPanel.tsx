import { ReactNode } from 'react';

export function PixelPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-[#1c120c] border-8 border-[#3a261d] p-6 shadow-[0_20px_40px_rgba(0,0,0,0.9)] text-[#dfcdad] ${className}`}>
      {children}
    </div>
  );
}
