import type { LabCatalogItem, LabTestParameterTemplate } from '../types';

export interface ResolvedLabCatalogItem extends LabCatalogItem {
  isDefault: boolean;
  parameters: LabTestParameterTemplate[];
}

export const LAB_TEST_CATEGORIES = [
  'Hematology',
  'Parasitology',
  'Biochemistry',
  'Urinalysis',
  'Serology',
  'Microbiology',
  'Hormones / Endocrinology',
  'Other',
] as const;

export const DEFAULT_LAB_CATALOG: LabCatalogItem[] = [
  {
    name: 'Malaria Rapid Test (RDT)',
    price: 800,
    category: 'Parasitology',
    parameters: [{ name: 'P. falciparum Antigen', range: 'Negative', unit: '' }],
  },
  {
    name: 'Complete Blood Count (CBC)',
    price: 1200,
    category: 'Hematology',
    parameters: [
      { name: 'White Blood Cells (WBC)', range: '4.0 - 11.0', unit: '10^3/uL' },
      { name: 'Red Blood Cells (RBC)', range: '4.5 - 5.9', unit: '10^6/uL' },
      { name: 'Hemoglobin (Hb)', range: '13.5 - 17.5', unit: 'g/dL' },
      { name: 'Platelets', range: '150 - 450', unit: '10^3/uL' },
    ],
  },
  {
    name: 'Random Blood Sugar (RBS)',
    price: 400,
    category: 'Biochemistry',
    parameters: [{ name: 'Random Blood Glucose', range: '70 - 140', unit: 'mg/dL' }],
  },
  {
    name: 'Urinalysis (U/A)',
    price: 600,
    category: 'Urinalysis',
    parameters: [
      { name: 'Urine Leukocytes', range: 'Negative', unit: '' },
      { name: 'Urine Glucose', range: 'Negative', unit: '' },
      { name: 'Urine Protein', range: 'Negative', unit: '' },
    ],
  },
  {
    name: 'Widal Typhoid Test',
    price: 900,
    category: 'Serology',
    parameters: [
      { name: 'S. typhi O Antigen', range: '< 1:80', unit: 'titer' },
      { name: 'S. typhi H Antigen', range: '< 1:80', unit: 'titer' },
    ],
  },
  {
    name: 'Lipid Profile',
    price: 1500,
    category: 'Biochemistry',
    parameters: [
      { name: 'Total Cholesterol', range: '< 200', unit: 'mg/dL' },
      { name: 'Triglycerides', range: '< 150', unit: 'mg/dL' },
      { name: 'HDL Cholesterol', range: '> 40', unit: 'mg/dL' },
      { name: 'LDL Cholesterol', range: '< 100', unit: 'mg/dL' },
    ],
  },
  {
    name: 'Renal Function Test',
    price: 1800,
    category: 'Biochemistry',
    parameters: [
      { name: 'Serum Creatinine', range: '0.6 - 1.3', unit: 'mg/dL' },
      { name: 'Blood Urea Nitrogen (BUN)', range: '7 - 20', unit: 'mg/dL' },
      { name: 'Sodium (Na+)', range: '136 - 145', unit: 'mmol/L' },
      { name: 'Potassium (K+)', range: '3.5 - 5.1', unit: 'mmol/L' },
    ],
  },
];

function inferFallbackParameters(testName: string): LabTestParameterTemplate[] {
  const lower = testName.toLowerCase();
  if (lower.includes('malaria')) {
    return [{ name: 'P. falciparum Antigen', range: 'Negative', unit: '' }];
  }
  if (lower.includes('count') || lower.includes('cbc')) {
    return [
      { name: 'White Blood Cells (WBC)', range: '4.0 - 11.0', unit: '10^3/uL' },
      { name: 'Red Blood Cells (RBC)', range: '4.5 - 5.9', unit: '10^6/uL' },
      { name: 'Hemoglobin (Hb)', range: '13.5 - 17.5', unit: 'g/dL' },
      { name: 'Platelets', range: '150 - 450', unit: '10^3/uL' },
    ];
  }
  if (lower.includes('sugar') || lower.includes('rbs') || lower.includes('glucose')) {
    return [{ name: 'Random Blood Glucose', range: '70 - 140', unit: 'mg/dL' }];
  }
  if (lower.includes('urinalysis')) {
    return [
      { name: 'Urine Leukocytes', range: 'Negative', unit: '' },
      { name: 'Urine Glucose', range: 'Negative', unit: '' },
      { name: 'Urine Protein', range: 'Negative', unit: '' },
    ];
  }
  return [{ name: 'Specimen Evaluation', range: 'Normal', unit: '' }];
}

export function mergeLabCatalog(customLabTests?: LabCatalogItem[]): ResolvedLabCatalogItem[] {
  const custom = Array.isArray(customLabTests) ? customLabTests : [];
  const defaultByName = new Map(
    DEFAULT_LAB_CATALOG.map((d) => [d.name.toLowerCase().trim(), d])
  );
  const seen = new Set<string>();

  const resolvedCustom: ResolvedLabCatalogItem[] = [];
  for (const item of custom) {
    const key = (item.name || '').toLowerCase().trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const matchingDefault = defaultByName.get(key);
    const params =
      Array.isArray(item.parameters) && item.parameters.length > 0
        ? item.parameters
        : matchingDefault?.parameters || inferFallbackParameters(item.name);
    resolvedCustom.push({
      ...item,
      price: Number(item.price) >= 0 ? Number(item.price) : 0,
      category: item.category || matchingDefault?.category || 'Other',
      parameters: params,
      isDefault: false,
    });
  }

  const remainingDefaults: ResolvedLabCatalogItem[] = DEFAULT_LAB_CATALOG
    .filter((d) => !seen.has(d.name.toLowerCase().trim()))
    .map((d) => ({
      ...d,
      parameters: d.parameters || inferFallbackParameters(d.name),
      isDefault: true,
    }));

  return [...resolvedCustom, ...remainingDefaults];
}

export function resolveLabTestParameters(
  testName: string,
  customLabTests?: LabCatalogItem[]
): { name: string; value: string; range: string; unit: string }[] {
  const key = (testName || '').toLowerCase().trim();
  const catalog = mergeLabCatalog(customLabTests);
  const matched = catalog.find((item) => item.name.toLowerCase().trim() === key);
  const templates = matched?.parameters?.length
    ? matched.parameters
    : inferFallbackParameters(testName);

  return templates.map((t) => ({
    name: t.name,
    value: '',
    range: t.range || 'Normal',
    unit: t.unit || '',
  }));
}
