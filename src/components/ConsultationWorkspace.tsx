import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { PrescriptionAssistModal } from './PrescriptionAssistModal';
import {
  ClinicSettings,
  ClinicalServiceItem,
  Consultation,
  ConsultationDraft,
  InsuranceProvider,
  InventoryItem,
  LabTest,
  Patient,
  Prescription,
  PrescriptionItem,
  Vitals,
} from '../types';

export type DiagnosisStatus = 'Provisional' | 'Confirmed' | 'Ruled out';
type DurationUnit = 'hours' | 'days' | 'weeks' | 'months';
type RxFreq = 'OD' | 'BD' | 'TDS' | 'QDS' | 'PRN';

interface ComplaintItem {
  sym: string;
  val: number;
  unit: DurationUnit;
}

interface DiagnosisItem {
  name: string;
  status: DiagnosisStatus;
}

export interface AvailableLabOption {
  name: string;
  price: number;
}

export interface ConsultationSubmission {
  symptoms: string;
  historyOfPresentingComplaint: string;
  diagnosis: string;
  diagnosisStatus: DiagnosisStatus;
  diagnosisNotes?: string;
  visitType: 'Consultation' | 'Review' | 'Follow-up';
  sickOffDays?: number;
  notes: string;
  prescribedDrugs: PrescriptionItem[];
  orderedLabTests: AvailableLabOption[];
  orderedProcedures: ClinicalServiceItem[];
  amendmentReason?: string;
}

interface ConsultationWorkspaceProps {
  patient: Patient;
  vitals: Vitals[];
  consultations: Consultation[];
  labTests: LabTest[];
  prescriptions: Prescription[];
  inventory: InventoryItem[];
  insuranceProviders?: InsuranceProvider[];
  clinicSettings?: ClinicSettings;
  symptomsList?: string[];
  diagnosesList?: string[];
  availableLabs: AvailableLabOption[];
  availableProcedures: ClinicalServiceItem[];
  existingDraft?: ConsultationDraft;
  editingConsultation?: Consultation;
  currency: string;
  consultationFee: number;
  onBackToQueue: () => void;
  onOpenPatientHistory: () => void;
  onOpenLabResultsModal: () => void;
  onOpenPrintModal: (payload: {
    docType: 'prescription' | 'medical_certificate';
    prescriptions: PrescriptionItem[];
    diagnosis: string;
    symptoms: string;
    historyOfPresentingComplaint: string;
    notes: string;
    sickOffDays?: number;
  }) => void;
  onSaveDraft: (draft: ConsultationDraft) => void;
  onCancelAmendment?: () => void;
  onSubmitConsult: (payload: ConsultationSubmission) => void;
}

const UNIT_ABBR: Record<DurationUnit, string> = {
  hours: 'Hr',
  days: 'Dy',
  weeks: 'Wks',
  months: 'Mns',
};

const FREQ_PER_DAY: Record<RxFreq, number> = {
  OD: 1,
  BD: 2,
  TDS: 3,
  QDS: 4,
  PRN: 0,
};

const FREQ_LABELS: Record<RxFreq, string> = {
  OD: 'Once Daily (OD)',
  BD: 'Twice Daily (BD)',
  TDS: 'Three Times Daily (TDS)',
  QDS: 'Four Times Daily (QDS)',
  PRN: 'As Needed (PRN)',
};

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

const CROSS_REACTIVITY_GROUPS: { triggerWords: string[]; drugWords: string[]; label: string }[] = [
  {
    triggerWords: ['penicillin', 'amoxicillin', 'ampicillin', 'amoxil', 'augmentin'],
    drugWords: ['penicillin', 'amoxicillin', 'ampicillin', 'amoxil', 'augmentin', 'cloxacillin', 'flucloxacillin', 'piperacillin'],
    label: 'penicillin-class antibiotic',
  },
  {
    triggerWords: ['sulfa', 'sulfonamide', 'cotrimoxazole', 'bactrim', 'septrin', 'sulfamethoxazole', 'fansidar'],
    drugWords: ['sulfa', 'sulfamethoxazole', 'cotrimoxazole', 'bactrim', 'septrin', 'fansidar', 'sulfadoxine'],
    label: 'sulfonamide-containing medicine',
  },
  {
    triggerWords: ['nsaid', 'aspirin', 'ibuprofen', 'diclofenac', 'naproxen'],
    drugWords: ['ibuprofen', 'diclofenac', 'aspirin', 'naproxen', 'indomethacin', 'piroxicam', 'ketorolac'],
    label: 'NSAID / aspirin-class medicine',
  },
  {
    triggerWords: ['cephalosporin', 'ceftriaxone', 'cefixime', 'cephalexin', 'cefuroxime'],
    drugWords: ['ceftriaxone', 'cefixime', 'cephalexin', 'cefuroxime', 'cefazolin', 'cefotaxime'],
    label: 'cephalosporin antibiotic',
  },
  {
    triggerWords: ['erythromycin', 'azithromycin', 'clarithromycin', 'macrolide'],
    drugWords: ['erythromycin', 'azithromycin', 'clarithromycin'],
    label: 'macrolide antibiotic',
  },
];

function parseUnitToken(token: string): DurationUnit {
  const t = token.toLowerCase();
  if (t.startsWith('hr') || t.startsWith('hour')) return 'hours';
  if (t.startsWith('wk') || t.startsWith('week')) return 'weeks';
  if (t.startsWith('mn') || t.startsWith('mo')) return 'months';
  return 'days';
}

function parseDraftComplaints(raw?: string): ComplaintItem[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/[,;\n]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((chunk) => {
      const m = chunk.match(/^(.*?)\s*\((\d+(?:\.\d+)?)\s*(hr|hrs|hour|hours|dy|dys|day|days|wk|wks|week|weeks|mn|mns|mo|mos|month|months)\)$/i);
      if (m && m[1].trim()) {
        return {
          sym: m[1].trim(),
          val: Math.max(1, Number(m[2]) || 1),
          unit: parseUnitToken(m[3]),
        };
      }
      const forMatch = chunk.match(/^(.*?)\s+(?:for|x|×|-|–|:)?\s*(\d+(?:\.\d+)?)\s*(hr|hrs|hour|hours|dy|dys|day|days|wk|wks|week|weeks|mn|mns|mo|mos|month|months)$/i);
      if (forMatch && forMatch[1].trim()) {
        return {
          sym: forMatch[1].trim(),
          val: Math.max(1, Number(forMatch[2]) || 1),
          unit: parseUnitToken(forMatch[3]),
        };
      }
      return { sym: chunk, val: 1, unit: 'days' as DurationUnit };
    });
}

function parseDraftDiagnoses(raw?: string, fallbackStatus?: DiagnosisStatus): DiagnosisItem[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/[;\n]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((chunk) => {
      const tagMatch = chunk.match(/^(.*?)\s*\[(Provisional|Confirmed|Ruled out)\]$/i);
      if (tagMatch && tagMatch[1].trim()) {
        const sLower = tagMatch[2].toLowerCase();
        const status: DiagnosisStatus =
          sLower === 'provisional' ? 'Provisional' : sLower === 'ruled out' ? 'Ruled out' : 'Confirmed';
        return { name: tagMatch[1].trim(), status };
      }
      return { name: chunk, status: fallbackStatus || 'Provisional' };
    });
}

function toIsoDate(dateStr?: string): string {
  if (!dateStr) return new Date().toISOString().slice(0, 10);
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr.slice(0, 10);
  return d.toISOString().slice(0, 10);
}

