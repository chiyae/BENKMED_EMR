import { InventoryItem, LocalPurchaseOrder, Vendor, VendorPriceQuote } from '../types';

export interface CheapestAssignment {
  bestQuote: VendorPriceQuote;
  vendor: Vendor | undefined;
  isTied: boolean;
  tiedVendorIds: string[];
  sortedQuotes: VendorPriceQuote[];
}

/**
 * Computes the cheapest compared quote for each inventory item across `comparedVendorIds`.
 * When multiple vendors quote the exact same lowest price for an item, ties are broken in
 * favour of the vendor with the most winning/cheapest items overall to minimize separate LPOs.
 */
export function computeCheapestVendorAssignments(
  inventory: InventoryItem[],
  vendorQuotes: VendorPriceQuote[],
  vendors: Vendor[],
  comparedVendorIds: string[]
): Record<string, CheapestAssignment> {
  const comparedSet = new Set(comparedVendorIds);
  if (comparedSet.size === 0) return {};

  const vendorMap = new Map(vendors.map(v => [v.id, v]));
  const totalQuoteCount: Record<string, number> = {};
  const soleWinCount: Record<string, number> = {};
  const assignedCount: Record<string, number> = {};

  interface ItemCandidate {
    item: InventoryItem;
    quotes: VendorPriceQuote[];
    minPrice: number;
    tiedQuotes: VendorPriceQuote[];
  }

  const itemCandidates: ItemCandidate[] = [];

  for (const item of inventory) {
    const quotes = vendorQuotes.filter(
      q => q.itemId === item.id && q.pricePerUnit > 0 && comparedSet.has(q.vendorId)
    );
    if (quotes.length === 0) continue;

    for (const q of quotes) {
      totalQuoteCount[q.vendorId] = (totalQuoteCount[q.vendorId] || 0) + 1;
    }

    let minPrice = Infinity;
    for (const q of quotes) {
      if (q.pricePerUnit < minPrice) minPrice = q.pricePerUnit;
    }
    const tiedQuotes = quotes.filter(q => q.pricePerUnit === minPrice);

    itemCandidates.push({ item, quotes, minPrice, tiedQuotes });
  }

  const result: Record<string, CheapestAssignment> = {};
  const tiedItems: ItemCandidate[] = [];

  // Pass 1: Assign all items with a strictly unique lowest quote first.
  for (const entry of itemCandidates) {
    if (entry.tiedQuotes.length === 1) {
      const winner = entry.tiedQuotes[0];
      soleWinCount[winner.vendorId] = (soleWinCount[winner.vendorId] || 0) + 1;
      assignedCount[winner.vendorId] = (assignedCount[winner.vendorId] || 0) + 1;
      const sortedQuotes = [...entry.quotes].sort((a, b) => {
        if (a.pricePerUnit !== b.pricePerUnit) return a.pricePerUnit - b.pricePerUnit;
        return (vendorMap.get(a.vendorId)?.name || '').localeCompare(vendorMap.get(b.vendorId)?.name || '');
      });
      result[entry.item.id] = {
        bestQuote: winner,
        vendor: vendorMap.get(winner.vendorId),
        isTied: false,
        tiedVendorIds: [winner.vendorId],
        sortedQuotes
      };
    } else {
      tiedItems.push(entry);
    }
  }

  // Pass 2: Break price ties toward the vendor with the most winning items overall.
  tiedItems.sort((a, b) => {
    if (a.tiedQuotes.length !== b.tiedQuotes.length) return a.tiedQuotes.length - b.tiedQuotes.length;
    return a.item.name.localeCompare(b.item.name) || a.item.id.localeCompare(b.item.id);
  });

  for (const entry of tiedItems) {
    const sortedTied = [...entry.tiedQuotes].sort((a, b) => {
      const assignDiff = (assignedCount[b.vendorId] || 0) - (assignedCount[a.vendorId] || 0);
      if (assignDiff !== 0) return assignDiff;
      const soleDiff = (soleWinCount[b.vendorId] || 0) - (soleWinCount[a.vendorId] || 0);
      if (soleDiff !== 0) return soleDiff;
      const quoteDiff = (totalQuoteCount[b.vendorId] || 0) - (totalQuoteCount[a.vendorId] || 0);
      if (quoteDiff !== 0) return quoteDiff;
      const nameCmp = (vendorMap.get(a.vendorId)?.name || '').localeCompare(vendorMap.get(b.vendorId)?.name || '');
      if (nameCmp !== 0) return nameCmp;
      return a.vendorId.localeCompare(b.vendorId);
    });

    const winner = sortedTied[0];
    assignedCount[winner.vendorId] = (assignedCount[winner.vendorId] || 0) + 1;

    const sortedQuotes = [...entry.quotes].sort((a, b) => {
      if (a.vendorId === winner.vendorId && b.vendorId !== winner.vendorId) return -1;
      if (b.vendorId === winner.vendorId && a.vendorId !== winner.vendorId) return 1;
      if (a.pricePerUnit !== b.pricePerUnit) return a.pricePerUnit - b.pricePerUnit;
      return (vendorMap.get(a.vendorId)?.name || '').localeCompare(vendorMap.get(b.vendorId)?.name || '');
    });

    result[entry.item.id] = {
      bestQuote: winner,
      vendor: vendorMap.get(winner.vendorId),
      isTied: true,
      tiedVendorIds: entry.tiedQuotes.map(q => q.vendorId),
      sortedQuotes
    };
  }

  return result;
}

/**
 * Returns the next unused sequential number for LPO-YYYY-NNN in the given year.
 */
export function getNextLpoSequenceStart(existingLpos: LocalPurchaseOrder[], year: number): number {
  const prefix = `LPO-${year}-`;
  let maxSeq = 0;
  for (const lpo of existingLpos) {
    for (const candidate of [lpo.lpoNumber, lpo.id]) {
      if (typeof candidate === 'string' && candidate.startsWith(prefix)) {
        const parsed = parseInt(candidate.slice(prefix.length), 10);
        if (!Number.isNaN(parsed) && parsed > maxSeq) {
          maxSeq = parsed;
        }
      }
    }
  }
  return maxSeq + 1;
}
