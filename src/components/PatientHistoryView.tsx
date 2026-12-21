import React, { useMemo, useState } from 'react';
import {
  ClinicSettings,
  Consultation,
  InsuranceProvider,
  LabTest,
  Patient,
  Prescription,
  Vitals,
} from '../types';
import { PrintHeader } from './ClinicLogo';
import { X } from 'lucide-react';

export type DiagnosisStatusType = 'Provisional' | 'Confirmed' | 'Ruled out';

interface PatientHistoryViewProps {
  patient: Patient;
  vitals: Vitals[];
  consultations: Consultation[];
  labTests: LabTest[];
  prescriptions: Prescription[];
  insuranceProviders?: InsuranceProvider[];
  clinicSettings?: ClinicSettings;
  onBack: () => void;
  backLabel?: string;
  onStartConsultation?: () => void;
  onAmendConsultation?: (consultationId: string) => void;
  onInspectLabReport?: (lab: LabTest) => void;
  hideHeader?: boolean;
}

interface ParsedComplaint {
  symptom: string;
  duration: string;
}

interface DiagnosisTrailEntry {
  date: string;
  status: DiagnosisStatusType;
  note: string;
}

interface VisitDiagnosisItem {
  name: string;
  key: string;
  status: DiagnosisStatusType;
  trail: DiagnosisTrailEntry[];
}

interface VisitLabItem {
  id: string;
  test: string;
  result: string;
  isAbnormal: boolean;
  isPending: boolean;
  detailLine?: string;
  raw: LabTest;
}

interface VisitRxItem {
  drug: string;
  sig: string;
  qty: number;
}

interface HistoryVisit {
  id: string;
  isoDate: string;
  date: string;
  type: string;
  clinic: string;
  clinician: string;
  sickLabel: string;
  vitals: {
    bp: string;
    bpHigh: boolean;
    temp: string;
    tempHigh: boolean;
    hr: string;
    hrHigh: boolean;
    spo2: string;
    spo2Low: boolean;
  } | null;
  complaints: ParsedComplaint[];
  hpc?: string;
  dx: VisitDiagnosisItem[];
  labs: VisitLabItem[];
  rx: VisitRxItem[];
  plan: string;
  amendsConsultationId?: string;
  amendmentReason?: string;
  amendedAt?: string;
  amendedBy?: string;
}

const CHRONIC_KEYWORDS = [
  'hypertension',
  'diabetes',
  'asthma',
  'epilepsy',
  'hiv',
  'heart',
  'cardiac',
  'renal',
  'ckd',
  'arthritis',
  'copd',
  'sickle cell',
  'thyroid',
  'tuberculosis',
  'chronic',
];

const ALLERGY_KEYWORDS = [
  'allergy',
  'allergic',
  'hypersensitivity',
  'adverse reaction',
  'anaphylaxis',
  'penicillin',
  'sulfa',
  'rash',
];

function toIsoDate(dateStr?: string): string {
  if (!dateStr) return new Date().toISOString().slice(0, 10);
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr.slice(0, 10);
  return d.toISOString().slice(0, 10);
}

function normalizeDxKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^(suspected|provisional|rule out|r\/o|probable|possible)\s+/i, '')
    .replace(/\(.*\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function cleanDxName(raw: string): string {
  const cleaned = raw.replace(/^(suspected|provisional|rule out|r\/o|probable|possible)\s+/i, '').trim();
  return cleaned || raw.trim() || 'Clinical Evaluation';
}

function parseComplaints(symptomsText: string): ParsedComplaint[] {
  if (!symptomsText || !symptomsText.trim()) return [];
  const parts = symptomsText
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return parts.map((chunk) => {
    const forMatch = chunk.match(
      /^(.*?)\s+(?:for|x|×|-|–|:)?\s*(\d+\s*(?:hrs?|hours?|dys?|days?|wks?|weeks?|mos?|months?|yrs?|years?))$/i
    );
    if (forMatch && forMatch[1].trim()) {
      return {
        symptom: forMatch[1].trim(),
        duration: forMatch[2].trim(),
      };
    }
    const parenMatch = chunk.match(/^(.*?)\s*\(([^)]+)\)$/);
    if (parenMatch && parenMatch[1].trim()) {
      return {
        symptom: parenMatch[1].trim(),
        duration: parenMatch[2].trim(),
      };
    }
    return {
      symptom: chunk,
      duration: 'Reported',
    };
  });
}

function summarizeLabResult(lab: LabTest): {
  result: string;
  isAbnormal: boolean;
  isPending: boolean;
  detailLine?: string;
} {
  if (lab.status !== 'completed') {
    return {
      result: 'Pending',
      isAbnormal: false,
      isPending: true,
    };
  }
  const filled = (lab.parameters || []).filter((p) => String(p.value || '').trim() !== '');
  if (filled.length === 0) {
    return {
      result: lab.resultNotes ? lab.resultNotes : 'Completed',
      isAbnormal: false,
      isPending: false,
    };
  }

  const checkAbnormal = (val: string, range: string): boolean => {
    const v = val.toLowerCase();
    if (
      v.includes('positive') ||
      v.includes('reactive') ||
      v.includes('high') ||
      v.includes('abnormal') ||
      v.includes('+') ||
      v.includes('*')
    ) {
      return true;
    }
    const numVal = parseFloat(val);
    const rangeMatch = range.match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/);
    if (!isNaN(numVal) && rangeMatch) {
      const min = parseFloat(rangeMatch[1]);
      const max = parseFloat(rangeMatch[2]);
      if (numVal < min || numVal > max) return true;
    }
    return false;
  };

  if (filled.length === 1) {
    const p = filled[0];
    const isAb = checkAbnormal(String(p.value), String(p.range || ''));
    const resultStr = `${p.value}${p.unit ? ` ${p.unit}` : ''}`.trim();
    return {
      result: resultStr,
      isAbnormal: isAb,
      isPending: false,
      detailLine: lab.resultNotes || undefined,
    };
  }

  const abnormalParams = filled.filter((p) => checkAbnormal(String(p.value), String(p.range || '')));
  const summaryParts = filled.slice(0, 3).map((p) => `${p.name}: ${p.value}${p.unit ? ` ${p.unit}` : ''}`);
  const detailLine = summaryParts.join(' · ') + (filled.length > 3 ? ` (+${filled.length - 3} more)` : '');

  if (abnormalParams.length > 0) {
    const firstAb = abnormalParams[0];
    return {
      result: `${firstAb.name}: ${firstAb.value}${firstAb.unit ? ` ${firstAb.unit}` : ''}`,
      isAbnormal: true,
      isPending: false,
      detailLine,
    };
  }

  return {
    result: 'Normal',
    isAbnormal: false,
    isPending: false,
    detailLine,
  };
}

