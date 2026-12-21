import type { InventoryItem } from '../types';

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

function isDepoImMethod(value: string) {
  return (
    /depo|medroxyprogesterone|dmpa[\s/-]*im/i.test(value) &&
    !/sayana|dmpa[\s/-]*sc|subcutaneous|self[\s-]?inject/i.test(value)
  );
}

function getDepoMatchScore(item: InventoryItem) {
  const identity = [
    item.name,
    item.genericName,
    item.dosageForm,
    item.route,
    item.composition,
    item.strengthValue,
    item.strengthUnit,
    item.concentration,
  ]
    .filter((value) => value !== undefined && value !== null)
    .join(' ');
  const identityLower = identity.toLowerCase();
  const routeAndForm = `${item.route || ''} ${item.dosageForm || ''} ${item.name}`.toLowerCase();
  const isInjection = /inject|vial|intramuscular|\bim\b/i.test(routeAndForm);
  const has150mgStrength =
    /150\s*mg/i.test(identityLower) ||
    (Number(item.strengthValue) === 150 && item.strengthUnit?.toLowerCase() === 'mg') ||
    Number(item.concentration) === 150;

  if (
    !/depo|medroxyprogesterone|dmpa/i.test(identityLower) ||
    /sayana|dmpa[\s/-]*sc|subcutaneous|self[\s-]?inject|oral|tablet|capsule/i.test(routeAndForm) ||
    (!isInjection && !(item.category === 'Contraceptive' && has150mgStrength))
  ) {
    return -1;
  }

  return (
    (item.dispensaryStock > 0 ? 1000 : 0) +
    (item.bulkStock > 0 ? 100 : 0) +
    (item.category === 'Contraceptive' ? 10 : 0) +
    (has150mgStrength ? 5 : 0) +
    (/depo/i.test(item.name) ? 2 : 0)
  );
}

export function findFamilyPlanningInventoryItem(
  methodName: string,
  inventory: InventoryItem[]
): InventoryItem | undefined {
  const normalizedMethod = normalize(methodName);
  if (!normalizedMethod) return undefined;

  const exactMatch =
    inventory.find((item) => item.id === methodName) ||
    inventory.find((item) => normalize(item.name) === normalizedMethod);

  if (exactMatch || !isDepoImMethod(methodName)) return exactMatch;

  return inventory
    .map((item) => ({ item, score: getDepoMatchScore(item) }))
    .filter(({ score }) => score >= 0)
    .sort((a, b) => b.score - a.score)[0]?.item;
}