function formatClock(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '—';
  const pad = (n: number) => (n < 10 ? `0${n}` : String(n));
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ConsultationWorkspace({
  patient,
  vitals,
  consultations,
  labTests,
  prescriptions,
  inventory,
  insuranceProviders = [],
  symptomsList = [],
  diagnosesList = [],
  availableLabs,
  availableProcedures,
  existingDraft,
  editingConsultation,
  currency,
  consultationFee,
  onBackToQueue,
  onOpenPatientHistory,
  onOpenLabResultsModal,
  onOpenPrintModal,
  onSaveDraft,
  onCancelAmendment,
  onSubmitConsult,
}: ConsultationWorkspaceProps) {
  const [flash, setFlash] = useState<string>('');
  const [triedSign, setTriedSign] = useState(false);
  const [signedNotice, setSignedNotice] = useState<string>('');
  const [amendmentReason, setAmendmentReason] = useState('');

  // Section 1: Presenting complaints
  const [complaints, setComplaints] = useState<ComplaintItem[]>(() =>
    parseDraftComplaints(existingDraft?.symptoms)
  );
  const [cSym, setCSym] = useState('');
  const [cVal, setCVal] = useState('');
  const [cUnit, setCUnit] = useState<DurationUnit>('days');
  const [showSymSuggest, setShowSymSuggest] = useState(false);
  const [hpc, setHpc] = useState(existingDraft?.historyOfPresentingComplaint || '');

  // Section 2: Diagnosis & Plan
  const [diagnoses, setDiagnoses] = useState<DiagnosisItem[]>(() =>
    parseDraftDiagnoses(existingDraft?.diagnosis, existingDraft?.diagnosisStatus)
  );
  const [dName, setDName] = useState('');
  const [showDxSuggest, setShowDxSuggest] = useState(false);
  const [followUpDays, setFollowUpDays] = useState<number>(0);
  const [plan, setPlan] = useState(existingDraft?.notes || '');

  // Section 3: Lab orders
  const [selectedLabNames, setSelectedLabNames] = useState<Record<string, boolean>>({});
  const [selectedProcedureIds, setSelectedProcedureIds] = useState<string[]>(
    () => existingDraft?.orderedProcedures?.map((procedure) => procedure.id) || []
  );

  // Section 4: Prescription
  const [isManualDrug, setIsManualDrug] = useState(false);
  const [rxDrugId, setRxDrugId] = useState('');
  const [rxManualName, setRxManualName] = useState('');
  const [rxStrength, setRxStrength] = useState('');
  const [rxUnits, setRxUnits] = useState('1');
  const [rxFreq, setRxFreq] = useState<RxFreq>('TDS');
  const [rxDays, setRxDays] = useState<number>(5);
  const [rxQtyManual, setRxQtyManual] = useState<string | undefined>(undefined);
  const [rxReason, setRxReason] = useState('');
  const [rxList, setRxList] = useState<PrescriptionItem[]>(existingDraft?.prescribedDrugs || []);
  const [showRxAssist, setShowRxAssist] = useState(false);
  const [showInlineDrugInfo, setShowInlineDrugInfo] = useState(false);

  // Right Panel: Trend & Summary
  const [trendMode, setTrendMode] = useState<'bp' | 'weight'>('bp');
  const [sickEnabled, setSickEnabled] = useState<boolean>(
    Boolean(existingDraft?.sickOffDays && existingDraft.sickOffDays > 0)
  );
  const [sickDays, setSickDays] = useState<number>(
    existingDraft?.sickOffDays && existingDraft.sickOffDays > 0 ? existingDraft.sickOffDays : 2
  );

  // Reset cleanly if patient switches
  useEffect(() => {
    setComplaints(parseDraftComplaints(existingDraft?.symptoms));
    setHpc(existingDraft?.historyOfPresentingComplaint || '');
    setDiagnoses(parseDraftDiagnoses(existingDraft?.diagnosis, existingDraft?.diagnosisStatus));
    setPlan(existingDraft?.notes || '');
    setRxList(existingDraft?.prescribedDrugs || []);
    setSickEnabled(Boolean(existingDraft?.sickOffDays && existingDraft.sickOffDays > 0));
    setSickDays(existingDraft?.sickOffDays && existingDraft.sickOffDays > 0 ? existingDraft.sickOffDays : 2);
    setSelectedLabNames({});
    setSelectedProcedureIds(existingDraft?.orderedProcedures?.map((procedure) => procedure.id) || []);
    setCSym('');
    setCVal('');
    setDName('');
    setFollowUpDays(0);
    setRxDrugId('');
    setRxManualName('');
    setRxStrength('');
    setRxUnits('1');
    setRxFreq('TDS');
    setRxDays(5);
    setRxQtyManual(undefined);
    setRxReason('');
    setTriedSign(false);
    setSignedNotice('');
    setAmendmentReason('');
    setFlash(existingDraft ? 'Loaded your saved consultation draft for this patient.' : '');
  }, [patient.id]);

  // Derived patient clinical context
  const patientVitalsAsc = useMemo(
    () =>
      [...vitals]
        .filter((v) => v.patientId === patient.id)
        .sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()),
    [vitals, patient.id]
  );

  const latestVitals = patientVitalsAsc.length > 0 ? patientVitalsAsc[patientVitalsAsc.length - 1] : undefined;

  const patientConsultsDesc = useMemo(
    () =>
      [...consultations]
        .filter((c) => c.patientId === patient.id)
        .sort((a, b) => new Date(b.consultedAt).getTime() - new Date(a.consultedAt).getTime()),
    [consultations, patient.id]
  );

  const patientLabsDesc = useMemo(
    () =>
      [...labTests]
        .filter((l) => l.patientId === patient.id)
        .sort(
          (a, b) =>
            new Date(b.completedAt || b.orderedAt).getTime() -
            new Date(a.completedAt || a.orderedAt).getTime()
        ),
    [labTests, patient.id]
  );

  const patientRxsDesc = useMemo(
    () =>
      [...prescriptions]
        .filter((r) => r.patientId === patient.id)
        .sort((a, b) => new Date(b.prescribedAt).getTime() - new Date(a.prescribedAt).getTime()),
    [prescriptions, patient.id]
  );

  const patientAllergies = useMemo(() => {
    const items: { text: string; allergenText: string; severity?: string; date?: string }[] = [];
    if (patient.allergyRecords && patient.allergyRecords.length > 0) {
      patient.allergyRecords.forEach((rec) => {
        const name = rec.allergen?.trim();
        if (name && !items.some((x) => x.allergenText.toLowerCase() === name.toLowerCase())) {
          items.push({
            text: rec.severity ? `${name} (${rec.severity})` : name,
            allergenText: name,
            severity: rec.severity,
          });
        }
      });
    } else if (patient.allergies && patient.allergies.length > 0) {
      patient.allergies.forEach((a) => {
        const name = a.trim();
        if (name && !items.some((x) => x.allergenText.toLowerCase() === name.toLowerCase())) {
          items.push({ text: name, allergenText: name });
        }
      });
    }
    patientConsultsDesc.forEach((c) => {
      const combined = `${c.diagnosis || ''} ${c.notes || ''}`.toLowerCase();
      if (ALLERGY_KEYWORDS.some((kw) => combined.includes(kw))) {
        const label = (c.diagnosis || '').trim();
        if (label && !items.some((x) => x.allergenText.toLowerCase() === label.toLowerCase())) {
          items.push({ text: label, allergenText: label, date: toIsoDate(c.consultedAt) });
        }
      }
    });
    return items;
  }, [patient.allergyRecords, patient.allergies, patientConsultsDesc]);

  const patientConditionsAndMeds = useMemo(() => {
    const lines: string[] = [];
    if (patient.chronicConditions && patient.chronicConditions.length > 0) {
      patient.chronicConditions.forEach((cond) => {
        const trimmed = cond.trim();
        if (trimmed && !lines.some((l) => l.toLowerCase() === trimmed.toLowerCase())) {
          lines.push(trimmed);
        }
      });
    }
    patientConsultsDesc.forEach((c) => {
      const dx = (c.diagnosis || '').trim();
      const lower = dx.toLowerCase();
      const status = c.diagnosisStatus || 'Confirmed';
      if (dx && status !== 'Ruled out' && CHRONIC_KEYWORDS.some((kw) => lower.includes(kw))) {
        const entry = `${dx} (${status.toLowerCase()})`;
        if (!lines.some((l) => l.toLowerCase().includes(lower))) {
          lines.push(entry);
        }
      }
    });

    if (patient.currentMedications && patient.currentMedications.length > 0) {
      patient.currentMedications.forEach((m) => {
        const medName = m.medicine?.trim();
        if (!medName) return;
        const formatted = `${medName}${m.dose ? ` ${m.dose.trim()}` : ''}${m.frequency ? ` · ${m.frequency.trim()}` : ''} (current)`;
        if (!lines.some((l) => l.toLowerCase().includes(medName.toLowerCase()))) {
          lines.push(formatted);
        }
      });
    }

    const latestRx = patientRxsDesc[0];
    if (latestRx && latestRx.medications.length > 0) {
      latestRx.medications.slice(0, 2).forEach((m) => {
        const formatted = `${m.drugName}${m.dosage ? ` ${m.dosage}` : ''}${m.frequency ? ` ${m.frequency.toLowerCase()}` : ''}`;
        if (!lines.some((l) => l.toLowerCase().includes(m.drugName.toLowerCase()))) {
          lines.push(formatted);
        }
      });
    }
    return lines;
  }, [patient.chronicConditions, patient.currentMedications, patientConsultsDesc, patientRxsDesc]);

  const insurerName = useMemo(() => {
    if (!patient.insuranceProviderId || patient.insuranceProviderId === 'INS-CASH') return null;
    return insuranceProviders.find((p) => p.id === patient.insuranceProviderId)?.name || patient.insuranceProviderName || null;
  }, [patient.insuranceProviderId, patient.insuranceProviderName, insuranceProviders]);
  const patientInsuranceProvider = useMemo(
    () => insuranceProviders.find(provider => provider.id === patient.insuranceProviderId),
    [insuranceProviders, patient.insuranceProviderId]
  );

  // Chip styling helper matching exact palette
  const chipClass = (active: boolean, extra = '') =>
    `min-h-[34px] px-2.5 rounded-full text-[12px] font-semibold cursor-pointer border transition-colors whitespace-nowrap ${
      active
        ? 'border-transparent bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
        : 'border-[#b9bfdc] dark:border-[#3a4180] bg-transparent text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141]'
    } ${extra}`;

  // Complaints actions
  const filteredSymptoms = useMemo(() => {
    const q = cSym.trim().toLowerCase();
    if (!q) return symptomsList.slice(0, 8);
    return symptomsList
      .filter((s) => s.toLowerCase().includes(q) && !complaints.some((c) => c.sym.toLowerCase() === s.toLowerCase()))
      .slice(0, 10);
  }, [cSym, symptomsList, complaints]);

  const handleAddComplaint = () => {
    const trimmed = cSym.trim();
    const num = Number(cVal);
    if (!trimmed) {
      setFlash('Enter the symptom or complaint first.');
      return;
    }
    if (!(num > 0)) {
      setFlash('Enter how long it has lasted, for example 3 Dy.');
      return;
    }
    setComplaints((prev) => [...prev, { sym: trimmed, val: num, unit: cUnit }]);
    setCSym('');
    setCVal('');
    setFlash('');
  };

  // Diagnoses actions
  const filteredDiagnoses = useMemo(() => {
    const q = dName.trim().toLowerCase();
    if (!q) return diagnosesList.slice(0, 8);
    return diagnosesList.filter((d) => d.toLowerCase().includes(q)).slice(0, 10);
  }, [dName, diagnosesList]);

  const handleAddDiagnosis = (overrideName?: string) => {
    const val = (overrideName ?? dName).trim();
    if (!val) {
      setFlash('Type the diagnosis first.');
      return;
    }
    if (diagnoses.some((d) => d.name.toLowerCase() === val.toLowerCase())) {
      setFlash(`"${val}" is already listed.`);
      return;
    }
    setDiagnoses((prev) => [...prev, { name: val, status: 'Provisional' }]);
    setDName('');
    setShowDxSuggest(false);
    setFlash('');
  };

  const provisionalCount = diagnoses.filter((d) => d.status === 'Provisional').length;

  // Lab investigations actions
  const orderedLabTests = useMemo(
    () => availableLabs.filter((l) => Boolean(selectedLabNames[l.name])),
    [availableLabs, selectedLabNames]
  );
  const orderedProcedures = useMemo(
    () => availableProcedures.filter((procedure) => selectedProcedureIds.includes(procedure.id)),
    [availableProcedures, selectedProcedureIds]
  );
  const completedLabsCount = patientLabsDesc.filter((l) => l.status === 'completed').length;

  // Prescription logic
  const prescribableStock = useMemo(
    () => inventory.filter((item) => item.prescribable !== false),
    [inventory]
  );

  const selectedStockDrug = useMemo(
    () => prescribableStock.find((item) => item.id === rxDrugId),
    [prescribableStock, rxDrugId]
  );

  const perDay = FREQ_PER_DAY[rxFreq];
  const unitsNum = Number(rxUnits) || 0;
  const autoQty = perDay > 0 ? Math.ceil(unitsNum * perDay * rxDays) : 0;
  const rxQtyDisplay = rxQtyManual !== undefined ? rxQtyManual : autoQty > 0 ? String(autoQty) : '';
  const qtyNum = Number(rxQtyDisplay) || 0;

  const activeDrugLabel = isManualDrug
    ? rxManualName.trim()
    : selectedStockDrug?.name || '';

  const checkDrugAllergyConflict = useCallback(
    (drugLabel: string, genericName?: string) => {
      if (!drugLabel || patientAllergies.length === 0) return null;
      const drugSearchText = `${drugLabel} ${genericName || ''}`.toLowerCase();

      for (const allergy of patientAllergies) {
        const allergyLower = allergy.allergenText.toLowerCase();
        for (const grp of CROSS_REACTIVITY_GROUPS) {
          const patientHasTrigger = grp.triggerWords.some((w) => allergyLower.includes(w));
          const drugMatchesGroup = grp.drugWords.some((w) => drugSearchText.includes(w));
          if (patientHasTrigger && drugMatchesGroup) {
            return {
              allergyLabel: allergy.date ? `${allergy.text} (${allergy.date})` : allergy.text,
              detail: `${drugLabel} is a ${grp.label}.`,
            };
          }
        }
        const tokens = allergyLower.split(/[^a-z0-9]+/).filter((t) => t.length >= 4);
        const directMatch = tokens.find(
          (tok) => !['allergy', 'allergic', 'rash', 'reaction', 'mild', 'moderate', 'severe'].includes(tok) && drugSearchText.includes(tok)
        );
        if (directMatch) {
          return {
            allergyLabel: allergy.date ? `${allergy.text} (${allergy.date})` : allergy.text,
            detail: `${drugLabel} matches the recorded allergy (${directMatch}).`,
          };
        }
      }
      return null;
    },
    [patientAllergies]
  );

  const allergyConflictInfo = useMemo(
    () => checkDrugAllergyConflict(activeDrugLabel, selectedStockDrug?.genericName),
    [checkDrugAllergyConflict, activeDrugLabel, selectedStockDrug?.genericName]
  );

  const patientMedicationNames = useMemo(() => {
    const names = new Set<string>();
    (patient.currentMedications || []).forEach((m) => {
      if (m.medicine?.trim()) names.add(m.medicine.trim());
    });
    rxList.forEach((r) => {
      if (r.drugName?.trim()) names.add(r.drugName.trim());
    });
    return Array.from(names);
  }, [patient.currentMedications, rxList]);

  const stockNote = useMemo(() => {
    if (isManualDrug || !selectedStockDrug) return '';
    if (selectedStockDrug.dispensaryStock <= 0) {
      return 'Out of stock in the dispensary. The patient may need to buy it outside.';
    }
    if (qtyNum > selectedStockDrug.dispensaryStock) {
      return `Only ${selectedStockDrug.dispensaryStock} in stock. The dispensary can supply part of this.`;
    }
    return '';
  }, [isManualDrug, selectedStockDrug, qtyNum]);

  const handleSelectStockDrug = (id: string) => {
    setRxDrugId(id);
    setRxQtyManual(undefined);
    setRxReason('');
    const found = prescribableStock.find((item) => item.id === id);
    if (found) {
      const derivedStrength =
        found.strengthValue && found.strengthUnit
          ? `${found.strengthValue}${found.strengthUnit}`
          : found.name.match(/\b\d+(?:\.\d+)?\s*(?:mg|g|mcg|ml|iu|%)\b/i)?.[0] ||
            (found.category === 'Antibiotic' ? '500mg' : '');
      setRxStrength(derivedStrength);
    } else {
      setRxStrength('');
    }
  };

  const handleAddRx = () => {
    if (!activeDrugLabel) {
      setFlash('Choose or type the medication first.');
      return;
    }
    if (!(unitsNum > 0)) {
      setFlash('Enter the units per dose.');
      return;
    }
    if (!(qtyNum > 0)) {
      setFlash('Enter the quantity to prescribe.');
      return;
    }
    if (allergyConflictInfo && rxReason.trim().length < 3) {
      setFlash('Give a reason before prescribing against an allergy alert.');
      return;
    }

    const strengthPart = rxStrength.trim() ? `${rxStrength.trim()} · ` : '';
    const unitLabel = unitsNum === 1 ? 'unit' : 'units';
    const sigText = `${strengthPart}${unitsNum} ${unitLabel} ${rxFreq} for ${rxDays} days`;

    const newItem: PrescriptionItem = {
      drugId: isManualDrug || !selectedStockDrug ? `custom-drug-${Date.now()}` : selectedStockDrug.id,
      drugName: activeDrugLabel,
      dosage: rxStrength.trim()
        ? unitsNum !== 1
          ? `${rxStrength.trim()} (${unitsNum} ${selectedStockDrug?.unit || 'units'}/dose)`
          : rxStrength.trim()
        : `${unitsNum} ${unitLabel}/dose`,
      frequency: FREQ_LABELS[rxFreq],
      duration: `${rxDays} Days`,
      qtyPrescribed: qtyNum,
      qtyDispensed: 0,
      instructions: allergyConflictInfo ? `Allergy override: ${rxReason.trim()}` : sigText,
    };

    setRxList((prev) => [...prev, newItem]);
    setRxDrugId('');
    setRxManualName('');
    setRxStrength('');
    setRxUnits('1');
    setRxReason('');
    setRxQtyManual(undefined);
    setFlash('');
  };

  // Serialization helpers for saving Consultation & Drafts cleanly
  const serializeSymptoms = () =>
    complaints.map((c) => `${c.sym} (${c.val} ${UNIT_ABBR[c.unit]})`).join(', ');

  const serializeDiagnosis = (): {
    diagnosis: string;
    diagnosisStatus: DiagnosisStatus;
    diagnosisNotes?: string;
  } => {
    if (diagnoses.length === 0) {
      return { diagnosis: '', diagnosisStatus: 'Provisional' };
    }
    const overallStatus: DiagnosisStatus = diagnoses.some((d) => d.status === 'Provisional')
      ? 'Provisional'
      : diagnoses.every((d) => d.status === 'Ruled out')
      ? 'Ruled out'
      : 'Confirmed';

    const serializedDx =
      diagnoses.length === 1
        ? diagnoses[0].name
        : diagnoses
            .map((d) => (d.status !== overallStatus ? `${d.name} [${d.status}]` : d.name))
            .join('; ');

    const noteParts: string[] = [];
    if (provisionalCount > 0 && followUpDays > 0) {
      noteParts.push(`Follow-up in ${followUpDays} days to confirm provisional diagnosis.`);
    }

    return {
      diagnosis: serializedDx,
      diagnosisStatus: overallStatus,
      diagnosisNotes: noteParts.length > 0 ? noteParts.join(' ') : undefined,
    };
  };

  const buildPlanText = () => {
    const trimmed = plan.trim();
    if (provisionalCount > 0 && followUpDays > 0) {
      const fupPhrase = `Follow-up in ${followUpDays} days to confirm`;
      if (!trimmed.toLowerCase().includes('follow-up') && !trimmed.toLowerCase().includes('follow up')) {
        return trimmed ? `${trimmed} Follow-up in ${followUpDays} days.` : `Follow-up in ${followUpDays} days to review results and confirm diagnosis.`;
      }
    }
    return trimmed;
  };

  const handleSaveDraftClick = () => {
    const dxData = serializeDiagnosis();
    onSaveDraft({
      patientId: patient.id,
      symptoms: serializeSymptoms(),
      historyOfPresentingComplaint: hpc.trim(),
      diagnosis: dxData.diagnosis,
      diagnosisStatus: dxData.diagnosisStatus,
      visitType: patientConsultsDesc.length > 0 ? 'Review' : 'Consultation',
      sickOffDays: sickEnabled ? sickDays : undefined,
      notes: buildPlanText(),
      prescribedDrugs: rxList,
      orderedProcedures,
    });
    setFlash('Draft saved. The patient stays in the queue.');
  };

  const handlePrintClick = () => {
    if (rxList.length === 0 && !sickEnabled) {
      setFlash('Add a prescription or a sick-off note first.');
      return;
    }
    const dxData = serializeDiagnosis();
    onOpenPrintModal({
      docType: rxList.length > 0 ? 'prescription' : 'medical_certificate',
      prescriptions: rxList,
      diagnosis: dxData.diagnosis,
      symptoms: serializeSymptoms(),
      historyOfPresentingComplaint: hpc.trim(),
      notes: buildPlanText(),
      sickOffDays: sickEnabled ? sickDays : undefined,
    });
  };

  const handleSignAndFinalize = () => {
    if (complaints.length === 0 || diagnoses.length === 0) {
      setTriedSign(true);
      setFlash('Add at least one presenting complaint and one diagnosis before signing.');
      return;
    }
    if (editingConsultation && !amendmentReason.trim()) {
      setFlash('Enter a reason for amending the completed consultation.');
      return;
    }

    const dxData = serializeDiagnosis();
    const finalPlan = buildPlanText();
    const visitType: 'Consultation' | 'Review' | 'Follow-up' =
      patientConsultsDesc.length > 0 ? 'Review' : 'Consultation';

    onSubmitConsult({
      symptoms: serializeSymptoms(),
      historyOfPresentingComplaint: hpc.trim(),
      diagnosis: dxData.diagnosis,
      diagnosisStatus: dxData.diagnosisStatus,
      diagnosisNotes: dxData.diagnosisNotes,
      visitType,
      sickOffDays: sickEnabled ? sickDays : undefined,
      notes: finalPlan,
      prescribedDrugs: rxList,
      orderedLabTests,
      orderedProcedures,
      amendmentReason: editingConsultation ? amendmentReason.trim() : undefined,
    });

    if (editingConsultation) {
      setFlash('');
      setSignedNotice('');
      return;
    }

    const nowClock = formatClock(new Date());
    const labCount = orderedLabTests.length;
    const msg =
      labCount > 0
        ? `Sent to lab & saved draft at ${nowClock}. ${labCount} lab ${labCount === 1 ? 'test' : 'tests'} ordered.`
        : `Signed and finalized at ${nowClock}.${
            provisionalCount > 0
              ? ` ${provisionalCount} ${provisionalCount === 1 ? 'diagnosis is' : 'diagnoses are'} left provisional and will show as pending confirmation${
                  followUpDays > 0 ? `, with a follow-up in ${followUpDays} days.` : '.'
                }`
              : ''
          }${rxList.length > 0 ? ' Prescription sent to the dispensary.' : ''}`;

    setFlash('');
    if (labCount === 0) {
      onBackToQueue();
    } else {
      setSignedNotice(msg);
    }
  };

  // Vitals display rows
  const vitalCards = useMemo(() => {
    if (!latestVitals) {
      return [
        { label: 'BLOOD PRESSURE', val: '—', unit: 'mmHg', bad: false, flag: 'Not recorded', span2: false },
        { label: 'TEMPERATURE', val: '—', unit: '°C', bad: false, flag: 'Not recorded', span2: false },
        { label: 'HEART RATE', val: '—', unit: 'bpm', bad: false, flag: 'Not recorded', span2: false },
        { label: 'SPO2', val: '—', unit: '%', bad: false, flag: 'Not recorded', span2: false },
        { label: 'WEIGHT', val: '—', unit: 'kg', bad: false, flag: 'Not recorded', span2: true },
      ];
    }
    const hasBp = latestVitals.bpSystolic > 0 && latestVitals.bpDiastolic > 0;
    const hasTemp = latestVitals.temp > 0;
    const hasHr = latestVitals.heartRate > 0;
    const hasSpo2 = latestVitals.spo2 > 0;
    const hasWeight = latestVitals.weight > 0;

    const bpHigh = hasBp && (latestVitals.bpSystolic >= 140 || latestVitals.bpDiastolic >= 90);
    const fever = hasTemp && latestVitals.temp >= 37.5;
    const hrBad = hasHr && (latestVitals.heartRate > 100 || latestVitals.heartRate < 60);
    const spoLow = hasSpo2 && latestVitals.spo2 < 95;

    return [
      {
        label: 'BLOOD PRESSURE',
        val: hasBp ? `${latestVitals.bpSystolic}/${latestVitals.bpDiastolic}` : '—',
        unit: 'mmHg',
        bad: bpHigh,
        flag: !hasBp ? 'Not recorded' : bpHigh ? 'High' : 'Normal',
        span2: false,
      },
      {
        label: 'TEMPERATURE',
        val: hasTemp ? latestVitals.temp.toFixed(1) : '—',
        unit: '°C',
        bad: fever,
        flag: !hasTemp ? 'Not recorded' : fever ? 'Fever' : 'Normal',
        span2: false,
      },
      {
        label: 'HEART RATE',
        val: hasHr ? String(latestVitals.heartRate) : '—',
        unit: 'bpm',
        bad: hrBad,
        flag: !hasHr ? 'Not recorded' : latestVitals.heartRate > 100 ? 'High' : latestVitals.heartRate < 60 ? 'Low' : 'Normal',
        span2: false,
      },
      {
        label: 'SPO2',
        val: hasSpo2 ? String(latestVitals.spo2) : '—',
        unit: '%',
        bad: spoLow,
        flag: !hasSpo2 ? 'Not recorded' : spoLow ? 'Low' : 'Normal',
        span2: false,
      },
      {
        label: 'WEIGHT',
        val: hasWeight ? String(latestVitals.weight) : '—',
        unit: 'kg',
        bad: false,
        flag: hasWeight ? 'Recorded at triage' : 'Not recorded',
        span2: true,
      },
    ];
  }, [latestVitals]);

  // SVG Trend Chart from real patient vitals history (last 4 valid readings max)
  const chartData = useMemo(() => {
    const validPoints =
      trendMode === 'bp'
        ? patientVitalsAsc.filter((v) => v.bpSystolic > 0 && v.bpDiastolic > 0).slice(-4)
        : patientVitalsAsc.filter((v) => v.weight > 0).slice(-4);
    if (validPoints.length === 0) return null;

    const xPositions =
      validPoints.length === 1
        ? [162.5]
        : validPoints.length === 2
        ? [80, 245]
        : validPoints.length === 3
        ? [60, 162.5, 265]
        : [50, 125, 200, 275];

    const todayIso = new Date().toISOString().slice(0, 10);
    const xLabels = validPoints.map((v, idx) => {
      const iso = toIsoDate(v.recordedAt);
      if (iso === todayIso && idx === validPoints.length - 1) return 'Today';
      return new Date(v.recordedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    });

    if (trendMode === 'bp') {
      const sysVals = validPoints.map((v) => v.bpSystolic);
      const diaVals = validPoints.map((v) => v.bpDiastolic);
      const all = [...sysVals, ...diaVals];
      const rawLo = Math.min(60, ...all);
      const rawHi = Math.max(140, ...all);
      const lo = Math.floor(rawLo / 10) * 10;
      const hi = Math.ceil((rawHi + 5) / 10) * 10;
      const toY = (v: number) => 15 + ((hi - v) / Math.max(1, hi - lo)) * 100;

      return {
        y0: String(hi),
        y1: String(Math.round((hi + lo) / 2)),
        y2: String(lo),
        xPositions,
        xLabels,
        seriesA: sysVals.map((v, i) => ({ x: xPositions[i], y: toY(v), val: v })),
        seriesB: diaVals.map((v, i) => ({ x: xPositions[i], y: toY(v), val: v })),
        colorA: '#3b82f6',
        colorB: '#22c55e',
        labelA: 'Systolic BP (mmHg)',
        labelB: 'Diastolic BP (mmHg)',
      };
    }

    const wVals = validPoints.map((v) => v.weight);
    const rawLo = Math.min(...wVals) - 2;
    const rawHi = Math.max(...wVals) + 2;
    const lo = Math.max(0, Math.floor(rawLo));
    const hi = Math.max(lo + 4, Math.ceil(rawHi));
    const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1));
    const toY = (v: number) => 15 + ((hi - v) / Math.max(1, hi - lo)) * 100;

    return {
      y0: fmt(hi),
      y1: fmt((hi + lo) / 2),
      y2: fmt(lo),
      xPositions,
      xLabels,
      seriesA: wVals.map((v, i) => ({ x: xPositions[i], y: toY(v), val: v })),
      seriesB: null,
      colorA: '#f59e0b',
      colorB: '',
      labelA: 'Weight (kg)',
      labelB: '',
    };
  }, [patientVitalsAsc, trendMode]);

  const lastConsult = patientConsultsDesc[0];
  const totalHistoryEpisodes = patientConsultsDesc.length;

  const summaryRows = [
    {
      label: 'Presenting complaint',
      val: complaints.length > 0 ? `✓ ${complaints.length} added` : 'Required',
      color:
        complaints.length > 0
          ? 'text-[#1d4ed8] dark:text-[#93c5fd]'
          : triedSign
          ? 'text-[#be123c] dark:text-[#fb7185]'
          : 'text-[#a15c00] dark:text-[#fbbf24]',
    },
    {
      label: 'Diagnosis',
      val:
        diagnoses.length > 0
          ? `✓ ${diagnoses.length}${provisionalCount > 0 ? ` (${provisionalCount} provisional)` : ''}`
          : 'Required',
      color:
        diagnoses.length > 0
          ? 'text-[#1d4ed8] dark:text-[#93c5fd]'
          : triedSign
          ? 'text-[#be123c] dark:text-[#fb7185]'
          : 'text-[#a15c00] dark:text-[#fbbf24]',
    },
    {
      label: 'Lab tests',
      val: orderedLabTests.length > 0 ? `${orderedLabTests.length} to send` : 'None ordered',
      color: orderedLabTests.length > 0 ? 'text-[#1d4ed8] dark:text-[#93c5fd]' : 'text-[#4a5072] dark:text-[#b4bad6]',
    },
    {
      label: 'Prescription',
      val: rxList.length > 0 ? `${rxList.length} ${rxList.length === 1 ? 'item' : 'items'}` : 'None',
      color: rxList.length > 0 ? 'text-[#1d4ed8] dark:text-[#93c5fd]' : 'text-[#4a5072] dark:text-[#b4bad6]',
    },
    {
      label: 'Sick-off',
      val: sickEnabled ? `${sickDays} ${sickDays === 1 ? 'day' : 'days'}` : 'No',
      color: sickEnabled ? 'text-[#1d4ed8] dark:text-[#93c5fd]' : 'text-[#4a5072] dark:text-[#b4bad6]',
    },
  ];

  const inputClass =
    'min-h-[38px] w-full px-2.5 rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] text-[#1a1d33] dark:text-[#e8eaf6] text-[14px] focus:outline-hidden focus:ring-2 focus:ring-[#7c5cf0]/40 focus:border-[#7c5cf0]';

  return (
    <div className="space-y-3 text-[14px] text-[#1a1d33] dark:text-[#e8eaf6]">
      {/* Flash Notice Banner */}
      {flash && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white font-semibold flex items-center justify-between gap-3"
        >
          <span>{flash}</span>
          <button
            type="button"
            onClick={() => setFlash('')}
            aria-label="Dismiss message"
            className="px-1.5 py-0.5 rounded-[6px] hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* Active Consultation Patient Overview Card */}
      <section className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-3.5 py-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <b className="text-[16px] text-[#1a1d33] dark:text-white">
            {editingConsultation ? 'Amending completed consultation' : 'Active consultation'}
          </b>
          <span className="ml-auto text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#5b3fd0] dark:border-[#c4b5fd] rounded-[8px] px-2.5 py-[3px] text-[12px] font-bold tabular-nums">
            GP consult rate: {currency} {consultationFee.toLocaleString()}
          </span>
        </div>

        {editingConsultation && (
          <p className="mt-2 text-[12px] text-amber-800 dark:text-amber-200">
            This saves a linked amendment; the original consultation remains unchanged. Existing lab and prescription records are not modified.
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 mt-2.5">
          {/* PATIENT PROFILE */}
          <div className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] px-2.5 py-2 bg-[#f0f2fa] dark:bg-[#1b2141]">
            <div className="text-[11px] font-bold tracking-[0.04em] text-[#1d4ed8] dark:text-[#93c5fd] uppercase">
              PATIENT PROFILE
            </div>
            <div className="text-[14px] mt-0.5 text-[#1a1d33] dark:text-[#e8eaf6] whitespace-pre-line">
              Age {patient.age} {patient.ageUnit === 'months' ? 'mos' : 'yrs'} · {patient.gender}
              {'\n'}
              {patient.phone ? `Phone ${patient.phone}` : 'No phone'}
              {patient.dob ? ` · DOB ${patient.dob}` : ''}
            </div>
            {(insurerName || patient.nextOfKinName) && (
              <div className="text-[12px] text-[#4a5072] dark:text-[#b4bad6] mt-0.5 truncate">
                {insurerName || 'Standard cash'}
                {patient.nextOfKinName ? ` · NOK: ${patient.nextOfKinName}` : ''}
              </div>
            )}
          </div>

          {/* ALLERGIES */}
          <div
            className={`border rounded-[10px] px-2.5 py-2 bg-[#f0f2fa] dark:bg-[#1b2141] ${
              patientAllergies.length > 0
                ? 'border-[#be123c] dark:border-[#fb7185]'
                : 'border-[#d9dcee] dark:border-[#2c3262]'
            }`}
          >
            <div className="text-[11px] font-bold tracking-[0.04em] text-[#be123c] dark:text-[#fb7185] uppercase">
              ALLERGIES
            </div>
            <div className="text-[14px] mt-0.5 text-[#1a1d33] dark:text-[#e8eaf6] whitespace-pre-line">
              {patientAllergies.length > 0
                ? patientAllergies.map((a) => (a.date ? `${a.text} (${a.date})` : a.text)).join('\n')
                : patient.noKnownAllergies
                ? 'No known allergies confirmed'
                : 'No known allergies recorded'}
            </div>
          </div>

          {/* CONDITIONS AND MEDICINES */}
          <div className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] px-2.5 py-2 bg-[#f0f2fa] dark:bg-[#1b2141]">
            <div className="text-[11px] font-bold tracking-[0.04em] text-[#a15c00] dark:text-[#fbbf24] uppercase">
              CONDITIONS AND MEDICINES
            </div>
            <div className="text-[14px] mt-0.5 text-[#1a1d33] dark:text-[#e8eaf6] whitespace-pre-line">
              {patientConditionsAndMeds.length > 0
                ? patientConditionsAndMeds.join('\n')
                : patient.noChronicConditions && patient.noCurrentMedications
                ? 'None reported (screened at triage)'
                : patient.noChronicConditions
                ? 'No chronic conditions reported'
                : 'None recorded'}
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] gap-3.5 items-start">
        {/* Left Column: 4 Numbered Clinical Sections */}
        <div className="flex flex-col gap-3 min-w-0">
          {/* 1. Presenting complaints */}
          <section className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-3.5 py-3">
            <div className="flex items-center gap-2 mb-2.5 flex-wrap">
              <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-[12px] font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <b className="text-[14px] text-[#1a1d33] dark:text-white">Presenting complaints</b>
              <span className="text-[#4a5072] dark:text-[#b4bad6] text-[12px]">
                Add each complaint with how long it has lasted
              </span>
            </div>

            {complaints.map((c, idx) => (
              <div
                key={`${c.sym}-${idx}`}
                className="flex items-center gap-2.5 px-2.5 py-1.5 mb-1.5 border border-[#d9dcee] dark:border-[#2c3262] rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141]"
              >
                <b className="flex-1 text-[#1a1d33] dark:text-[#e8eaf6]">{c.sym}</b>
                <span className="text-[#5b3fd0] dark:text-[#c4b5fd] font-bold tabular-nums">
                  {c.val} {UNIT_ABBR[c.unit]}
                </span>
                <button
                  type="button"
                  onClick={() => setComplaints((prev) => prev.filter((_, j) => j !== idx))}
                  aria-label={`Remove ${c.sym}`}
                  className="min-h-[34px] min-w-[34px] rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-black/5 dark:hover:bg-white/5 text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer font-semibold"
                >
                  ×
                </button>
              </div>
            ))}

            {complaints.length === 0 && (
              <div className="text-[#4a5072] dark:text-[#b4bad6] text-[13px] mb-2">No complaints added yet.</div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-5 min-w-0 relative">
                <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                  SYMPTOM OR COMPLAINT
                </label>
                <input
                  value={cSym}
                  onFocus={() => setShowSymSuggest(true)}
                  onBlur={() => setTimeout(() => setShowSymSuggest(false), 160)}
                  onChange={(e) => {
                    setCSym(e.target.value);
                    setShowSymSuggest(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddComplaint();
                    }
                  }}
                  placeholder="e.g. Headache"
                  className={inputClass}
                />
                {showSymSuggest && filteredSymptoms.length > 0 && (
                  <div className="absolute z-30 left-0 right-0 mt-1 bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] shadow-lg max-h-44 overflow-y-auto divide-y divide-[#d9dcee]/50 dark:divide-[#2c3262]/60">
                    {filteredSymptoms.map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onMouseDown={() => {
                          setCSym(sym);
                          setShowSymSuggest(false);
                        }}
                        className="w-full text-left px-3 py-2 text-[13px] hover:bg-[#ede9fe] dark:hover:bg-[#2a1f5c] text-[#1a1d33] dark:text-[#e8eaf6] font-medium cursor-pointer"
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="sm:col-span-2 min-w-0">
                <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                  DURATION
                </label>
                <input
                  type="number"
                  min={1}
                  value={cVal}
                  onChange={(e) => setCVal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddComplaint();
                    }
                  }}
                  placeholder="3"
                  className={`${inputClass} tabular-nums`}
                />
              </div>

              <div className="sm:col-span-3 min-w-0">
                <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                  UNIT
                </label>
                <div className="flex gap-1 flex-wrap">
                  {(['hours', 'days', 'weeks', 'months'] as DurationUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      aria-pressed={cUnit === u}
                      onClick={() => setCUnit(u)}
                      className={chipClass(cUnit === u)}
                    >
                      {UNIT_ABBR[u]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={handleAddComplaint}
                  className="min-h-[40px] w-full px-4 rounded-[10px] border-0 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-[14px] cursor-pointer transition-colors"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="mt-2.5">
              <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                HISTORY OF PRESENTING COMPLAINT (OPTIONAL)
              </label>
              <textarea
                value={hpc}
                onChange={(e) => setHpc(e.target.value)}
                rows={2}
                placeholder="e.g. Started as a mild dull headache, getting worse, with sensitivity to light"
                className={`${inputClass} py-2 min-h-[56px] resize-y`}
              />
            </div>
          </section>

          {/* 2. Diagnosis */}
          <section className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-3.5 py-3">
            <div className="flex items-center gap-2 mb-2.5 flex-wrap">
              <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-[12px] font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <b className="text-[14px] text-[#1a1d33] dark:text-white">Diagnosis</b>
              <span className="text-[#4a5072] dark:text-[#b4bad6] text-[12px]">
                Provisional until a result or a review confirms it
              </span>
            </div>

            {diagnoses.map((x, idx) => (
              <div
                key={`${x.name}-${idx}`}
                className="flex items-center gap-2 flex-wrap px-2.5 py-1.5 mb-1.5 border border-[#d9dcee] dark:border-[#2c3262] rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141]"
              >
                <b className="flex-1 min-w-[140px] text-[#1a1d33] dark:text-[#e8eaf6]">{x.name}</b>
                <span className="flex gap-1 flex-wrap">
                  {(['Provisional', 'Confirmed', 'Ruled out'] as DiagnosisStatus[]).map((s) => {
                    const active = x.status === s;
                    const activeClasses =
                      s === 'Provisional'
                        ? 'border-[#a15c00] dark:border-[#fbbf24] bg-white dark:bg-[#151a33] text-[#a15c00] dark:text-[#fbbf24]'
                        : s === 'Confirmed'
                        ? 'border-[#1d4ed8] dark:border-[#93c5fd] bg-white dark:bg-[#151a33] text-[#1d4ed8] dark:text-[#93c5fd]'
                        : 'border-[#4a5072] dark:border-[#b4bad6] bg-white dark:bg-[#151a33] text-[#4a5072] dark:text-[#b4bad6]';

                    return (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setDiagnoses((prev) =>
                            prev.map((item, j) => (j === idx ? { ...item, status: s } : item))
                          )
                        }
                        className={`min-h-[34px] px-2.5 rounded-[8px] text-[12px] font-bold cursor-pointer border transition-colors ${
                          active
                            ? activeClasses
                            : 'border-[#b9bfdc] dark:border-[#3a4180] bg-transparent text-[#4a5072] dark:text-[#b4bad6] hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </span>
                <button
                  type="button"
                  onClick={() => setDiagnoses((prev) => prev.filter((_, j) => j !== idx))}
                  aria-label={`Remove ${x.name}`}
                  className="min-h-[34px] min-w-[34px] rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-black/5 dark:hover:bg-white/5 text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer font-semibold"
                >
                  ×
                </button>
              </div>
            ))}

            {diagnoses.length === 0 && (
              <div className="text-[#4a5072] dark:text-[#b4bad6] text-[13px] mb-2">No diagnosis added yet.</div>
            )}

            <div className="flex gap-2 flex-wrap">
              <div className="relative flex-1 min-w-[220px]">
                <input
                  value={dName}
                  onFocus={() => setShowDxSuggest(true)}
                  onBlur={() => setTimeout(() => setShowDxSuggest(false), 160)}
                  onChange={(e) => {
                    setDName(e.target.value);
                    setShowDxSuggest(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddDiagnosis();
                    }
                  }}
                  aria-label="Diagnosis"
                  placeholder="e.g. Acute tonsillitis, suspected UTI"
                  className={inputClass}
                />
                {showDxSuggest && filteredDiagnoses.length > 0 && (
                  <div className="absolute z-30 left-0 right-0 mt-1 bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] shadow-lg max-h-44 overflow-y-auto divide-y divide-[#d9dcee]/50 dark:divide-[#2c3262]/60">
                    {filteredDiagnoses.map((dx) => (
                      <button
                        key={dx}
                        type="button"
                        onMouseDown={() => handleAddDiagnosis(dx)}
                        className="w-full text-left px-3 py-2 text-[13px] hover:bg-[#ede9fe] dark:hover:bg-[#2a1f5c] text-[#1a1d33] dark:text-[#e8eaf6] font-medium cursor-pointer"
                      >
                        {dx}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleAddDiagnosis()}
                className="min-h-[38px] px-3 rounded-[8px] border border-[#5b3fd0] dark:border-[#c4b5fd] bg-transparent hover:bg-[#ede9fe]/60 dark:hover:bg-[#2a1f5c]/60 text-[#5b3fd0] dark:text-[#c4b5fd] font-semibold text-[13px] cursor-pointer transition-colors whitespace-nowrap"
              >
                Add as provisional
              </button>
            </div>

            {provisionalCount > 0 && (
              <>
                <div className="mt-2.5 px-3 py-2 rounded-[8px] border border-[#a15c00] dark:border-[#fbbf24] text-[#a15c00] dark:text-[#fbbf24] text-[13px] font-semibold">
                  {provisionalCount}{' '}
                  {provisionalCount === 1 ? 'diagnosis is provisional.' : 'diagnoses are provisional.'} Mark it
                  Confirmed once a test result or a review supports it. If you leave it, it shows as pending
                  confirmation in the patient history.
                </div>
                <div className="flex gap-1.5 items-center mt-2 flex-wrap">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] text-[12px]">Follow-up to confirm</span>
                  <div className="flex gap-1 flex-wrap">
                    {(
                      [
                        [0, 'None'],
                        [3, '3 days'],
                        [7, '7 days'],
                        [14, '14 days'],
                      ] as const
                    ).map(([daysVal, label]) => (
                      <button
                        key={daysVal}
                        type="button"
                        aria-pressed={followUpDays === daysVal}
                        onClick={() => setFollowUpDays(daysVal)}
                        className={chipClass(followUpDays === daysVal)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="mt-2.5">
              <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                PLAN AND ADVICE
              </label>
              <textarea
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                rows={2}
                placeholder="e.g. Fluids, light duty for 3 days, return if worse"
                className={`${inputClass} py-2 min-h-[56px] resize-y`}
              />
            </div>
          </section>

          {!editingConsultation && (
          <>
          {/* 3. Laboratory investigations */}
          <section className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-3.5 py-3">
            <div className="flex items-center gap-2 mb-2.5 flex-wrap">
              <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-[12px] font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <b className="text-[14px] text-[#1a1d33] dark:text-white">Laboratory investigations</b>
              <div className="ml-auto flex items-center gap-3">
                {patientLabsDesc.length > 0 && (
                  <button
                    type="button"
                    onClick={onOpenLabResultsModal}
                    className="text-[12px] font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] hover:underline cursor-pointer"
                  >
                    View lab results ({completedLabsCount})
                  </button>
                )}
                <span className="text-[#4a5072] dark:text-[#b4bad6] text-[12px] tabular-nums">
                  {orderedLabTests.length} ordered
                </span>
              </div>
            </div>

            <div className="flex gap-1.5 flex-wrap">
              {availableLabs.map((lab) => {
                const isSelected = Boolean(selectedLabNames[lab.name]);
                return (
                  <button
                    key={lab.name}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedLabNames((prev) => ({
                        ...prev,
                        [lab.name]: !prev[lab.name],
                      }))
                    }
                    className={chipClass(isSelected, 'min-h-[38px] px-3 text-[13px]')}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {lab.name}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Prescription */}
          <section className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-3.5 py-3">
            <div className="flex items-center gap-2 mb-2.5 flex-wrap">
              <span className="w-[22px] h-[22px] rounded-[6px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white text-[12px] font-bold flex items-center justify-center shrink-0">
                4
              </span>
              <b className="text-[14px] text-[#1a1d33] dark:text-white">Prescription</b>
              <div className="ml-auto flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowRxAssist(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] bg-[#f8f9fe] dark:bg-[#1b2141] hover:bg-[#ede9fe] dark:hover:bg-[#2a1f5c] text-[#3b1fa8] dark:text-[#c4b5fd] font-bold text-[12px] cursor-pointer transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Prescription Assist
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsManualDrug((prev) => !prev);
                    setRxDrugId('');
                    setRxManualName('');
                    setRxStrength('');
                    setRxReason('');
                    setShowInlineDrugInfo(false);
                  }}
                  className="bg-transparent border-0 text-[#5b3fd0] dark:text-[#c4b5fd] font-bold text-[13px] cursor-pointer min-h-[32px] hover:underline"
                >
                  {isManualDrug ? 'Pick from dispensary stock' : '+ Type medication manually'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              {!isManualDrug ? (
                <div className="sm:col-span-6 min-w-0">
                  <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                    DRUG FROM DISPENSARY STOCK
                  </label>
                  <select
                    value={rxDrugId}
                    onChange={(e) => handleSelectStockDrug(e.target.value)}
                    className={`${inputClass} cursor-pointer`}
                  >
                    <option value="">Choose a drug</option>
                    {prescribableStock.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ·{' '}
                        {item.dispensaryStock > 0
                          ? `${item.dispensaryStock} in stock`
                          : 'out of stock'}
                        {patientInsuranceProvider && (
                          item.insuranceCoverage?.[patientInsuranceProvider.id] === 'excluded'
                            ? ' · NOT COVERED'
                            : item.insuranceCoverage?.[patientInsuranceProvider.id] === 'covered'
                              ? ' · covered by insurer'
                              : ' · insurer default'
                        )}
                      </option>
                    ))}
                  </select>
                  {patientInsuranceProvider && selectedStockDrug?.insuranceCoverage?.[patientInsuranceProvider.id] === 'excluded' && (
                    <p className="mt-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300" role="status">
                      {patientInsuranceProvider.name} excludes this medicine; the patient will be billed for the full cost.
                    </p>
                  )}
                </div>
              ) : (
                <div className="sm:col-span-6 min-w-0">
                  <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                    MEDICATION NAME
                  </label>
                  <input
                    value={rxManualName}
                    onChange={(e) => setRxManualName(e.target.value)}
                    placeholder="e.g. Ibuprofen 400mg tabs"
                    className={inputClass}
                  />
                </div>
              )}

              <div className="sm:col-span-3 min-w-0">
                <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                  DOSAGE / STRENGTH
                </label>
                <input
                  value={rxStrength}
                  onChange={(e) => setRxStrength(e.target.value)}
                  placeholder="500mg"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-3 min-w-0">
                <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                  UNITS PER DOSE
                </label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={rxUnits}
                  onChange={(e) => {
                    setRxUnits(e.target.value);
                    setRxQtyManual(undefined);
                  }}
                  className={`${inputClass} tabular-nums`}
                />
              </div>

              <div className="sm:col-span-6 min-w-0">
                <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                  FREQUENCY
                </label>
                <div className="flex gap-1 flex-wrap">
                  {(['OD', 'BD', 'TDS', 'QDS', 'PRN'] as RxFreq[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      aria-pressed={rxFreq === f}
                      onClick={() => {
                        setRxFreq(f);
                        setRxQtyManual(undefined);
                      }}
                      className={chipClass(rxFreq === f)}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-6 min-w-0">
                <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                  DURATION
                </label>
                <div className="flex gap-1 flex-wrap">
                  {[3, 5, 7, 14, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={rxDays === d}
                      onClick={() => {
                        setRxDays(d);
                        setRxQtyManual(undefined);
                      }}
                      className={chipClass(rxDays === d)}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-3 min-w-0">
                <label className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase">
                  QUANTITY (TOTAL UNITS)
                </label>
                <input
                  type="number"
                  min={1}
                  value={rxQtyDisplay}
                  onChange={(e) => setRxQtyManual(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </div>

              <div className="sm:col-span-5 text-[#5b3fd0] dark:text-[#c4b5fd] text-[13px] font-semibold pb-2 tabular-nums">
                {perDay > 0
                  ? `Auto: ${unitsNum} ${unitsNum === 1 ? 'unit' : 'units'} × ${perDay}/day × ${rxDays} days = ${autoQty} total`
                  : 'As needed: enter the quantity yourself'}
              </div>

              <div className="sm:col-span-4">
                <button
                  type="button"
                  onClick={handleAddRx}
                  className="min-h-[40px] w-full px-4 rounded-[10px] border-0 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-bold text-[14px] cursor-pointer transition-colors"
                >
                  {allergyConflictInfo ? 'Prescribe anyway' : 'Add to Rx'}
                </button>
              </div>
            </div>

            {allergyConflictInfo && (
              <div className="mt-2.5 space-y-2">
                <div
                  role="alert"
                  className="px-3 py-2 rounded-[8px] border border-[#be123c] dark:border-[#fb7185] text-[#be123c] dark:text-[#fb7185] text-[13px] font-semibold"
                >
                  Allergy alert: this patient is allergic to {allergyConflictInfo.allergyLabel}.{' '}
                  {allergyConflictInfo.detail}
                </div>
                <input
                  value={rxReason}
                  onChange={(e) => setRxReason(e.target.value)}
                  aria-label="Reason for overriding the allergy alert"
                  placeholder="Reason for prescribing anyway (required)"
                  className={inputClass}
                />
              </div>
            )}

            {stockNote && (
              <div className="mt-2 text-[#a15c00] dark:text-[#fbbf24] text-[13px] font-semibold">
                {stockNote}
              </div>
            )}

            {!isManualDrug &&
              selectedStockDrug &&
              (selectedStockDrug.indication ||
                selectedStockDrug.dosageGuide ||
                selectedStockDrug.composition ||
                selectedStockDrug.interactions) && (
                <div className="mt-2.5 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f8f9fe] dark:bg-[#11152b] px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-bold text-[#3b1fa8] dark:text-[#c4b5fd] flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      Clinical Reference: {selectedStockDrug.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowInlineDrugInfo((prev) => !prev)}
                      className="text-[12px] font-semibold text-[#5b3fd0] dark:text-[#c4b5fd] bg-transparent border-0 cursor-pointer hover:underline"
                    >
                      {showInlineDrugInfo ? 'Hide details' : 'View details'}
                    </button>
                  </div>
                  {showInlineDrugInfo && (
                    <div className="mt-2 pt-2 border-t border-[#d9dcee] dark:border-[#2c3262] grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12px]">
                      {selectedStockDrug.indication && (
                        <div>
                          <span className="font-bold text-[#4a5072] dark:text-[#b4bad6] block text-[10px] uppercase">
                            Indication
                          </span>
                          <span className="text-[#1a1d33] dark:text-[#e8eaf6]">
                            {selectedStockDrug.indication}
                          </span>
                        </div>
                      )}
                      {selectedStockDrug.dosageGuide && (
                        <div>
                          <span className="font-bold text-[#4a5072] dark:text-[#b4bad6] block text-[10px] uppercase">
                            Standard Dosage
                          </span>
                          <span className="text-[#1a1d33] dark:text-[#e8eaf6]">
                            {selectedStockDrug.dosageGuide}
                          </span>
                        </div>
                      )}
                      {selectedStockDrug.composition && (
                        <div>
                          <span className="font-bold text-[#4a5072] dark:text-[#b4bad6] block text-[10px] uppercase">
                            Composition
                          </span>
                          <span className="text-[#1a1d33] dark:text-[#e8eaf6]">
                            {selectedStockDrug.composition}
                          </span>
                        </div>
                      )}
                      {selectedStockDrug.interactions && (
                        <div>
                          <span className="font-bold text-amber-800 dark:text-amber-300 block text-[10px] uppercase">
                            Possible Interactions
                          </span>
                          <span className="text-[#1a1d33] dark:text-[#e8eaf6]">
                            {selectedStockDrug.interactions}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

            <div className="mt-3">
              {rxList.map((r, idx) => {
                const stockItem = prescribableStock.find(item => item.id === r.drugId);
                const coverage = patientInsuranceProvider
                  ? stockItem?.insuranceCoverage?.[patientInsuranceProvider.id]
                  : undefined;
                return (
                <div
                  key={`${r.drugId}-${idx}`}
                  className="flex items-center gap-2.5 px-2.5 py-2 mb-1.5 border border-[#d9dcee] dark:border-[#2c3262] rounded-[8px] bg-[#f0f2fa] dark:bg-[#1b2141]"
                >
                  <span className="flex-1 min-w-0">
                    <b className="text-[#1a1d33] dark:text-[#e8eaf6] block truncate">{r.drugName}</b>
                    <span className="block text-[#4a5072] dark:text-[#b4bad6] text-[12px]">
                      {r.dosage ? `${r.dosage} · ` : ''}
                      {r.frequency} for {r.duration}
                    </span>
                    {patientInsuranceProvider && (
                      <span className={`mt-0.5 inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        coverage === 'excluded'
                          ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                          : coverage === 'covered'
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                      }`}>
                        {coverage === 'excluded'
                          ? 'Not covered · patient pays'
                          : coverage === 'covered'
                            ? 'Covered by insurer'
                            : 'Provider default · not configured'}
                      </span>
                    )}
                    {r.instructions?.startsWith('Allergy override:') && (
                      <span className="block text-[#be123c] dark:text-[#fb7185] text-[12px] font-bold">
                        {r.instructions}
                      </span>
                    )}
                  </span>
                  <b className="tabular-nums shrink-0">qty {r.qtyPrescribed}</b>
                  <button
                    type="button"
                    onClick={() => setRxList((prev) => prev.filter((_, j) => j !== idx))}
                    aria-label={`Remove ${r.drugName}`}
                    className="min-h-[34px] min-w-[34px] rounded-[8px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-black/5 dark:hover:bg-white/5 text-[#1a1d33] dark:text-[#e8eaf6] cursor-pointer font-semibold shrink-0"
                  >
                    ×
                  </button>
                </div>
                );
              })}

              {rxList.length === 0 && (
                <div className="text-[#4a5072] dark:text-[#b4bad6] text-[13px] border border-dashed border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] p-2.5">
                  No medications prescribed yet.
                </div>
              )}
            </div>
          </section>
          </>
          )}
        </div>

        {/* Right Column: Triage Vitals + Trend SVG, Clinical Tools, Consultation Summary */}
        <div className="flex flex-col gap-3 min-w-0">
          {/* Card A: Triage Vitals + Clinical Trend Analysis */}
          <section className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-3.5 py-3">
            <div className="flex justify-between items-baseline gap-2">
              <b className="text-[13px] tracking-[0.04em] text-[#1a1d33] dark:text-white uppercase">
                TRIAGE VITALS (RECORDED TODAY)
              </b>
              <span className="text-[#4a5072] dark:text-[#b4bad6] text-[11px] tabular-nums shrink-0">
                {latestVitals
                  ? `${formatClock(latestVitals.recordedAt)} · ${latestVitals.recordedBy || 'Triage nurse'}`
                  : 'No triage vitals'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-2.5">
              {vitalCards.map((t) => (
                <div
                  key={t.label}
                  className={`${
                    t.span2 ? 'col-span-2' : 'col-span-1'
                  } bg-[#f0f2fa] dark:bg-[#1b2141] border border-[#d9dcee] dark:border-[#2c3262] rounded-[10px] px-2.5 py-2`}
                >
                  <div className="text-[11px] font-bold text-[#4a5072] dark:text-[#b4bad6] uppercase">
                    {t.label}
                  </div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <b
                      className={`text-[20px] tabular-nums ${
                        t.bad
                          ? 'text-[#be123c] dark:text-[#fb7185]'
                          : 'text-[#1a1d33] dark:text-[#e8eaf6]'
                      }`}
                    >
                      {t.val}
                    </b>
                    <span className="text-[#4a5072] dark:text-[#b4bad6] text-[12px]">{t.unit}</span>
                  </div>
                  <div
                    className={`text-[11px] font-bold min-h-[14px] ${
                      t.bad
                        ? 'text-[#be123c] dark:text-[#fb7185]'
                        : 'text-[#4a5072] dark:text-[#b4bad6]'
                    }`}
                  >
                    {t.flag}
                  </div>
                </div>
              ))}
            </div>

            {/* Clinical Trend Analysis SVG Chart */}
            <div className="mt-3.5 pt-3 border-t border-[#d9dcee] dark:border-[#2c3262]">
              <div className="flex items-center gap-1.5 flex-wrap mb-2">
                <b className="text-[12px] tracking-[0.04em] mr-auto text-[#1a1d33] dark:text-white uppercase">
                  CLINICAL TREND ANALYSIS
                </b>
                <button
                  type="button"
                  aria-pressed={trendMode === 'bp'}
                  onClick={() => setTrendMode('bp')}
                  className={chipClass(trendMode === 'bp')}
                >
                  BP
                </button>
                <button
                  type="button"
                  aria-pressed={trendMode === 'weight'}
                  onClick={() => setTrendMode('weight')}
                  className={chipClass(trendMode === 'weight')}
                >
                  Weight
                </button>
              </div>

              {chartData ? (
                <>
                  <svg
                    viewBox="0 0 300 150"
                    width="100%"
                    role="img"
                    aria-label="Clinical trend chart"
                    className="block bg-[#f0f2fa] dark:bg-[#1b2141] rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262]"
                  >
                    <line
                      x1="40"
                      y1="15"
                      x2="290"
                      y2="15"
                      className="stroke-[#d9dcee] dark:stroke-[#2c3262]"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1="40"
                      y1="65"
                      x2="290"
                      y2="65"
                      className="stroke-[#d9dcee] dark:stroke-[#2c3262]"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1="40"
                      y1="115"
                      x2="290"
                      y2="115"
                      className="stroke-[#d9dcee] dark:stroke-[#2c3262]"
                      strokeDasharray="3 3"
                    />
                    <text x="34" y="19" textAnchor="end" fontSize="9" className="fill-[#4a5072] dark:fill-[#b4bad6]">
                      {chartData.y0}
                    </text>
                    <text x="34" y="69" textAnchor="end" fontSize="9" className="fill-[#4a5072] dark:fill-[#b4bad6]">
                      {chartData.y1}
                    </text>
                    <text x="34" y="119" textAnchor="end" fontSize="9" className="fill-[#4a5072] dark:fill-[#b4bad6]">
                      {chartData.y2}
                    </text>

                    {chartData.xPositions.map((xp, idx) => (
                      <text
                        key={`${chartData.xLabels[idx]}-${idx}`}
                        x={xp}
                        y="135"
                        textAnchor="middle"
                        fontSize="9"
                        className="fill-[#4a5072] dark:fill-[#b4bad6]"
                      >
                        {chartData.xLabels[idx]}
                      </text>
                    ))}

                    {chartData.seriesB && chartData.seriesB.length > 1 && (
                      <polyline
                        points={chartData.seriesB.map((pt) => `${pt.x},${pt.y.toFixed(1)}`).join(' ')}
                        fill="none"
                        stroke={chartData.colorB}
                        strokeWidth="2"
                      />
                    )}
                    {chartData.seriesA.length > 1 && (
                      <polyline
                        points={chartData.seriesA.map((pt) => `${pt.x},${pt.y.toFixed(1)}`).join(' ')}
                        fill="none"
                        stroke={chartData.colorA}
                        strokeWidth="2"
                      />
                    )}

                    {chartData.seriesB &&
                      chartData.seriesB.map((pt, idx) => (
                        <circle
                          key={`b-${idx}`}
                          cx={pt.x}
                          cy={pt.y}
                          r="4"
                          className="fill-white dark:fill-[#151a33]"
                          stroke={chartData.colorB}
                          strokeWidth="2"
                        >
                          <title>{`${chartData.xLabels[idx]}: ${pt.val}`}</title>
                        </circle>
                      ))}

                    {chartData.seriesA.map((pt, idx) => (
                      <circle
                        key={`a-${idx}`}
                        cx={pt.x}
                        cy={pt.y}
                        r="4"
                        className="fill-white dark:fill-[#151a33]"
                        stroke={chartData.colorA}
                        strokeWidth="2"
                      >
                        <title>{`${chartData.xLabels[idx]}: ${pt.val}`}</title>
                      </circle>
                    ))}
                  </svg>

                  <div className="flex gap-3.5 mt-1.5 text-[12px] flex-wrap font-bold">
                    <span style={{ color: chartData.colorA }}>● {chartData.labelA}</span>
                    {chartData.labelB && <span style={{ color: chartData.colorB }}>● {chartData.labelB}</span>}
                  </div>
                </>
              ) : (
                <div className="h-[110px] rounded-[10px] bg-[#f0f2fa] dark:bg-[#1b2141] border border-dashed border-[#b9bfdc] dark:border-[#3a4180] flex items-center justify-center text-[12px] text-[#4a5072] dark:text-[#b4bad6] text-center px-3">
                  Record vitals at triage to view BP and weight trends.
                </div>
              )}
            </div>
          </section>

          {/* Card B: Clinical Tools */}
          <section className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-3.5 py-3">
            <b className="text-[13px] tracking-[0.04em] text-[#1a1d33] dark:text-white uppercase block">
              CLINICAL TOOLS
            </b>
            <button
              type="button"
              onClick={onOpenPatientHistory}
              className="w-full flex justify-between items-center gap-2 mt-2.5 px-3 py-2.5 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] bg-[#f0f2fa] dark:bg-[#1b2141] hover:border-[#7c5cf0] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold cursor-pointer transition-colors text-left"
            >
              <span>View patient history</span>
              <span className="text-[#5b3fd0] dark:text-[#c4b5fd] text-[12px] font-bold tabular-nums shrink-0">
                {totalHistoryEpisodes} {totalHistoryEpisodes === 1 ? 'visit' : 'visits'}
              </span>
            </button>
            <div className="text-[#4a5072] dark:text-[#b4bad6] text-[12px] mt-2">
              {lastConsult
                ? `Last visit ${toIsoDate(lastConsult.consultedAt)} · ${lastConsult.diagnosis || 'Evaluation'} (${
                    lastConsult.diagnosisStatus || 'Confirmed'
                  })`
                : 'No prior visits recorded for this patient.'}
            </div>
          </section>

          {/* Card C: Consultation Summary */}
          <section className="border border-[#d9dcee] dark:border-[#2c3262] rounded-[12px] bg-white dark:bg-[#151a33] px-3.5 py-3">
            <b className="text-[13px] tracking-[0.04em] text-[#1a1d33] dark:text-white uppercase block mb-1">
              CONSULTATION SUMMARY
            </b>

            {summaryRows.map((row) => (
              <div
                key={row.label}
                className="flex justify-between gap-2 py-1.5 border-b border-[#d9dcee] dark:border-[#2c3262] text-[13px]"
              >
                <span className="text-[#1a1d33] dark:text-[#e8eaf6]">{row.label}</span>
                <b className={`tabular-nums ${row.color}`}>{row.val}</b>
              </div>
            ))}

            <div className="mt-2.5">
              <button
                type="button"
                aria-pressed={sickEnabled}
                onClick={() => setSickEnabled((prev) => !prev)}
                className="flex items-center gap-2 min-h-[40px] border-0 bg-transparent text-[#1a1d33] dark:text-[#e8eaf6] text-[13px] font-semibold cursor-pointer p-0"
              >
                <span
                  className={`w-5 h-5 rounded-[5px] border-2 flex items-center justify-center text-[12px] font-bold transition-colors ${
                    sickEnabled
                      ? 'border-[#5b3fd0] dark:border-[#c4b5fd] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white'
                      : 'border-[#b9bfdc] dark:border-[#3a4180] bg-transparent'
                  }`}
                >
                  {sickEnabled ? '✓' : ''}
                </span>
                Issue a sick-off note
              </button>

              {sickEnabled && (
                <div className="flex gap-1.5 items-center flex-wrap mt-1">
                  <span className="text-[#4a5072] dark:text-[#b4bad6] text-[12px]">Days off</span>
                  <div className="flex gap-1 flex-wrap">
                    {[1, 2, 3, 5, 7].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={sickDays === n}
                        onClick={() => setSickDays(n)}
                        className={chipClass(sickDays === n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {editingConsultation && (
              <div className="mt-3">
                <label
                  htmlFor="consultation-amendment-reason"
                  className="block text-[#4a5072] dark:text-[#b4bad6] text-[11px] font-bold tracking-[0.04em] mb-[3px] uppercase"
                >
                  Reason for amendment *
                </label>
                <textarea
                  id="consultation-amendment-reason"
                  required
                  value={amendmentReason}
                  onChange={(event) => setAmendmentReason(event.target.value)}
                  rows={2}
                  placeholder="Explain why this completed consultation is being amended."
                  className={`${inputClass} py-2 min-h-[56px] resize-y`}
                />
              </div>
            )}

            {signedNotice ? (
              <div className="mt-3 space-y-2">
                <div
                  role="status"
                  className="px-3 py-2.5 rounded-[10px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#3b1fa8] dark:text-white font-semibold text-[13px]"
                >
                  {signedNotice}
                </div>
                <div className="flex gap-2">
                  {(rxList.length > 0 || sickEnabled) && (
                    <button
                      type="button"
                      onClick={handlePrintClick}
                      className="min-h-[40px] flex-1 px-3 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[13px] cursor-pointer transition-colors"
                    >
                      Print Rx / sick-off
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onBackToQueue}
                    className="min-h-[40px] flex-1 px-3.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] cursor-pointer transition-colors"
                  >
                    Back to patient queue
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-2 mt-3">
                {editingConsultation && (
                  <button
                    type="button"
                    onClick={onCancelAmendment}
                    className="min-h-[40px] px-3.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] cursor-pointer transition-colors"
                  >
                    Cancel amendment
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSignAndFinalize}
                  className="min-h-[44px] px-4 rounded-[10px] border-0 bg-[#2563ff] hover:bg-[#1d4ed8] text-white font-bold text-[14px] cursor-pointer transition-colors"
                >
                  {editingConsultation
                    ? 'Save amendment'
                    : orderedLabTests.length > 0
                    ? 'Send to lab & save draft'
                    : 'Sign & finalize consult'}
                </button>
                <div className="flex gap-2">
                  {!editingConsultation && <button
                    type="button"
                    onClick={handlePrintClick}
                    className="min-h-[40px] flex-1 px-3.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    Print Rx / sick-off
                  </button>}
                  {!editingConsultation && <button
                    type="button"
                    onClick={handleSaveDraftClick}
                    className="min-h-[40px] flex-1 px-3.5 rounded-[10px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-[14px] inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    Save draft
                  </button>}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      <PrescriptionAssistModal
        isOpen={showRxAssist}
        onClose={() => setShowRxAssist(false)}
        inventory={prescribableStock}
        initialDrugId={!isManualDrug ? rxDrugId : undefined}
        patientCurrentMeds={patientMedicationNames}
        checkAllergyConflict={(item) => checkDrugAllergyConflict(item.name, item.genericName)}
        onSelectDrug={(item) => {
          setIsManualDrug(false);
          handleSelectStockDrug(item.id);
          setShowInlineDrugInfo(true);
        }}
      />
    </div>
  );
}