function getStatusColorClass(status: DiagnosisStatusType): string {
  if (status === 'Provisional') return 'text-[#a15c00] dark:text-[#fbbf24]';
  if (status === 'Confirmed') return 'text-[#1d4ed8] dark:text-[#93c5fd]';
  return 'text-[#4a5072] dark:text-[#b4bad6]';
}

export default function PatientHistoryView({
  patient,
  vitals,
  consultations,
  labTests,
  prescriptions,
  insuranceProviders = [],
  clinicSettings,
  onBack,
  backLabel = 'Back to consultation',
  onStartConsultation,
  onAmendConsultation,
  onInspectLabReport,
  hideHeader = false,
}: PatientHistoryViewProps) {
  const [visitFilterType, setVisitFilterType] = useState<'all' | 'consult' | 'lab' | 'rx'>('all');
  const [periodFilter, setPeriodFilter] = useState<'all' | '90' | '365'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(null);
  const [flashMessage, setFlashMessage] = useState<string>('');

  const { visits, diagnosisJourney, summaryCards } = useMemo(() => {
    const patientVitals = [...vitals]
      .filter((v) => v.patientId === patient.id)
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());

    const patientConsults = [...consultations]
      .filter((c) => c.patientId === patient.id)
      .sort((a, b) => new Date(b.consultedAt).getTime() - new Date(a.consultedAt).getTime());

    const patientLabs = [...labTests]
      .filter((l) => l.patientId === patient.id)
      .sort(
        (a, b) =>
          new Date(b.completedAt || b.orderedAt).getTime() -
          new Date(a.completedAt || a.orderedAt).getTime()
      );

    const patientRxs = [...prescriptions]
      .filter((r) => r.patientId === patient.id)
      .sort((a, b) => new Date(b.prescribedAt).getTime() - new Date(a.prescribedAt).getTime());

    const usedLabIds = new Set<string>();
    const usedRxIds = new Set<string>();

    // Chronological consultations (oldest first) for building diagnostic journeys
    const consultsAsc = [...patientConsults].sort(
      (a, b) => new Date(a.consultedAt).getTime() - new Date(b.consultedAt).getTime()
    );

    // Map each diagnosis key to its full trail over time
    const dxTrailMap = new Map<string, { displayName: string; trail: DiagnosisTrailEntry[] }>();

    const getLabsForConsult = (c: Consultation): LabTest[] => {
      const cDate = toIsoDate(c.consultedAt);
      return patientLabs.filter((l) => {
        if (c.labTestIds?.includes(l.id)) return true;
        const oDate = toIsoDate(l.orderedAt);
        const compDate = l.completedAt ? toIsoDate(l.completedAt) : null;
        return oDate === cDate || compDate === cDate;
      });
    };

    const getRxForConsult = (c: Consultation): Prescription[] => {
      const cTime = new Date(c.consultedAt).getTime();
      const cDate = toIsoDate(c.consultedAt);
      return patientRxs.filter((r) => {
        if (c.prescriptionId && c.prescriptionId === r.id) return true;
        const rDate = toIsoDate(r.prescribedAt);
        const diffHrs = Math.abs(new Date(r.prescribedAt).getTime() - cTime) / 3600000;
        return rDate === cDate || diffHrs <= 12;
      });
    };

    const parseConsultDiagnoses = (c: Consultation): { name: string; status: DiagnosisStatusType }[] => {
      const raw = (c.diagnosis || '').trim();
      if (!raw) return [];
      return raw
        .split(/[;\n]+/)
        .map((part) => part.trim())
        .filter(Boolean)
        .map((chunk) => {
          const tagMatch = chunk.match(/^(.*?)\s*\[(Provisional|Confirmed|Ruled out)\]$/i);
          if (tagMatch && tagMatch[1].trim()) {
            const sLow = tagMatch[2].toLowerCase();
            const parsedStatus: DiagnosisStatusType =
              sLow === 'provisional' ? 'Provisional' : sLow === 'ruled out' ? 'Ruled out' : 'Confirmed';
            return { name: tagMatch[1].trim(), status: parsedStatus };
          }
          let initialStatus: DiagnosisStatusType = c.diagnosisStatus || 'Confirmed';
          if (!c.diagnosisStatus) {
            const lower = chunk.toLowerCase();
            if (lower.startsWith('suspected') || lower.startsWith('provisional') || lower.startsWith('r/o')) {
              initialStatus = 'Provisional';
            }
          }
          return { name: chunk, status: initialStatus };
        });
    };

    consultsAsc.forEach((c) => {
      const dxEntries = parseConsultDiagnoses(c);
      if (dxEntries.length === 0) return;
      const cDate = toIsoDate(c.consultedAt);
      const matchedLabs = getLabsForConsult(c);

      dxEntries.forEach(({ name: rawDx, status: initialStatus }) => {
        const key = normalizeDxKey(rawDx);
        const displayName = cleanDxName(rawDx);

        const trailNote =
          c.diagnosisNotes ||
          (c.notes ? c.notes.split(/[.!?\n]/)[0].trim() : '') ||
          (initialStatus === 'Provisional' ? 'Suspected on clinical presentation' : 'Clinical evaluation');

        if (!dxTrailMap.has(key)) {
          dxTrailMap.set(key, {
            displayName,
            trail: [{ date: cDate, status: initialStatus, note: trailNote }],
          });
        } else {
          const entry = dxTrailMap.get(key)!;
          if (displayName.length > 0 && !rawDx.toLowerCase().startsWith('suspected')) {
            entry.displayName = displayName;
          }
          entry.trail.push({ date: cDate, status: initialStatus, note: trailNote });
        }

        // Check if completed same-episode lab settles a provisional diagnosis when no later consultation updated it
        if (initialStatus === 'Provisional' && matchedLabs.some((l) => l.status === 'completed')) {
          const entry = dxTrailMap.get(key)!;
          const completedLabs = matchedLabs.filter((l) => l.status === 'completed');
          const relevantLab = completedLabs.find((l) => {
            const tLower = l.testName.toLowerCase();
            if (key.includes('malaria') && tLower.includes('malaria')) return true;
            if ((key.includes('urinary') || key.includes('uti')) && tLower.includes('urin')) return true;
            if (key.includes('typhoid') && tLower.includes('widal')) return true;
            if (key.includes('diabet') && (tLower.includes('glucose') || tLower.includes('sugar'))) return true;
            return false;
          });

          if (relevantLab) {
            const summary = summarizeLabResult(relevantLab);
            const labDate = toIsoDate(relevantLab.completedAt || relevantLab.orderedAt);
            if (summary.isAbnormal) {
              entry.trail.push({
                date: labDate,
                status: 'Confirmed',
                note: `${relevantLab.testName}: ${summary.result}`,
              });
            } else if (
              summary.result.toLowerCase().includes('negative') ||
              summary.result.toLowerCase() === 'normal'
            ) {
              entry.trail.push({
                date: labDate,
                status: 'Ruled out',
                note: `${relevantLab.testName} came back ${summary.result.toLowerCase()}`,
              });
            }
          }
        }
      });
    });

    const builtVisits: HistoryVisit[] = patientConsults.map((c) => {
      const cDate = toIsoDate(c.consultedAt);
      const linkedVitals =
        (c.vitalsId ? patientVitals.find((v) => v.id === c.vitalsId) : undefined) ||
        patientVitals.find((v) => toIsoDate(v.recordedAt) === cDate) ||
        undefined;

      const matchedLabs = getLabsForConsult(c);
      matchedLabs.forEach((l) => usedLabIds.add(l.id));

      const matchedRxs = getRxForConsult(c);
      matchedRxs.forEach((r) => usedRxIds.add(r.id));

      const parsedDxList = parseConsultDiagnoses(c);
      const visitDxItems: VisitDiagnosisItem[] =
        parsedDxList.length > 0
          ? parsedDxList.map((d) => {
              const dxKey = normalizeDxKey(d.name);
              const dxEntry = dxTrailMap.get(dxKey);
              const trail = dxEntry
                ? dxEntry.trail
                : [{ date: cDate, status: d.status, note: c.notes || 'Clinical diagnosis' }];
              const latestStatus = trail[trail.length - 1]?.status || d.status;
              return {
                name: dxEntry?.displayName || cleanDxName(d.name),
                key: dxKey,
                status: latestStatus,
                trail,
              };
            })
          : [
              {
                name: 'Clinical Evaluation',
                key: 'clinical evaluation',
                status: c.diagnosisStatus || 'Confirmed',
                trail: [{ date: cDate, status: c.diagnosisStatus || 'Confirmed', note: c.notes || 'Clinical diagnosis' }],
              },
            ];

      const leadDxEntry = dxTrailMap.get(visitDxItems[0].key);

      // Determine sick-off label
      let sickLabel = 'No sick-off';
      if (c.sickOffDays && c.sickOffDays > 0) {
        sickLabel = `Sick-off ${c.sickOffDays} ${c.sickOffDays === 1 ? 'day' : 'days'}`;
      } else if (c.notes) {
        const sickMatch = c.notes.match(/sick[\s-]*off\s*(?:for)?\s*(\d+)\s*days?/i) ||
          c.notes.match(/(\d+)\s*days?\s*(?:sick\s*off|sick\s*leave|rest|light\s*duty)/i);
        if (sickMatch) {
          const days = parseInt(sickMatch[1], 10);
          sickLabel = `Sick-off ${days} ${days === 1 ? 'day' : 'days'}`;
        }
      }

      // Auto-detect Review vs Consultation
      const inferredType =
        c.visitType ||
        (leadDxEntry && leadDxEntry.trail.length > 1 && leadDxEntry.trail[0].date !== cDate ? 'Review' : 'Consultation');

      const rxItems: VisitRxItem[] = matchedRxs.flatMap((r) =>
        r.medications.map((m) => ({
          drug: m.drugName,
          sig: `${m.dosage ? m.dosage + ' · ' : ''}${m.frequency}${m.duration ? ` for ${m.duration}` : ''}`.trim(),
          qty: m.qtyPrescribed,
        }))
      );

      const labItems: VisitLabItem[] = matchedLabs.map((l) => {
        const s = summarizeLabResult(l);
        return {
          id: l.id,
          test: l.testName,
          result: s.result,
          isAbnormal: s.isAbnormal,
          isPending: s.isPending,
          detailLine: s.detailLine,
          raw: l,
        };
      });

      const complaints = parseComplaints(c.symptoms);

      return {
        id: c.id,
        isoDate: c.consultedAt,
        date: cDate,
        type: inferredType,
        clinic: c.department || 'OPD',
        clinician: c.consultedBy || 'Clinician',
        sickLabel,
        vitals: linkedVitals
          ? {
              bp:
                linkedVitals.bpSystolic > 0 && linkedVitals.bpDiastolic > 0
                  ? `${linkedVitals.bpSystolic}/${linkedVitals.bpDiastolic}`
                  : '—',
              bpHigh:
                linkedVitals.bpSystolic > 0 &&
                linkedVitals.bpDiastolic > 0 &&
                (linkedVitals.bpSystolic >= 140 || linkedVitals.bpDiastolic >= 90),
              temp: linkedVitals.temp > 0 ? String(linkedVitals.temp) : '—',
              tempHigh: linkedVitals.temp >= 37.5,
              hr: linkedVitals.heartRate > 0 ? String(linkedVitals.heartRate) : '—',
              hrHigh: linkedVitals.heartRate > 100,
              spo2: linkedVitals.spo2 > 0 ? String(linkedVitals.spo2) : '—',
              spo2Low: linkedVitals.spo2 > 0 && linkedVitals.spo2 < 95,
            }
          : null,
        complaints,
        hpc: c.historyOfPresentingComplaint,
        dx: visitDxItems,
        labs: labItems,
        rx: rxItems,
        plan: c.notes || '',
        amendsConsultationId: c.amendsConsultationId,
        amendmentReason: c.amendmentReason,
        amendedAt: c.amendedAt,
        amendedBy: c.amendedBy,
      };
    });

    // Include standalone lab orders / results or prescriptions not paired to a saved Consultation
    const standaloneLabs = patientLabs.filter((l) => !usedLabIds.has(l.id));
    const standaloneRxs = patientRxs.filter((r) => !usedRxIds.has(r.id));

    const standaloneDateGroups = new Map<
      string,
      { isoDate: string; labs: LabTest[]; rxs: Prescription[] }
    >();

    standaloneLabs.forEach((l) => {
      const iso = l.completedAt || l.orderedAt;
      const d = toIsoDate(iso);
      const grp = standaloneDateGroups.get(d) || { isoDate: iso, labs: [], rxs: [] };
      grp.labs.push(l);
      standaloneDateGroups.set(d, grp);
    });

    standaloneRxs.forEach((r) => {
      const iso = r.prescribedAt;
      const d = toIsoDate(iso);
      const grp = standaloneDateGroups.get(d) || { isoDate: iso, labs: [], rxs: [] };
      grp.rxs.push(r);
      standaloneDateGroups.set(d, grp);
    });

    standaloneDateGroups.forEach((grp, dateKey) => {
      const linkedVitals = patientVitals.find((v) => toIsoDate(v.recordedAt) === dateKey);
      const isLabOnly = grp.labs.length > 0 && grp.rxs.length === 0;
      const visitType = isLabOnly ? 'Lab order' : grp.labs.length > 0 ? 'Lab & Rx' : 'Prescription';
      const firstLab = grp.labs[0];
      const firstRx = grp.rxs[0];

      builtVisits.push({
        id: `EP-${dateKey}-${firstLab?.id || firstRx?.id || '1'}`,
        isoDate: grp.isoDate,
        date: dateKey,
        type: visitType,
        clinic: firstRx?.department ? firstRx.department.toUpperCase() : 'OPD',
        clinician: firstLab?.orderedBy || firstRx?.prescribedBy || 'Clinician',
        sickLabel: 'No sick-off',
        vitals: linkedVitals
          ? {
              bp:
                linkedVitals.bpSystolic > 0 && linkedVitals.bpDiastolic > 0
                  ? `${linkedVitals.bpSystolic}/${linkedVitals.bpDiastolic}`
                  : '—',
              bpHigh:
                linkedVitals.bpSystolic > 0 &&
                linkedVitals.bpDiastolic > 0 &&
                (linkedVitals.bpSystolic >= 140 || linkedVitals.bpDiastolic >= 90),
              temp: linkedVitals.temp > 0 ? String(linkedVitals.temp) : '—',
              tempHigh: linkedVitals.temp >= 37.5,
              hr: linkedVitals.heartRate > 0 ? String(linkedVitals.heartRate) : '—',
              hrHigh: linkedVitals.heartRate > 100,
              spo2: linkedVitals.spo2 > 0 ? String(linkedVitals.spo2) : '—',
              spo2Low: linkedVitals.spo2 > 0 && linkedVitals.spo2 < 95,
            }
          : null,
        complaints: isLabOnly
          ? [{ symptom: grp.labs.map((l) => l.testName).join(', '), duration: 'Ordered' }]
          : [{ symptom: 'Medication / Refill encounter', duration: 'Recorded' }],
        dx: [
          {
            name: isLabOnly
              ? grp.labs.some((l) => l.status === 'completed')
                ? 'Diagnostic lab review'
                : 'Awaiting lab results'
              : 'Direct prescription',
            key: `standalone-${dateKey}`,
            status:
              isLabOnly && grp.labs.every((l) => l.status !== 'completed')
                ? 'Provisional'
                : 'Confirmed',
            trail: [
              {
                date: dateKey,
                status:
                  isLabOnly && grp.labs.every((l) => l.status !== 'completed')
                    ? 'Provisional'
                    : 'Confirmed',
                note: isLabOnly
                  ? `${grp.labs.length} investigation(s) logged`
                  : `${grp.rxs.length} prescription(s) recorded`,
              },
            ],
          },
        ],
        labs: grp.labs.map((l) => {
          const s = summarizeLabResult(l);
          return {
            id: l.id,
            test: l.testName,
            result: s.result,
            isAbnormal: s.isAbnormal,
            isPending: s.isPending,
            detailLine: s.detailLine,
            raw: l,
          };
        }),
        rx: grp.rxs.flatMap((r) =>
          r.medications.map((m) => ({
            drug: m.drugName,
            sig: `${m.dosage ? m.dosage + ' · ' : ''}${m.frequency}${m.duration ? ` for ${m.duration}` : ''}`.trim(),
            qty: m.qtyPrescribed,
          }))
        ),
        plan: firstRx?.instructions || '',
      });
    });

    builtVisits.sort((a, b) => new Date(b.isoDate).getTime() - new Date(a.isoDate).getTime());

    // Build longitudinal Diagnoses Over Time rows from actual consultations
    const journeyRows: {
      name: string;
      firstSeen: string;
      trailLines: string;
      status: DiagnosisStatusType;
    }[] = [];

    dxTrailMap.forEach((entry) => {
      const firstSeen = entry.trail[0]?.date || '';
      const latestStatus = entry.trail[entry.trail.length - 1]?.status || 'Confirmed';
      const trailLines = entry.trail.map((t) => `${t.date} · ${t.status}: ${t.note}`).join('\n');
      journeyRows.push({
        name: entry.displayName,
        firstSeen,
        trailLines,
        status: latestStatus,
      });
    });

    // Summary Card 1: PATIENT
    const matchedProvider =
      patient.insuranceProviderId && patient.insuranceProviderId !== 'INS-CASH'
        ? insuranceProviders.find((p) => p.id === patient.insuranceProviderId)
        : null;
    const schemeText = matchedProvider ? matchedProvider.name : 'Standard cash';
    const nokText = patient.nextOfKinName
      ? `Next of kin: ${patient.nextOfKinName}`
      : 'No next of kin on file';

    // Summary Card 2: ALLERGIES
    const detectedAllergies: { text: string; key: string; date?: string }[] = [];
    if (patient.allergyRecords && patient.allergyRecords.length > 0) {
      patient.allergyRecords.forEach((rec) => {
        const name = rec.allergen?.trim();
        if (name && !detectedAllergies.some((a) => a.key === name.toLowerCase())) {
          detectedAllergies.push({
            text: rec.severity ? `${name} (${rec.severity})` : name,
            key: name.toLowerCase(),
          });
        }
      });
    } else if (patient.allergies && patient.allergies.length > 0) {
      patient.allergies.forEach((a) => {
        const name = a.trim();
        if (name && !detectedAllergies.some((x) => x.key === name.toLowerCase())) {
          detectedAllergies.push({ text: name, key: name.toLowerCase() });
        }
      });
    }
    consultsAsc.forEach((c) => {
      const combined = `${c.diagnosis} ${c.notes}`.toLowerCase();
      if (ALLERGY_KEYWORDS.some((kw) => combined.includes(kw))) {
        const cleanLabel = c.diagnosis.trim();
        if (cleanLabel && !detectedAllergies.some((a) => a.key === cleanLabel.toLowerCase())) {
          detectedAllergies.push({ text: cleanLabel, key: cleanLabel.toLowerCase(), date: toIsoDate(c.consultedAt) });
        }
      }
    });

    // Summary Card 3: CHRONIC CONDITIONS
    const detectedChronic: { text: string; date?: string }[] = [];
    if (patient.chronicConditions && patient.chronicConditions.length > 0) {
      patient.chronicConditions.forEach((ch) => {
        const trimmed = ch.trim();
        if (trimmed && !detectedChronic.some((c) => c.text.toLowerCase() === trimmed.toLowerCase())) {
          detectedChronic.push({ text: trimmed });
        }
      });
    }
    journeyRows.forEach((row) => {
      const lower = row.name.toLowerCase();
      if (row.status !== 'Ruled out' && CHRONIC_KEYWORDS.some((kw) => lower.includes(kw))) {
        if (!detectedChronic.some((c) => c.text.toLowerCase().includes(lower))) {
          detectedChronic.push({ text: `${row.name} (${row.status})`, date: row.firstSeen });
        }
      }
    });

    // Summary Card 4: CURRENT MEDICINES
    const latestRx = patientRxs[0];
    const screenedMeds = (patient.currentMedications || []).filter((m) => m.medicine?.trim());
    const combinedMedLines: string[] = [];
    screenedMeds.forEach((m) => {
      combinedMedLines.push(
        `${m.medicine.trim()}${m.dose ? ` ${m.dose.trim()}` : ''}${m.frequency ? `, ${m.frequency.trim().toLowerCase()}` : ''}`
      );
    });
    if (latestRx && latestRx.medications.length > 0) {
      latestRx.medications.forEach((m) => {
        if (!combinedMedLines.some((line) => line.toLowerCase().includes(m.drugName.toLowerCase()))) {
          combinedMedLines.push(`${m.drugName}${m.frequency ? `, ${m.frequency.toLowerCase()}` : ''}`);
        }
      });
    }

    const currentMedText =
      combinedMedLines.length > 0
        ? combinedMedLines.slice(0, 2).join('\n') +
          (combinedMedLines.length > 2 ? `\n+${combinedMedLines.length - 2} more active` : '')
        : 'None active';

    const currentMedSub =
      screenedMeds.length > 0
        ? latestRx
          ? `Triage-screened · Last Rx ${toIsoDate(latestRx.prescribedAt)}`
          : patient.screeningCompletedAt
          ? `Screened ${toIsoDate(patient.screeningCompletedAt)}`
          : 'Reported at triage'
        : latestRx
        ? `Started ${toIsoDate(latestRx.prescribedAt)}`
        : patient.noCurrentMedications
        ? `Confirmed none at triage${patient.screeningCompletedAt ? ` (${toIsoDate(patient.screeningCompletedAt)})` : ''}`
        : 'No prescriptions recorded';

    const cards = [
      {
        label: 'PATIENT',
        colorClass: 'text-[#1d4ed8] dark:text-[#93c5fd]',
        value: `${patient.name}\n${patient.age} ${patient.ageUnit === 'months' ? 'mos' : 'yrs'} · ${patient.gender}`,
        sub: `${schemeText} · ${nokText}`,
      },
      {
        label: 'ALLERGIES',
        colorClass: 'text-[#be123c] dark:text-[#fb7185]',
        value: detectedAllergies.length > 0 ? detectedAllergies.map((a) => a.text).join(', ') : 'No known allergies',
        sub:
          detectedAllergies.length > 0
            ? detectedAllergies[0].date
              ? `Recorded ${detectedAllergies[0].date}`
              : patient.screeningCompletedAt
              ? `Screened ${toIsoDate(patient.screeningCompletedAt)}`
              : 'Allergies recorded on file'
            : patient.noKnownAllergies
            ? `Confirmed at triage${patient.screeningCompletedAt ? ` (${toIsoDate(patient.screeningCompletedAt)})` : ''}`
            : 'No drug reactions recorded',
      },
      {
        label: 'CHRONIC CONDITIONS',
        colorClass: 'text-[#a15c00] dark:text-[#fbbf24]',
        value:
          detectedChronic.length > 0
            ? detectedChronic.map((c) => c.text).join(', ')
            : patient.noChronicConditions
            ? 'None reported'
            : 'None recorded',
        sub:
          detectedChronic.length > 0
            ? detectedChronic[0].date
              ? `Since ${detectedChronic[0].date}`
              : patient.screeningCompletedAt
              ? `Screened ${toIsoDate(patient.screeningCompletedAt)}`
              : 'Chronic condition on file'
            : patient.noChronicConditions
            ? `Confirmed at triage${patient.screeningCompletedAt ? ` (${toIsoDate(patient.screeningCompletedAt)})` : ''}`
            : 'No chronic conditions flagged',
      },
      {
        label: 'CURRENT MEDICINES',
        colorClass: 'text-[#5b3fd0] dark:text-[#c4b5fd]',
        value: currentMedText,
        sub: currentMedSub,
      },
    ];

    return {
      visits: builtVisits,
      diagnosisJourney: journeyRows,
      summaryCards: cards,
    };
  }, [patient, vitals, consultations, labTests, prescriptions, insuranceProviders]);

  const filteredVisits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();

    return visits.filter((v) => {
      if (visitFilterType === 'consult' && v.type !== 'Consultation' && v.type !== 'Review' && v.type !== 'Follow-up') {
        return false;
      }
      if (visitFilterType === 'lab' && v.labs.length === 0) return false;
      if (visitFilterType === 'rx' && v.rx.length === 0) return false;

      if (periodFilter !== 'all') {
        const diffDays = (nowMs - new Date(v.isoDate).getTime()) / 86400000;
        if (diffDays > Number(periodFilter)) return false;
      }

      if (q) {
        const searchable = [
          v.date,
          v.type,
          v.clinician,
          v.plan,
          ...v.complaints.map((c) => c.symptom),
          ...v.dx.map((d) => d.name),
          ...v.labs.map((l) => `${l.test} ${l.result}`),
          ...v.rx.map((r) => `${r.drug} ${r.sig}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!searchable.includes(q)) return false;
      }

      return true;
    });
  }, [visits, visitFilterType, periodFilter, searchQuery]);

  const activeVisit = useMemo(() => {
    if (filteredVisits.length === 0) return null;
    if (selectedVisitId) {
      const found = filteredVisits.find((v) => v.id === selectedVisitId);
      if (found) return found;
    }
    return filteredVisits[0];
  }, [filteredVisits, selectedVisitId]);
  const activeConsultation = activeVisit
    ? consultations.find((consultation) => consultation.id === activeVisit.id)
    : undefined;

  const handlePrintSummary = () => {
    setFlashMessage('History summary prepared for printing.');
    setTimeout(() => {
      window.print();
    }, 60);
  };

  return (
    <div className="space-y-3.5 text-[14px] text-[#1a1d33] dark:text-[#e8eaf6]">
      {/* Screen UI (Hidden when printing clinical summary sheet) */}
      <div className="space-y-3.5 no-print">
        {/* Top Header Bar: Back link + Breadcrumb + Right-aligned Patient Identity */}
        {!hideHeader && (
          <header className="flex items-center gap-3.5 flex-wrap">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-3.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              ← {backLabel}
            </button>

            <div className="text-[13px] text-[#4a5072] dark:text-[#b4bad6]">
              Consultation <span aria-hidden="true">›</span>{' '}
              <span className="text-[#0b0e1f] dark:text-white font-semibold">Patient History</span>
            </div>

            {onStartConsultation && (
              <button
                type="button"
                onClick={onStartConsultation}
                className="min-h-[40px] px-3.5 rounded-[10px] bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[14px] cursor-pointer transition-colors whitespace-nowrap"
              >
                Start / Resume Consultation
              </button>
            )}

            <span className="sm:ml-auto flex items-center gap-2.5 flex-wrap text-[#4a5072] dark:text-[#b4bad6]">
              <b className="text-[#1a1d33] dark:text-[#e8eaf6] text-[16px]">{patient.name}</b>
              <span className="tabular-nums">
                {patient.age} {patient.ageUnit === 'months' ? 'mos' : 'yrs'} · {patient.gender}
              </span>
              <span className="border border-[#5b3fd0] dark:border-[#c4b5fd] text-[#5b3fd0] dark:text-[#c4b5fd] rounded-[6px] px-2 py-0.5 text-[12px] font-bold font-mono tabular-nums">
                {patient.id}
              </span>
            </span>
          </header>
        )}

        {/* Page Title Card */}
        <section className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-4 py-3 flex items-center gap-3 flex-wrap">
          <h1 className="m-0 text-[20px] font-bold text-[#1a1d33] dark:text-white mr-auto">
            Patient history
          </h1>
          <button
            type="button"
            onClick={handlePrintSummary}
            className="min-h-[40px] px-3.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] inline-flex items-center cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            Print summary
          </button>
        </section>

        {/* Optional Status Notice */}
        {flashMessage && (
          <div
            role="status"
            className="px-3.5 py-2.5 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white font-semibold flex items-center justify-between gap-3"
          >
            <span>{flashMessage}</span>
            <button
              type="button"
              onClick={() => setFlashMessage('')}
              aria-label="Dismiss notice"
              className="p-1 rounded-[6px] hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 4-Card Clinical Summary Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {summaryCards.map((card) => (
            <div
              key={card.label}
              className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-3.5 py-2.5"
            >
              <div className={`text-[11px] font-bold tracking-[0.04em] uppercase ${card.colorClass}`}>
                {card.label}
              </div>
              <div className="mt-1 text-[14px] whitespace-pre-line font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">
                {card.value}
              </div>
              <div className="text-[#4a5072] dark:text-[#b4bad6] text-[12px] mt-0.5">{card.sub}</div>
            </div>
          ))}
        </section>

        {/* Filter Chips + Period + Live Search */}
        <section className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-3.5 py-2.5 flex items-center gap-2 flex-wrap">
          {(
            [
              ['all', 'All visits'],
              ['consult', 'Consultations'],
              ['lab', 'Lab results'],
              ['rx', 'Prescriptions'],
            ] as const
          ).map(([key, label]) => {
            const isActive = visitFilterType === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isActive}
                onClick={() => setVisitFilterType(key)}
                className={`min-h-[40px] px-3.5 rounded-full text-[13px] font-semibold cursor-pointer border transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-transparent bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                    : 'border-[#b9bfdc] dark:border-[#3a4180] bg-transparent text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
                }`}
              >
                {label}
              </button>
            );
          })}

          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value as 'all' | '90' | '365')}
            aria-label="Period"
            className="min-h-[40px] px-3 rounded-[10px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[14px] lg:ml-auto cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-[#7c5cf0]/40"
          >
            <option value="all">All time</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last 12 months</option>
          </select>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search history"
            placeholder="Search complaint, diagnosis, drug or test"
            className="min-h-[40px] px-3 rounded-[10px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[14px] min-w-[250px] flex-1 sm:flex-initial focus:outline-hidden focus:ring-2 focus:ring-[#7c5cf0]/40"
          />
        </section>

        {/* Master-Detail Visits Section */}
        <section className="grid grid-cols-1 lg:grid-cols-[minmax(260px,360px)_minmax(0,1fr)] gap-3.5 items-start">
          {/* Left Panel: Visits List */}
          <div className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] p-3">
            <div className="flex justify-between items-center mx-1 mt-0.5 mb-2">
              <b className="text-[#1a1d33] dark:text-white">Visits</b>
              <span className="text-[#4a5072] dark:text-[#b4bad6] text-[12px] tabular-nums">
                {filteredVisits.length} shown
              </span>
            </div>

            {filteredVisits.length === 0 ? (
              <div className="text-center py-8 px-2 text-[#4a5072] dark:text-[#b4bad6] text-[13px]">
                {visits.length === 0
                  ? 'No consultations, lab results, or prescriptions recorded for this patient yet.'
                  : 'No visits match. Change the filters or the search.'}
              </div>
            ) : (
              <div>
                {filteredVisits.map((v) => {
                  const isSelected = activeVisit?.id === v.id;
                  const headSummary =
                    v.complaints.length > 0
                      ? v.complaints
                          .map((c) => (c.duration !== 'Reported' ? `${c.symptom} · ${c.duration}` : c.symptom))
                          .join(', ')
                      : 'Clinical encounter';
                  const leadDx = v.dx[0];

                  return (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedVisitId(v.id)}
                      className={`block w-full text-left px-3 py-2.5 mb-2 last:mb-0 rounded-[10px] text-[14px] text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer border transition-colors ${
                        isSelected
                          ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c]'
                          : 'border-[#d9dcee] dark:border-[#2c3262] bg-transparent hover:bg-[#f0f2fa]/70 dark:hover:bg-[#1b2141]/60'
                      }`}
                    >
                      <span className="flex justify-between gap-2 w-full">
                        <b className="tabular-nums">{v.date}</b>
                        <span className="text-[12px] font-bold text-[#4a5072] dark:text-[#b4bad6]">
                          {v.type}
                        </span>
                      </span>
                      <span className="block mt-1 text-[13px] text-left line-clamp-2">{headSummary}</span>
                      {leadDx && (
                        <span
                          className={`block mt-1 text-[12px] font-bold text-left ${getStatusColorClass(
                            leadDx.status
                          )}`}
                        >
                          {leadDx.status}: {leadDx.name}
                        </span>
                      )}
                      {v.amendsConsultationId && (
                        <span className="mt-1 inline-block rounded bg-amber-100 dark:bg-amber-900/60 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                          Amendment
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Panel: Selected Visit Detail */}
          <div className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-4.5 py-4 min-w-0">
            {activeVisit ? (
              <>
                <div className="flex justify-between items-start gap-2.5 flex-wrap pb-2.5 border-b border-[#d9dcee] dark:border-[#2c3262]">
                  <div>
                    <div className="text-[18px] font-bold text-[#1a1d33] dark:text-white tabular-nums">
                      {activeVisit.date} · {activeVisit.type}
                    </div>
                    <div className="text-[#4a5072] dark:text-[#b4bad6] mt-0.5 text-[13px]">
                      {activeVisit.clinician} · {activeVisit.clinic}
                    </div>
                  </div>
                  <span className="text-[#4a5072] dark:text-[#b4bad6] text-[12px] font-bold border border-[#b9bfdc] dark:border-[#3a4180] rounded-full px-3 py-1 whitespace-nowrap">
                    {activeVisit.sickLabel}
                  </span>
                  {activeConsultation && onAmendConsultation && (
                    <button
                      type="button"
                      onClick={() => onAmendConsultation(activeConsultation.id)}
                      className="min-h-[38px] px-3 rounded-[9px] bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      Create amendment
                    </button>
                  )}
                </div>

                {activeVisit.amendsConsultationId && (
                  <div className="mt-3 rounded-[10px] border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-[12px] text-amber-900 dark:text-amber-200">
                    <b>Amendment to consultation {activeVisit.amendsConsultationId}</b>
                    <p className="mt-0.5">{activeVisit.amendmentReason || 'No reason recorded.'}</p>
                    <p className="mt-0.5 text-[11px]">
                      {activeVisit.amendedBy || activeVisit.clinician}
                      {activeVisit.amendedAt ? ` · ${new Date(activeVisit.amendedAt).toLocaleString()}` : ''}
                    </p>
                  </div>
                )}

                {/* 4-Card Visit Vitals Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
                  <div className="bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] px-2.5 py-2">
                    <div className="text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      BLOOD PRESSURE
                    </div>
                    <b className="text-[16px] tabular-nums text-[#1a1d33] dark:text-white">
                      {activeVisit.vitals ? activeVisit.vitals.bp : '—'}
                    </b>{' '}
                    {activeVisit.vitals?.bpHigh && (
                      <span className="text-[#be123c] dark:text-[#fb7185] text-[12px] font-bold">
                        High
                      </span>
                    )}
                  </div>

                  <div className="bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] px-2.5 py-2">
                    <div className="text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      TEMP (°C)
                    </div>
                    <b className="text-[16px] tabular-nums text-[#1a1d33] dark:text-white">
                      {activeVisit.vitals ? activeVisit.vitals.temp : '—'}
                    </b>{' '}
                    {activeVisit.vitals?.tempHigh && (
                      <span className="text-[#be123c] dark:text-[#fb7185] text-[12px] font-bold">
                        Fever
                      </span>
                    )}
                  </div>

                  <div className="bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] px-2.5 py-2">
                    <div className="text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      PULSE (BPM)
                    </div>
                    <b className="text-[16px] tabular-nums text-[#1a1d33] dark:text-white">
                      {activeVisit.vitals ? activeVisit.vitals.hr : '—'}
                    </b>{' '}
                    {activeVisit.vitals?.hrHigh && (
                      <span className="text-[#be123c] dark:text-[#fb7185] text-[12px] font-bold">
                        High
                      </span>
                    )}
                  </div>

                  <div className="bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] px-2.5 py-2">
                    <div className="text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6]">
                      SPO2 (%)
                    </div>
                    <b className="text-[16px] tabular-nums text-[#1a1d33] dark:text-white">
                      {activeVisit.vitals ? activeVisit.vitals.spo2 : '—'}
                    </b>{' '}
                    {activeVisit.vitals?.spo2Low && (
                      <span className="text-[#be123c] dark:text-[#fb7185] text-[12px] font-bold">
                        Low
                      </span>
                    )}
                  </div>
                </div>

                {/* Presenting Complaints */}
                <h3 className="mt-4 mb-1.5 text-[13px] tracking-[0.04em] font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase">
                  PRESENTING COMPLAINTS
                </h3>
                {activeVisit.complaints.length === 0 ? (
                  <div className="text-[#4a5072] dark:text-[#b4bad6] py-1.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                    No presenting complaints recorded.
                  </div>
                ) : (
                  activeVisit.complaints.map((c, idx) => (
                    <div
                      key={`${c.symptom}-${idx}`}
                      className="flex justify-between gap-2.5 py-1.5 border-t border-[#d9dcee] dark:border-[#2c3262]"
                    >
                      <span>{c.symptom}</span>
                      <b className="shrink-0 tabular-nums">{c.duration}</b>
                    </div>
                  ))
                )}
                {activeVisit.hpc && (
                  <div className="text-[13px] text-[#4a5072] dark:text-[#b4bad6] py-1.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                    <span className="font-semibold text-[#1a1d33] dark:text-[#e8eaf6]">HPC: </span>
                    {activeVisit.hpc}
                  </div>
                )}

                {/* Diagnosis and Status */}
                <h3 className="mt-4 mb-1.5 text-[13px] tracking-[0.04em] font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase">
                  DIAGNOSIS AND STATUS
                </h3>
                {activeVisit.dx.map((x, idx) => (
                  <div
                    key={`${x.name}-${idx}`}
                    className="py-2 border-t border-[#d9dcee] dark:border-[#2c3262]"
                  >
                    <div className="flex justify-between gap-2.5">
                      <b className="text-[#1a1d33] dark:text-white">{x.name}</b>
                      <b className={getStatusColorClass(x.status)}>{x.status}</b>
                    </div>
                    <div className="text-[#4a5072] dark:text-[#b4bad6] text-[13px] mt-0.5 whitespace-pre-line tabular-nums">
                      {x.trail.map((t) => `${t.date} · ${t.status}: ${t.note}`).join('\n')}
                    </div>
                  </div>
                ))}

                {/* Laboratory */}
                <h3 className="mt-4 mb-1.5 text-[13px] tracking-[0.04em] font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase">
                  LABORATORY
                </h3>
                {activeVisit.labs.length === 0 ? (
                  <div className="text-[#4a5072] dark:text-[#b4bad6] py-1.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                    No tests ordered.
                  </div>
                ) : (
                  activeVisit.labs.map((l) => (
                    <div
                      key={l.id}
                      className="flex justify-between items-start gap-2.5 py-1.5 border-t border-[#d9dcee] dark:border-[#2c3262]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{l.test}</span>
                          {l.raw.status === 'completed' && onInspectLabReport && (
                            <button
                              type="button"
                              onClick={() => onInspectLabReport(l.raw)}
                              className="text-[12px] font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
                            >
                              View full report
                            </button>
                          )}
                        </div>
                        {l.detailLine && (
                          <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5 font-mono tabular-nums">
                            {l.detailLine}
                          </div>
                        )}
                      </div>
                      <b
                        className={`shrink-0 ${
                          l.isPending
                            ? 'text-[#a15c00] dark:text-[#fbbf24]'
                            : l.isAbnormal
                            ? 'text-[#be123c] dark:text-[#fb7185]'
                            : 'text-[#1d4ed8] dark:text-[#93c5fd]'
                        }`}
                      >
                        {l.result}
                      </b>
                    </div>
                  ))
                )}

                {/* Prescription */}
                <h3 className="mt-4 mb-1.5 text-[13px] tracking-[0.04em] font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase">
                  PRESCRIPTION
                </h3>
                {activeVisit.rx.length === 0 ? (
                  <div className="text-[#4a5072] dark:text-[#b4bad6] py-1.5 border-t border-[#d9dcee] dark:border-[#2c3262]">
                    Nothing prescribed.
                  </div>
                ) : (
                  activeVisit.rx.map((r, idx) => (
                    <div
                      key={`${r.drug}-${idx}`}
                      className="flex justify-between gap-2.5 py-1.5 border-t border-[#d9dcee] dark:border-[#2c3262]"
                    >
                      <span>
                        {r.drug}
                        <span className="block text-[#4a5072] dark:text-[#b4bad6] text-[12px]">
                          {r.sig}
                        </span>
                      </span>
                      <b className="shrink-0 tabular-nums">qty {r.qty}</b>
                    </div>
                  ))
                )}

                {/* Plan and Advice */}
                <h3 className="mt-4 mb-1.5 text-[13px] tracking-[0.04em] font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase">
                  PLAN AND ADVICE
                </h3>
                <div className="pt-1 border-t border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6]">
                  {activeVisit.plan || 'No management plan or advice recorded.'}
                </div>
              </>
            ) : (
              <div className="text-center py-14 px-3 text-[#4a5072] dark:text-[#b4bad6]">
                Select a visit to see its details.
              </div>
            )}
          </div>
        </section>

        {/* Bottom Longitudinal Tracker: Diagnoses over time */}
        <section className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-4.5 py-4">
          <h2 className="m-0 mb-1 text-[16px] font-bold text-[#1a1d33] dark:text-white">
            Diagnoses over time
          </h2>
          <div className="text-[#4a5072] dark:text-[#b4bad6] mb-2.5 text-[13px]">
            A diagnosis starts as <b>Provisional</b> and changes to <b>Confirmed</b> or{' '}
            <b>Ruled out</b> when a result or a review settles it.
          </div>

          {diagnosisJourney.length === 0 ? (
            <div className="py-6 text-center text-[13px] text-[#4a5072] dark:text-[#b4bad6] border-t border-[#d9dcee] dark:border-[#2c3262]">
              No longitudinal diagnoses recorded for this patient yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-[minmax(180px,1.3fr)_130px_minmax(220px,2fr)_110px] gap-2.5 text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold py-1.5">
                  <span>DIAGNOSIS</span>
                  <span>FIRST SEEN</span>
                  <span>HOW IT CHANGED</span>
                  <span>NOW</span>
                </div>
                {diagnosisJourney.map((j, idx) => (
                  <div
                    key={`${j.name}-${idx}`}
                    className="grid grid-cols-[minmax(180px,1.3fr)_130px_minmax(220px,2fr)_110px] gap-2.5 py-2.5 border-t border-[#d9dcee] dark:border-[#2c3262] items-center"
                  >
                    <b className="text-[#1a1d33] dark:text-white">{j.name}</b>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
                      {j.firstSeen}
                    </span>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] text-[13px] whitespace-pre-line tabular-nums">
                      {j.trailLines}
                    </span>
                    <b className={getStatusColorClass(j.status)}>{j.status}</b>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Print-Only Summary Layout */}
      <div className="hidden print:block print-container p-6 bg-white text-slate-900 space-y-5">
        <PrintHeader
          settings={clinicSettings}
          documentTitle="PATIENT CLINICAL HISTORY SUMMARY"
          docNumber={patient.id}
        />
        <div className="text-xs font-semibold text-slate-700 -mt-2">
          Patient: {patient.name} ({patient.id}) • {patient.age} {patient.ageUnit === 'months' ? 'mos' : 'yrs'} • {patient.gender}
        </div>

        <div className="grid grid-cols-4 gap-3 border-y border-slate-300 py-3 text-xs">
          {summaryCards.map((c) => (
            <div key={c.label}>
              <div className="font-bold uppercase text-[10px] text-slate-500">{c.label}</div>
              <div className="font-semibold text-slate-900 whitespace-pre-line mt-0.5">{c.value}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{c.sub}</div>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1">
            Clinical Visits ({filteredVisits.length})
          </h2>
          {filteredVisits.map((v) => (
            <div key={v.id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1.5 break-inside-avoid">
              <div className="flex justify-between font-bold">
                <span>
                  {v.date} · {v.type} ({v.clinician})
                </span>
                <span>{v.sickLabel}</span>
              </div>
              {v.vitals && (
                <div className="text-slate-600 font-mono">
                  BP: {v.vitals.bp} | Temp: {v.vitals.temp}°C | Pulse: {v.vitals.hr} bpm | SpO2: {v.vitals.spo2}%
                </div>
              )}
              <div>
                <strong>Complaints:</strong>{' '}
                {v.complaints.map((c) => `${c.symptom} (${c.duration})`).join(', ') || 'None'}
              </div>
              <div>
                <strong>Diagnosis:</strong> {v.dx.map((d) => `${d.name} [${d.status}]`).join('; ')}
              </div>
              {v.labs.length > 0 && (
                <div>
                  <strong>Labs:</strong> {v.labs.map((l) => `${l.test}: ${l.result}`).join('; ')}
                </div>
              )}
              {v.rx.length > 0 && (
                <div>
                  <strong>Prescription:</strong>{' '}
                  {v.rx.map((r) => `${r.drug} (${r.sig}, qty ${r.qty})`).join('; ')}
                </div>
              )}
              {v.plan && (
                <div>
                  <strong>Plan &amp; Advice:</strong> {v.plan}
                </div>
              )}
            </div>
          ))}
        </div>

        {diagnosisJourney.length > 0 && (
          <div className="space-y-2 break-inside-avoid">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1">
              Diagnoses Over Time
            </h2>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-[10px] uppercase text-slate-600">
                  <th className="py-1.5 pr-3">Diagnosis</th>
                  <th className="py-1.5 pr-3">First Seen</th>
                  <th className="py-1.5 pr-3">Progression</th>
                  <th className="py-1.5">Current Status</th>
                </tr>
              </thead>
              <tbody>
                {diagnosisJourney.map((j, idx) => (
                  <tr key={idx} className="border-b border-slate-200 align-top">
                    <td className="py-1.5 pr-3 font-bold">{j.name}</td>
                    <td className="py-1.5 pr-3 font-mono">{j.firstSeen}</td>
                    <td className="py-1.5 pr-3 whitespace-pre-line">{j.trailLines}</td>
                    <td className="py-1.5 font-bold">{j.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
