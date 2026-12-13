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
      <div className={`h-8 rounded-xl bg-slate-100 dark:bg-slate-800 ${collapsed ? 'w-8' : 'w-full'}`} />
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
        className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
        title={`Theme: ${theme || 'system'} (Click to switch)`}
      >
        {theme === 'light' ? (
          <Sun className="w-4 h-4 text-amber-500" />
        ) : theme === 'dark' ? (
          <Moon className="w-4 h-4 text-purple-400" />
        ) : (
          <Monitor className="w-4 h-4 text-slate-500 dark:text-slate-400" />
        )}
      </button>
    );
  }

  return (
    <div className="flex items-center justify-between p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 w-full text-xs">
      <button
        type="button"
        onClick={() => setTheme('light')}
        className={`flex-1 py-1 px-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all cursor-pointer ${
          theme === 'light'
            ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-slate-100 shadow-2xs border border-slate-200/60 dark:border-slate-500'
            : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
        title="Light Mode"
      >
        <Sun className="w-3.5 h-3.5 text-amber-500" />
        <span className="text-[11px]">Light</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme('dark')}
        className={`flex-1 py-1 px-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all cursor-pointer ${
          theme === 'dark'
            ? 'bg-slate-900 text-slate-100 shadow-2xs border border-slate-700'
            : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
        title="Dark Mode"
      >
        <Moon className="w-3.5 h-3.5 text-purple-400" />
        <span className="text-[11px]">Dark</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme('system')}
        className={`flex-1 py-1 px-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all cursor-pointer ${
          theme === 'system'
            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs border border-slate-200/60 dark:border-slate-700'
            : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
        }`}
        title="System Default"
      >
        <Monitor className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
        <span className="text-[11px]">Sys</span>
      </button>
    </div>
  );
}
