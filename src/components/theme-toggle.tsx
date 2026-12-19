import React, { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Sun, Moon, Monitor } from 'lucide-react';

interface ThemeToggleProps {
  collapsed?: boolean;
}

export function ThemeToggle({ collapsed = false }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className={`h-8 rounded-[10px] bg-[#f4f5fb] dark:bg-[#0b0e1f] ${collapsed ? 'w-8' : 'w-full'}`} />
    );
  }

  if (collapsed) {
    const cycleTheme = () => {
      if (theme === 'light') setTheme('dark');
      else if (theme === 'dark') setTheme('system');
      else setTheme('light');
    };

    return (
      <button
        type="button"
        onClick={cycleTheme}
        className="w-9 h-9 flex items-center justify-center rounded-[10px] bg-[#f4f5fb] hover:bg-[#ede9fe] dark:bg-[#0b0e1f] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262] transition-colors cursor-pointer"
        title={`Theme: ${theme || 'system'} (Click to switch)`}
      >
        {theme === 'light' ? (
          <Sun className="w-4 h-4 text-amber-500" />
        ) : theme === 'dark' ? (
          <Moon className="w-4 h-4 text-[#c4b5fd]" />
        ) : (
          <Monitor className="w-4 h-4 text-[#4a5072] dark:text-[#b4bad6]" />
        )}
      </button>
    );
  }

  return (
    <div className="flex items-center justify-between p-1 bg-[#f4f5fb] dark:bg-[#0b0e1f] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] w-full text-xs">
      <button
        type="button"
        onClick={() => setTheme('light')}
        className={`flex-1 py-1 px-2 rounded-[8px] flex items-center justify-center gap-1.5 font-semibold transition-all cursor-pointer ${
          theme === 'light'
            ? 'bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-white shadow-xs border border-[#b9bfdc] dark:border-[#3a4180]'
            : 'text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white'
        }`}
        title="Light Mode"
      >
        <Sun className="w-3.5 h-3.5 text-amber-500" />
        <span className="text-[11px]">Light</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme('dark')}
        className={`flex-1 py-1 px-2 rounded-[8px] flex items-center justify-center gap-1.5 font-semibold transition-all cursor-pointer ${
          theme === 'dark'
            ? 'bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-white shadow-xs border border-[#b9bfdc] dark:border-[#3a4180]'
            : 'text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white'
        }`}
        title="Dark Mode"
      >
        <Moon className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
        <span className="text-[11px]">Dark</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme('system')}
        className={`flex-1 py-1 px-2 rounded-[8px] flex items-center justify-center gap-1.5 font-semibold transition-all cursor-pointer ${
          theme === 'system'
            ? 'bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-white shadow-xs border border-[#b9bfdc] dark:border-[#3a4180]'
            : 'text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white'
        }`}
        title="System Default"
      >
        <Monitor className="w-3.5 h-3.5 text-[#4a5072] dark:text-[#b4bad6]" />
        <span className="text-[11px]">Sys</span>
      </button>
    </div>
  );
}
