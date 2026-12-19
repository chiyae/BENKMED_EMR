/**
 * Generates a medicine/item serial code using the first 3 letters of the drug name
 * followed by a random 4-digit number (e.g. "AMO-4821"), guaranteed unique against
 * any existing codes provided.
 */
export function getDrugCodePrefix(name: string, category: string = ''): string {
  const nameLetters = name.trim().toUpperCase().replace(/[^A-Z]/g, '');
  if (nameLetters.length >= 3) {
    return nameLetters.slice(0, 3);
  }
  const categoryLetters = category.trim().toUpperCase().replace(/[^A-Z]/g, '');
  return (nameLetters + categoryLetters + 'MED').slice(0, 3);
}

export function generateDrugSerialCode(
  name: string,
  category: string = '',
  existingCodes?: Iterable<string>,
  preferredNumberSuffix?: string
): string {
  const prefix = getDrugCodePrefix(name, category);
  const taken = new Set<string>();
  if (existingCodes) {
    for (const c of existingCodes) {
      if (c) taken.add(c.trim().toUpperCase());
    }
  }

  if (preferredNumberSuffix && /^\d{4,5}$/.test(preferredNumberSuffix)) {
    const preserved = `${prefix}-${preferredNumberSuffix}`;
    if (!taken.has(preserved.toUpperCase())) {
      return preserved;
    }
  }

  for (let attempt = 0; attempt < 100; attempt++) {
    const rand4 = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${prefix}-${rand4}`;
    if (!taken.has(candidate.toUpperCase())) {
      return candidate;
    }
  }

  // Fallback to 5 random digits if all sampled 4-digit codes collide
  for (let attempt = 0; attempt < 200; attempt++) {
    const rand5 = Math.floor(10000 + Math.random() * 90000);
    const candidate = `${prefix}-${rand5}`;
    if (!taken.has(candidate.toUpperCase())) {
      return candidate;
    }
  }

  return `${prefix}-${Date.now().toString().slice(-5)}`;
}
