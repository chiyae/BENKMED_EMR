const PLACEHOLDER_STAFF_NAMES = new Set([
  'accounts officer',
  'chief pharmacist chisomo',
  'clinician',
  'dr. joseph',
  'dr. joseph mwase',
  'dr. sarah chen',
  'fp nurse',
  'doctor',
  'nurse',
  'nurse emily',
  'nurse emily (art clinic)',
  'nurse grace (family planning)',
  'triage nurse',
  'lab tech patrick',
  'pharmacist john',
  'procurement officer',
  'registered pharmacist',
]);

export function displayStaffName(name?: string | null): string {
  const normalizedName = name?.trim();
  if (!normalizedName || PLACEHOLDER_STAFF_NAMES.has(normalizedName.toLowerCase())) {
    return 'Not recorded';
  }
  return normalizedName;
}
