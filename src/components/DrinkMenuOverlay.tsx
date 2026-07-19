import { Drink } from '../types';

interface Props {
  drinks: Drink[];
  onSelect: (drink: Drink) => void;
}

export function DrinkMenuOverlay({ drinks, onSelect }: Props) {
  return (
    <div className="w-full max-w-lg bg-[#1c120c]/96 border-4 border-[#3a261d] shadow-[0_10px_40px_rgba(0,0,0,0.9)] flex flex-col"
         style={{ maxHeight: '50vh' }}>

      {/* Compact header */}
      <div className="text-center px-4 py-2 border-b-2 border-[#3a261d] shrink-0">
        <h2 className="text-[#dfcdad] text-lg uppercase tracking-widest font-pixel font-bold">
          Drink Menu
        </h2>
      </div>

      {/* Scrollable grid */}
      <div className="overflow-y-auto p-3">
        <div className="grid grid-cols-3 gap-2">
          {drinks.map(drink => (
            <button
              key={drink.id}
              onClick={() => onSelect(drink)}
              className={`relative flex flex-col items-center gap-1.5 p-2 border-2 transition-all
                ${drink.isPlayable
                  ? 'border-[#5a4231] bg-[#2a1f1a] hover:bg-[#3a2a20] hover:-translate-y-0.5 cursor-pointer'
                  : 'border-[#221810] bg-[#140e0b] cursor-pointer opacity-75 hover:opacity-90'
                }`}
            >
              {/* Coming soon badge */}
              {!drink.isPlayable && (
                <span className="absolute top-1 right-1 text-[8px] text-red-900 border border-red-900 px-0.5 py-px uppercase font-pixel leading-none">
                  Soon
                </span>
              )}

              {/* Drink image — fills the card */}
              <div className="w-full flex items-center justify-center" style={{ height: '90px' }}>
                {drink.image ? (
                  <img
                    src={drink.image}
                    alt={drink.name}
                    className="max-w-full max-h-full object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                ) : (
                  <div className="w-10 h-10 border-2 border-[#5a4231] bg-amber-900/30" />
                )}
              </div>

              {/* Drink name */}
              <span className={`font-pixel text-xs leading-tight text-center w-full ${
                drink.isPlayable ? 'text-[#dfcdad]' : 'text-[#6a5a4a]'
              }`}>
                {drink.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}