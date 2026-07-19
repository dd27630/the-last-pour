import React from "react";

type PixelButtonProps = React.DetailedHTMLProps<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  HTMLButtonElement
> & {
  children: React.ReactNode;
};

export function PixelButton({
  children,
  className = "",
  disabled,
  ...props
}: PixelButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled}
      className={`px-4 py-3 font-pixel text-lg md:text-xl uppercase tracking-wider text-[#dfcdad] pixel-border pixel-border-interactive bg-[#3a2a20] 
        ${disabled ? "opacity-50 grayscale cursor-not-allowed" : "hover:bg-[#4a3629]"} 
        ${className}`}
    >
      {children}
    </button>
  );
}
