const fs = require('fs');

const path = 'c:/Users/Bernard Kasinja/Desktop/OPD Full app/opd-clinic-portal (1)/src/components/BillingFinance.tsx';
let lines = fs.readFileSync(path, 'utf8').split('\n');

for (let i = 0; i < 2400; i++) {
  let line = lines[i];

  const addClass = (regexStr, classToAdd) => {
    const regex = new RegExp(`\\b${regexStr}\\b(?!\\s+dark:[a-z0-9/-]+)`, 'g');
    if (line.match(regex)) {
      line = line.replace(regex, `${regexStr} ${classToAdd}`);
    }
  };

  const bgWhiteRegex = /\bbg-white\b(?!\s+dark:bg-[a-z0-9/-]+)/g;
  if (line.match(bgWhiteRegex)) {
    if (line.includes('<input') || line.includes('<select') || line.includes('px-3 py-2') || line.includes('rounded-md border')) {
      line = line.replace(bgWhiteRegex, 'bg-white dark:bg-slate-900');
    } else {
      line = line.replace(bgWhiteRegex, 'bg-white dark:bg-slate-800');
    }
  }

  addClass('text-gray-900', 'dark:text-slate-100');
  addClass('text-slate-900', 'dark:text-slate-100');
  addClass('text-gray-800', 'dark:text-slate-200');
  addClass('text-slate-800', 'dark:text-slate-200');
  addClass('text-gray-700', 'dark:text-slate-300');
  addClass('text-slate-700', 'dark:text-slate-300');
  addClass('text-gray-600', 'dark:text-slate-400');
  addClass('text-slate-600', 'dark:text-slate-400');
  addClass('text-gray-500', 'dark:text-slate-400');
  addClass('text-slate-500', 'dark:text-slate-400');
  addClass('text-gray-400', 'dark:text-slate-500');
  addClass('text-slate-400', 'dark:text-slate-500');

  addClass('border-gray-200', 'dark:border-slate-700');
  addClass('border-slate-200', 'dark:border-slate-700');
  addClass('border-gray-100', 'dark:border-slate-700');
  addClass('border-slate-100', 'dark:border-slate-700');
  addClass('border-gray-300', 'dark:border-slate-600');
  addClass('border-slate-300', 'dark:border-slate-600');

  addClass('bg-gray-50', 'dark:bg-slate-900/50');
  addClass('bg-slate-50', 'dark:bg-slate-900/50');
  addClass('bg-gray-100', 'dark:bg-slate-800');
  addClass('bg-slate-100', 'dark:bg-slate-800');

  addClass('hover:bg-gray-50', 'dark:hover:bg-slate-700/50');
  addClass('hover:bg-slate-50', 'dark:hover:bg-slate-700/50');
  addClass('hover:bg-gray-100', 'dark:hover:bg-slate-700');
  addClass('hover:bg-slate-100', 'dark:hover:bg-slate-700');

  addClass('divide-gray-100', 'dark:divide-slate-700');
  addClass('divide-slate-100', 'dark:divide-slate-700');
  addClass('divide-gray-200', 'dark:divide-slate-700');
  addClass('divide-slate-200', 'dark:divide-slate-700');

  addClass('bg-emerald-50', 'dark:bg-emerald-950/60');
  addClass('bg-purple-50', 'dark:bg-purple-950/60');
  addClass('bg-rose-50', 'dark:bg-rose-950/60');
  addClass('bg-amber-50', 'dark:bg-amber-950/60');
  addClass('bg-blue-50', 'dark:bg-blue-950/60');
  addClass('bg-teal-50', 'dark:bg-teal-950/60');
  addClass('bg-sky-50', 'dark:bg-sky-950/60');
  addClass('bg-orange-50', 'dark:bg-orange-950/60');

  addClass('border-emerald-100', 'dark:border-emerald-800/50');
  addClass('border-purple-100', 'dark:border-purple-800/50');
  addClass('border-rose-100', 'dark:border-rose-800/50');
  addClass('border-amber-100', 'dark:border-amber-800/50');
  addClass('border-blue-100', 'dark:border-blue-800/50');

  addClass('text-emerald-700', 'dark:text-emerald-300');
  addClass('text-purple-700', 'dark:text-purple-300');
  addClass('text-purple-800', 'dark:text-purple-300');
  addClass('text-rose-700', 'dark:text-rose-300');
  addClass('text-amber-700', 'dark:text-amber-300');
  addClass('text-blue-700', 'dark:text-blue-300');

  lines[i] = line;
}

fs.writeFileSync(path, lines.join('\n'));
console.log('Fixed classes!');
