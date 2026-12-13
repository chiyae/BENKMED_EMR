import {
  Patient,
  Vitals,
  Consultation,
  LabTest,
  Prescription,
  InventoryItem,
  Invoice,
  FinancialTransaction,
  InventoryTransfer,
  Vendor,
  VendorPriceQuote,
  LocalPurchaseOrder,
  StaffMember,
  RecurringExpense,
  InsuranceProvider,
  ArtClient,
  ArtVisit,
  FamilyPlanningClient,
  FamilyPlanningVisit
} from '../types';

// Live production empty base sets for fresh PostgreSQL deployment
export const INITIAL_INSURANCE_PROVIDERS: InsuranceProvider[] = [];
export const INITIAL_PATIENTS: Patient[] = [];
export const INITIAL_VITALS: Vitals[] = [];
export const INITIAL_CONSULTATIONS: Consultation[] = [];
export const INITIAL_LAB_TESTS: LabTest[] = [];
export const INITIAL_PRESCRIPTIONS: Prescription[] = [];
export const INITIAL_INVENTORY: InventoryItem[] = [];
export const INITIAL_TRANSFERS: InventoryTransfer[] = [];
export const INITIAL_INVOICES: Invoice[] = [];
export const INITIAL_TRANSACTIONS: FinancialTransaction[] = [];
export const INITIAL_VENDORS: Vendor[] = [];
export const INITIAL_VENDOR_QUOTES: VendorPriceQuote[] = [];
export const INITIAL_LPOS: LocalPurchaseOrder[] = [];
export const INITIAL_STAFF: StaffMember[] = [];
export const INITIAL_RECURRING_EXPENSES: RecurringExpense[] = [];
export const INITIAL_ART_CLIENTS: ArtClient[] = [];
export const INITIAL_ART_VISITS: ArtVisit[] = [];
export const INITIAL_FP_CLIENTS: FamilyPlanningClient[] = [];
export const INITIAL_FP_VISITS: FamilyPlanningVisit[] = [];

// Standard clinical taxonomy dictionaries
export const DEFAULT_SYMPTOMS: string[] = [
  "High grade fever",
  "Body aches and chills",
  "Severe headache",
  "Painful urination",
  "Lower abdominal discomfort",
  "Dry cough",
  "Productive cough",
  "General body weakness",
  "Sore throat",
  "Nausea and vomiting",
  "Diarrhea",
  "Chest tightness",
  "Blurred vision",
  "Dizziness",
  "Shortness of breath",
  "Nasal congestion",
  "Joint pain",
  "Loss of appetite"
];

export const DEFAULT_DIAGNOSES: string[] = [
  "Essential Hypertension",
  "Mild Physical Stress",
  "Malaria",
  "Urinary Tract Infection (UTI)",
  "Acute Tonsillitis",
  "Upper Respiratory Tract Infection (URTI)",
  "Gastroenteritis",
  "Amoebiasis",
  "Typhoid Fever",
  "Diabetes Mellitus Type II",
  "Lobar Pneumonia",
  "Bronchitis",
  "Tension Headache",
  "Allergic Rhinitis",
  "Peptic Ulcer Disease (PUD)",
  "Acute Appendicitis",
  "General Fatigue"
];
