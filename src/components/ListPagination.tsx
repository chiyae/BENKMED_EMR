import React from 'react';
import { ChevronLeft, ChevronRight, Printer, ArrowUpDown } from 'lucide-react';

export interface ListPaginationProps {
  totalItems: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  itemsPerPage: number;
  onItemsPerPageChange: (itemsPerPage: number) => void;
  pageSizeOptions?: number[];
  onPrint?: () => void;
  sortOrder?: 'asc' | 'desc';
  onSortOrderChange?: (order: 'asc' | 'desc') => void;
  className?: string;
  itemLabel?: string;
}

export const ListPagination: React.FC<ListPaginationProps> = ({
  totalItems,
  currentPage,
  onPageChange,
  itemsPerPage,
  onItemsPerPageChange,
  pageSizeOptions = [10, 25, 50, 100],
  onPrint = () => window.print(),
  sortOrder,
  onSortOrderChange,
  className = '',
  itemLabel = 'items',
}) => {
  const isAll = itemsPerPage >= 99999;
  const effectivePerPage = isAll ? Math.max(totalItems, 1) : itemsPerPage;
  const totalPages = isAll ? 1 : Math.ceil(totalItems / effectivePerPage) || 1;
  
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * effectivePerPage + 1;
  const endItem = isAll ? totalItems : Math.min(currentPage * effectivePerPage, totalItems);

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 pt-3 pb-1 text-xs border-t border-[#d9dcee] dark:border-[#2c3262] no-print ${className}`}>
      {/* Left: Summary, Items Per Page & Sort Order */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-[#4a5072] dark:text-[#b4bad6] font-medium tabular-nums">
          Showing <span className="font-bold text-[#1a1d33] dark:text-white">{startItem}–{endItem}</span> of <span className="font-bold text-[#1a1d33] dark:text-white">{totalItems}</span> {itemLabel}
        </span>

        <div className="flex items-center gap-1.5">
          <span className="text-[#4a5072] dark:text-[#b4bad6] font-medium text-[11px]">Per page:</span>
          <select
            value={isAll ? '999999' : itemsPerPage.toString()}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              onItemsPerPageChange(val);
              onPageChange(1);
            }}
            className="px-2 py-1 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] cursor-pointer"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
            <option value="999999">All</option>
          </select>
        </div>

        {sortOrder && onSortOrderChange && (
          <button
            type="button"
            onClick={() => onSortOrderChange(sortOrder === 'asc' ? 'desc' : 'asc')}
            className="px-2.5 py-1 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
            title="Toggle Alphabetical Order"
          >
            <ArrowUpDown className="w-3 h-3 text-[#4a5072] dark:text-[#b4bad6]" />
            <span>{sortOrder === 'asc' ? 'A–Z' : 'Z–A'}</span>
          </button>
        )}
      </div>

      {/* Right: Page Navigation & Print Button */}
      <div className="flex items-center gap-2">
        {onPrint && (
          <button
            type="button"
            onClick={onPrint}
            className="px-2.5 py-1 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            title="Print List"
          >
            <Printer className="w-3.5 h-3.5 text-[#5b3fd0] dark:text-[#c4b5fd]" />
            <span>Print List</span>
          </button>
        )}

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={currentPage <= 1 || isAll}
            onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
            className="px-2.5 py-1 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] font-semibold transition-colors cursor-pointer flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>

          <span className="font-mono tabular-nums font-bold px-2 text-[#1a1d33] dark:text-[#e8eaf6] text-xs">
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            disabled={currentPage >= totalPages || isAll}
            onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
            className="px-2.5 py-1 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] font-semibold transition-colors cursor-pointer flex items-center gap-1"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Universal alphabetical sorting helper function for arrays
 */
export function sortAlphabetically<T>(
  items: T[],
  getKey: (item: T) => string = (item) => String(item),
  order: 'asc' | 'desc' = 'asc'
): T[] {
  return [...items].sort((a, b) => {
    const keyA = getKey(a).toLowerCase();
    const keyB = getKey(b).toLowerCase();
    const cmp = keyA.localeCompare(keyB, undefined, { sensitivity: 'base', numeric: true });
    return order === 'asc' ? cmp : -cmp;
  });
}
