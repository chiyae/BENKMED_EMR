export type UserRole = 'nurse' | 'doctor' | 'lab_tech' | 'pharmacist' | 'billing' | 'stock_manager' | 'admin';

export interface StaffUser {
  id: string;
  name: string;
  username?: string;
  password?: string;
  passwordHash?: string;
  email: string;
  phone: string;
  role: UserRole;
  department?: string;
  status: 'active' | 'inactive';
  joinedDate: string;
  mustChangePassword?: boolean;
  allowedModules?: UserRole[];
}

export type InsuranceProviderType = 'private_insurance' | 'microfinance_scheme' | 'corporate' | 'community' | 'cash';

export interface InsuranceProvider {
  id: string;
  name: string;
  code: string;
  type: InsuranceProviderType;
  defaultMarkupPercent: number; // e.g. 15 for +15%, -5 for -5% discount, 0 for cash
  copayPercent: number; // e.g. 10 for 10% patient copay, 0 for 100% insurer cover, 100 for 100% cash
  claimSubmissionEmail?: string;
  claimSubmissionPhone?: string;
  portalUrl?: string;
  status: 'active' | 'inactive';
  notes?: string;
  customTariffs?: Record<string, number>; // Maps item code/ID or category to specific fixed tariff price
}

export type InsuranceVerificationStatus = 'active' | 'inactive' | 'unverified';

export interface InsuranceVerification {
  status: InsuranceVerificationStatus;
  checkedAt: string;
  checkedBy: string;
  policyNumber?: string;
  validThrough?: string;
  remainingCoverAmount?: number;
  reference?: string;
}

export type PaymentMethodCategory = 'cash' | 'mobile_money' | 'card' | 'bank_transfer' | 'insurance_copay' | 'cheque' | 'other';

export interface PaymentMethodConfig {
  id: string;
  name: string; // e.g. 'Cash', 'Airtel Money', 'TNM Mpamba', 'Visa / Debit Card', 'Bank Transfer'
  code: string; // e.g. 'CASH', 'AIRTEL', 'MPAMBA', 'CARD', 'BANK', 'COPAY'
  category: PaymentMethodCategory;
  accountNumberOrPhone?: string; // Merchant Till, Paybill, Mobile number, or Bank Account #
  bankName?: string; // e.g. 'National Bank', 'Standard Bank', 'FDH Bank'
  requiresReference?: boolean; // Whether cashier is prompted to enter Tx Ref / Receipt slip number
  instructions?: string; // Notes/instructions displayed at counter
  status: 'active' | 'inactive'; // Accepted by clinic or not
  enabled?: boolean;
  isDefault?: boolean;
  isSystemDefault?: boolean;
}

export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: 'PM-CASH',
    name: 'Cash',
    code: 'CASH',
    category: 'cash',
    status: 'active',
    isDefault: true,
    isSystemDefault: true,
    instructions: 'Physical cash received directly at the counter. Change calculated on screen.'
  },
  {
    id: 'PM-AIRTEL',
    name: 'Airtel Money',
    code: 'AIRTEL',
    category: 'mobile_money',
    accountNumberOrPhone: 'Merchant Code: 991204',
    requiresReference: true,
    status: 'active',
    isDefault: false,
    isSystemDefault: true,
    instructions: 'Patient transfers to Airtel Money Merchant Code. Record transaction code.'
  },
  {
    id: 'PM-MPAMBA',
    name: 'TNM Mpamba',
    code: 'MPAMBA',
    category: 'mobile_money',
    accountNumberOrPhone: 'Biller Code: 40221',
    requiresReference: true,
    status: 'active',
    isDefault: false,
    isSystemDefault: true,
    instructions: 'Patient sends payment to TNM Mpamba till. Record reference code.'
  },
  {
    id: 'PM-CARD',
    name: 'Debit / Credit Card (POS)',
    code: 'CARD',
    category: 'card',
    accountNumberOrPhone: 'POS Terminal 01',
    requiresReference: true,
    status: 'active',
    isDefault: false,
    isSystemDefault: true,
    instructions: 'Swipe / Tap card on terminal. Enter receipt slip auth number.'
  },
  {
    id: 'PM-BANK',
    name: 'Electronic Bank Transfer',
    code: 'BANK',
    category: 'bank_transfer',
    bankName: 'National Bank / Standard Bank',
    accountNumberOrPhone: 'ACC: 1002345890',
    requiresReference: true,
    status: 'active',
    isDefault: false,
    isSystemDefault: true,
    instructions: 'Direct bank deposit or EFT transfer. Record transaction reference.'
  },
  {
    id: 'PM-INS-COPAY',
    name: 'Insurance / Scheme Copay',
    code: 'COPAY',
    category: 'insurance_copay',
    status: 'active',
    isDefault: false,
    isSystemDefault: true,
    instructions: 'Patient portion / copay on approved insurance claims.'
  },
  {
    id: 'PM-CHEQUE',
    name: 'Corporate Cheque',
    code: 'CHEQUE',
    category: 'cheque',
    requiresReference: true,
    status: 'inactive',
    isDefault: false,
    isSystemDefault: true,
    instructions: 'Institutional / company cheque. Enter Cheque Number and issuing bank.'
  }
];

export interface ClinicalServiceItem {
  id: string;
  code?: string;
  name: string;
  category: 'consultation' | 'procedure' | 'lab' | 'service';
  basePrice: number;
  description?: string;
  customTariffs?: Record<string, number>; // providerId -> customRate
}

export interface LabTestParameterTemplate {
  name: string;
  range: string;
  unit: string;
}

export interface LabCatalogItem {
  name: string;
  price: number;
  category?: string;
  parameters?: LabTestParameterTemplate[];
  customTariffs?: Record<string, number>;
}

export interface ClinicSettings {
  isConfigured?: boolean;
  clinicName: string;
  currency: string;
  patientIdPrefix: string;
  logoUrl?: string; // Base64 data URL or external URL
  logoPlaceholderType?: 'heart' | 'cross' | 'caduceus' | 'shield' | 'hospital';
  clinicAddress?: string;
  clinicPhone?: string;
  clinicEmail?: string;
  clinicTagline?: string;
  insuranceProviders?: InsuranceProvider[];
  paymentMethods?: PaymentMethodConfig[];
  defaultConsultationFee?: number;
  defaultRegistrationFee?: number;
  defaultArtAccessFee?: number;
  opdBillingMode?: 'consolidated' | 'station_by_station';
  customConsultationServices?: ClinicalServiceItem[];
  customProcedures?: ClinicalServiceItem[];
  customLabTests?: LabCatalogItem[];
  symptomsList?: string[];
  diagnosesList?: string[];
  lastBackupAt?: string;
}

export type DestinationQueue = 'consultation' | 'labs' | 'art' | 'family_planning' | 'pharmacy';
export type VisitType = 'New visit' | 'Follow-up' | 'Review' | 'Refill only';
export type VisitPriority = 'routine' | 'urgent';
export type PaymentScheme = 'cash' | 'insurance' | 'sacco';

export interface Patient {
  id: string;
  name: string;
  firstName?: string;
  surname?: string;
  age: number;
  ageValue?: number;
  ageUnit?: 'years' | 'months';
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  alternativePhone?: string;
  address: string;
  areaVillage?: string;
  traditionalAuthority?: string;
  nearestLandmark?: string;
  registeredAt: string;
  status:
    | 'waiting_triage'
    | 'waiting_consult'
    | 'waiting_lab'
    | 'waiting_art'
    | 'waiting_fp'
    | 'waiting_pharmacy'
    | 'waiting_billing'
    | 'discharged'
    | 'registered';
  dob?: string; // Date of Birth (YYYY-MM-DD)
  nationalId?: string; // National Identity Card / NRC Number
  nextOfKinName?: string;
  nextOfKinRelationship?: string;
  nextOfKinPhone?: string;
  nokSamePhoneAsPatient?: boolean;
  noNokAvailable?: boolean;
  destinationQueue?: DestinationQueue;
  visitType?: VisitType;
  priority?: VisitPriority;
  queueNumber?: string;
  paymentScheme?: PaymentScheme;
  insuranceProviderId?: string; // e.g. 'INS-001' or 'cash'
  insuranceProviderName?: string;
  insurancePolicyNumber?: string;
  insuranceSchemeTier?: string; // e.g. 'VIP / Comprehensive', 'Standard', 'Microfinance Member'
  insuranceMemberName?: string;
  consentDataRecording?: boolean;
  consentSmsReminders?: boolean;
  allergies?: string[];
  allergyRecords?: AllergyRecord[];
  noKnownAllergies?: boolean;
  chronicConditions?: string[];
  noChronicConditions?: boolean;
  currentMedications?: CurrentMedicationItem[];
  noCurrentMedications?: boolean;
  screeningCompletedAt?: string;
  screeningRecordedBy?: string;
  triageDraft?: TriageDraft;
}

export type AllergySeverity = 'Mild' | 'Moderate' | 'Severe';

export interface AllergyRecord {
  allergen: string;
  severity: AllergySeverity;
  recordedAt?: string;
}

export interface CurrentMedicationItem {
  medicine: string;
  dose?: string;
  frequency?: string;
}

export interface TriageDraft {
  patientId: string;
  bpSystolic?: string;
  bpDiastolic?: string;
  temp?: string;
  heartRate?: string;
  spo2?: string;
  respiratoryRate?: string;
  weight?: string;
  noKnownAllergies: boolean;
  allergyRecords: AllergyRecord[];
  noChronicConditions: boolean;
  chronicConditions: string[];
  noCurrentMedications: boolean;
  currentMedications: CurrentMedicationItem[];
  savedAt: string;
}

export interface Encounter {
  id: string;
  patientId: string;
  type: string;
  destinationQueue?: DestinationQueue;
  visitType?: VisitType;
  priority?: VisitPriority;
  queueNumber?: string;
  status: 'active' | 'checked_in' | 'in_progress' | 'completed' | 'discharged';
  checkInTime: string;
  checkOutTime?: string;
  insuranceVerification?: InsuranceVerification;
  billingMode?: 'consolidated' | 'station_by_station';
}

export interface Vitals {
  id: string;
  patientId: string;
  recordedAt: string;
  bpSystolic: number; // mmHg
  bpDiastolic: number; // mmHg
  heartRate: number; // bpm
  temp: number; // °C
  respiratoryRate: number; // breaths/min
  weight: number; // kg
  spo2: number; // %
  recordedBy: string;
  allergyRecords?: AllergyRecord[];
  chronicConditions?: string[];
  currentMedications?: CurrentMedicationItem[];
}

export interface LabTest {
  id: string;
  patientId: string;
  encounterId?: string;
  testName: string;
  status: 'ordered' | 'completed';
  orderedAt: string;
  completedAt?: string;
  parameters: { name: string; value: string; range: string; unit: string }[];
  resultNotes?: string;
  orderedBy: string;
  conductedBy?: string;
  price: number;
}

export interface PrescriptionItem {
  drugId: string;
  drugName: string;
  dosage: string;
  frequency: string;
  duration: string;
  qtyPrescribed: number;
  qtyDispensed: number;
  instructions?: string;
  substitutedFrom?: string;
  requiresClinicianSignOff?: boolean;
  substitutedAt?: string;
  substitutedBy?: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  patientName?: string;
  department?: 'opd' | 'art' | 'fp' | 'otc';
  sourceEncounterId?: string;
  regimenCode?: string;
  fpMethod?: string;
  medications: PrescriptionItem[];
  prescribedAt: string;
  status: 'pending' | 'dispensed';
  prescribedBy: string;
  dispensedAt?: string;
  dispensedBy?: string;
  labelsPrintedAt?: string;
  price: number;
  instructions?: string;
}

export interface Consultation {
  id: string;
  patientId: string;
  encounterId?: string;
  vitalsId?: string;
  symptoms: string;
  historyOfPresentingComplaint?: string;
  diagnosis: string;
  notes: string;
  consultedAt: string;
  consultedBy: string;
  labTestIds?: string[];
  prescriptionId?: string;
  price: number;
  diagnosisStatus?: 'Provisional' | 'Confirmed' | 'Ruled out';
  diagnosisNotes?: string;
  visitType?: 'Consultation' | 'Review' | 'Follow-up';
  sickOffDays?: number;
  department?: string;
  amendsConsultationId?: string;
  amendmentReason?: string;
  amendedAt?: string;
  amendedBy?: string;
}

export interface InventoryItem {
  id: string;
  name: string;                         // Drug Name (as listed)
  code: string;                         // Item Code
  genericName?: string;                 // Generic / Active Ingredient Name
  category: 'Antibiotic' | 'Analgesic' | 'Antihypertensive' | 'Antidiabetic' | 'Antihistamine' | 'Antimalarial' | 'Antiretroviral' | 'TB medicines' | 'Contraceptive' | 'Gastrointestinal' | 'IV Fluid' | 'Vitamins and supplements' | 'Topicals' | 'Supplies' | 'Other';
  dosageForm?: string;                  // e.g. Tablet, Capsule, Syrup, Suspension, Injection, Ointment, Drops
  strengthValue?: string | number;      // e.g. 500, 250, 5
  strengthUnit?: string;                // e.g. mg, g, mcg, IU, %
  concentration?: string | number;      // mg/mL for liquids / syrups
  unitsPerPack?: number;                // e.g. 100 tabs per tin, 10 blisters
  containerSize?: number;               // in mL (e.g. 60mL, 100mL)
  dispensingUnit?: string;              // Dispensing Unit of Measure (UoM), e.g. Tablets, Capsules, Bottles, Vials
  route?: string;                       // Oral, IV, IM, Topical, Ophthalmic, etc.
  unit: string;                         // Stocking/Dispensing unit display
  bulkStock: number;                    // Bulk Room Stock
  dispensaryStock: number;              // Dispensary Room Stock
  minThreshold: number;                 // Reorder alert limit
  unitPrice: number;                    // Sale price per unit
  costPrice: number;                    // Purchase cost per unit
  supplier?: string;                    // Primary Vendor / Supplier
  batchNumber?: string;                 // Batch / Lot Number
  expiryDate?: string;                  // Shelf-life Expiry Date (YYYY-MM-DD)
  prescribable?: boolean;               // Y/N flag: Can doctors prescribe this item?
  indication?: string;                  // Clinical indication / what it treats
  dosageGuide?: string;                 // Standard dosage reference for prescribers
  composition?: string;                 // Active ingredients & composition breakdown
  interactions?: string;                // Possible drug/food interactions & cautions
  insuranceTariffs?: Record<string, number>; // Maps providerId to custom tariff price
  insuranceCoverage?: Record<string, 'covered' | 'excluded'>;
  customTariffs?: Record<string, number>;
}

export interface InventoryTransfer {
  id: string;
  itemId: string;
  itemName: string;
  qty: number;
  fromLocation: 'bulk' | 'dispensary';
  toLocation: 'bulk' | 'dispensary';
  transferredAt: string;
  transferredBy: string;
  status: 'pending' | 'completed';
}

export interface InvoiceItem {
  id: string;
  description: string;
  type: 'registration' | 'consultation' | 'lab' | 'pharmacy' | 'procedures' | 'other';
  price: number; // Final charged unit price
  qty: number;
  prescriptionId?: string;
  prescriptionItemIndex?: number;
  basePrice?: number; // Base cash price before tariff adjustment
  tariffAdjustment?: number; // Price difference or percentage adjustment
  insuranceCoveredAmount?: number; // Portion covered by insurer
  patientCopayAmount?: number; // Portion payable by patient
  insuranceCoverageStatus?: 'covered' | 'excluded' | 'provider_default';
}

export interface PaymentInstallment {
  id: string;
  amount: number;
  date: string;
  method: string;
  notes?: string;
}

export interface Invoice {
  id: string;
  patientId: string;
  patientName: string;
  items: InvoiceItem[];
  totalAmount: number;
  paidAmount: number;
  status: 'unpaid' | 'partial' | 'paid' | 'deferred' | 'voided';
  createdAt: string;
  paidAt?: string;
  discountAmount?: number;
  waiverReason?: string;
  department?: 'opd' | 'art' | 'fp' | 'otc';
  encounterId?: string;
  billingReady?: boolean;
  billingStation?: 'consultation' | 'laboratory' | 'pharmacy' | 'other';
  billingMode?: 'consolidated' | 'station_by_station';
  paymentMethod?: string;
  dueDate?: string;
  guarantorName?: string;
  guarantorPhone?: string;
  deferredNotes?: string;
  voidedAt?: string;
  voidReason?: string;
  paymentHistory?: PaymentInstallment[];
  insuranceProviderId?: string;
  insuranceProviderName?: string;
  insurancePolicyNumber?: string;
  insuranceSchemeTier?: string;
  insuranceClaimAmount?: number; // Total billed to insurance company
  patientCopayAmount?: number;   // Total copay required from patient
  copayPaidAmount?: number;      // Amount of copay already paid by patient
  claimStatus?: 'pending' | 'submitted' | 'approved' | 'rejected' | 'settled' | 'not_applicable';
  claimReference?: string;
  claimReferenceNumber?: string;
  claimBatchId?: string;
  claimSubmittedDate?: string;
  preAuthCode?: string;
  isPreAuthorized?: boolean;
  claimSettledAmount?: number;
  claimSettledDate?: string;
  claimBatchReference?: string;
  claimNotes?: string;
}

export interface FinancialTransaction {
  id: string;
  type: 'income' | 'expense';
  category: 'registration' | 'consultation' | 'lab' | 'pharmacy' | 'procedures' | 'salary' | 'utilities' | 'supplies' | 'rent' | 'other';
  amount: number;
  description: string;
  date: string;
  isVoided?: boolean;
  voidReason?: string;
  voidedAt?: string;
  staffId?: string;
  staffName?: string;
  salaryType?: 'monthly' | 'locum_daily';
  daysWorked?: number;
  paymentMethod?: string;
  referenceId?: string;
}

export interface CashierShift {
  id: string;
  cashierId: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string;
  openingFloat: number;
  expectedCash: number;
  countedCash?: number;
  variance?: number;
  cashSalesTotal: number;
  mobileMoneyTotal: number;
  cardTotal: number;
  insuranceTotal: number;
  otherTotal: number;
  paymentsCount: number;
  status: 'open' | 'closed';
  notes?: string;
  createdAt?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  type: 'monthly' | 'locum_daily';
  employmentType?: 'salaried' | 'locum';
  baseRate: number; // Monthly base salary OR Daily locum rate
  phone?: string;
  department?: string;
  status: 'active' | 'inactive';
  nationalId?: string; // National Identity Card Number (Mandatory when creating)
  dob?: string; // Date of Birth (YYYY-MM-DD)
  homeAddress?: string; // Residential / Home physical address
  educationQualifications?: string; // Educational degrees, diplomas & certificates
  professionalRegistrationNumber?: string; // Professional board / council license/registration number
  nextOfKinName?: string; // Next of kin full name
  nextOfKinRelationship?: string; // e.g. Spouse, Parent, Sibling, Guardian
  nextOfKinPhone?: string; // Next of kin contact number
  email?: string; // Optional work or personal email
  joinedDate?: string; // Date joined the clinic
}

export interface RecurringExpense {
  id: string;
  name: string;
  category: 'utilities' | 'rent' | 'services' | 'supplies' | 'other';
  frequency: 'monthly' | 'quarterly' | 'weekly' | 'annual';
  estimatedAmount: number;
  dueDayOfMonth?: number;
  description?: string;
  lastPaidDate?: string;
}

export interface ConsultationDraft {
  patientId: string;
  symptoms: string;
  historyOfPresentingComplaint?: string;
  diagnosis: string;
  diagnosisNotes?: string;
  notes: string;
  prescribedDrugs: PrescriptionItem[];
  orderedProcedures?: ClinicalServiceItem[];
  diagnosisStatus?: 'Provisional' | 'Confirmed' | 'Ruled out';
  visitType?: 'Consultation' | 'Review' | 'Follow-up';
  sickOffDays?: number;
}

export interface Vendor {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  paymentTerms?: string;
  taxNumber?: string;
}

export interface VendorPriceQuote {
  id?: string;
  vendorId: string;
  itemId: string;
  pricePerUnit: number;
  leadTimeDays?: number;
  notes?: string;
}

export interface LPOItem {
  itemId: string;
  itemName: string;
  itemCode: string;
  unit: string;
  requestedQty: number;
  unitPrice: number;
  totalPrice: number;
}

export interface LocalPurchaseOrder {
  id: string;
  lpoNumber: string;
  vendorId: string;
  vendorName: string;
  vendorPhone: string;
  vendorEmail: string;
  vendorAddress: string;
  createdDate: string;
  expectedDeliveryDate?: string;
  status: 'draft' | 'issued' | 'received' | 'cancelled';
  items: LPOItem[];
  totalAmount: number;
  notes?: string;
  issuedBy: string;
  paymentTerms?: string;
  receivedAt?: string;
}

export interface DepartmentMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  senderDepartment: string;
  recipientDepartment?: string;
  recipientStaffId?: string;
  patientId?: string;
  patientName?: string;
  text: string;
  priority: 'normal' | 'urgent' | 'emergency';
  timestamp: string;
  readBy: string[];
  attachmentUrl?: string;
}

export interface BroadcastAnnouncement {
  id: string;
  title: string;
  message: string;
  postedBy: string;
  postedRole: UserRole;
  timestamp: string;
  priority: 'info' | 'important' | 'critical';
  active: boolean;
}

export interface StocktakeRecord {
  id: string;
  sessionId: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  category: string;
  unit: string;
  systemStock: number;       // Ledger count before stocktake
  physicalCount: number;     // Physical shelf count
  varianceQty: number;       // physicalCount - systemStock
  costPrice: number;         // Purchase unit cost
  varianceValue: number;     // varianceQty * costPrice
  status: 'balanced' | 'surplus' | 'shortage';
  conductedBy: string;       // Staff member / Auditor name
  timestamp: string;
  reason: string;            // E.g., 'Routine Monthly Stocktake', 'Damage / Breakage', 'Discrepancy Investigation', 'Expiry Discard'
  notes?: string;
}

// --- ART (Antiretroviral Therapy) Care Model ---
export type ArtRegimenLine = '1st Line' | '2nd Line' | '3rd Line' | 'PrEP' | 'PEP' | 'Paediatric';
export type ArtViralLoadStatus = 'suppressed' | 'unsuppressed' | 'pending' | 'due';
export type ArtAdherenceStatus = 'good' | 'fair' | 'poor';
export type ArtClientStatus = 'active' | 'transfer_in' | 'transfer_out' | 'defaulter' | 'stopped' | 'died' | 'stop';
export type ArtTbScreeningStatus = 'not_suspected' | 'suspected' | 'positive_on_treatment' | 'positive_not_on_treatment' | 'negative' | 'presumptive' | 'on_tb_treatment';
export type ArtPregnancyStatus = 'no' | 'pregnant' | 'breastfeeding' | 'both' | 'not_applicable';

export interface ArtClient {
  id: string;
  patientId: string;
  artNumber: string;
  patientName: string;
  dateOfBirth?: string; // YYYY-MM-DD
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  address?: string;

  // Basic Demographics & Contact
  artStartDate?: string;
  ageAtArtStart?: number;
  nextOfKinName?: string;
  nextOfKinPhone?: string;
  nextOfKinRelationship?: string;

  // Clinical & Refill State
  enrolledDate?: string;
  currentRegimen: string;
  regimenCode?: string; // e.g., '15A', '4A', '14P'
  regimenLine?: ArtRegimenLine;
  latestWeightKg?: number;
  latestPillsRemaining?: number;
  latestMissedDoses?: number;
  latestTabletsSupplied?: number;
  
  // Monitoring & Refills
  nextAppointmentDate: string; // YYYY-MM-DD
  lastRefillDate?: string;
  monthsOfRefill?: number; // 1, 2, 3 (MMD-3), 6 (MMD-6)
  adherenceRate?: number; // e.g. 98%
  adherenceStatus?: ArtAdherenceStatus;
  cptProphylaxis?: boolean;
  cotrimoxazoleQty?: number;
  latestViralLoad?: string;
  latestViralLoadDate?: string;
  viralLoadStatus?: ArtViralLoadStatus;
  monthsAfterLastVl?: number;
  tbScreeningStatus?: ArtTbScreeningStatus;
  pregnantOrBreastfeeding?: ArtPregnancyStatus;
  
  status: ArtClientStatus;
  notes?: string;

  // National MoH Version 9 Yellow Card Fields
  childHccNo?: string;
  transferInDate?: string;
  transferFromFacility?: string;
  agreesToFup?: boolean;
  guardianName?: string;
  guardianPhone?: string;
  guardianRelation?: string;
  
  // Status at ART Initiation
  hivRelatedDiseases?: string;
  whoStageInit?: '1' | '2' | '3' | '4' | 'P-WHO';
  tbStatusAtArtInit?: 'never_over_2yrs' | 'last_2yrs' | 'current';
  baselineHeightCm?: number;
  kaposisSarcoma?: boolean; // KS Yes / No
  pregnantOrBreastfeedingInit?: 'N' | 'Preg' | 'Bf';
  
  // Confirmatory HIV Test & ART Education
  confirmatoryFacility?: string;
  confirmatoryLinkId?: string;
  confirmatoryTestDate?: string;
  confirmatoryTestType?: 'Rapid' | 'PCR';
  artEducationDone?: boolean;
  artEducationDate?: string;

  // Treatment History (Previous ARVs & TB)
  otherArvsName?: string;
  otherArvsStartDate?: string;
  artReg1?: string;
  artReg1StartDate?: string;
  artReg2?: string;
  artReg2StartDate?: string;
  tbRegimenHistory?: string;
  tbRegimenStartDate?: string;

  // Baseline Lab Results at ART Initiation
  baselineCd4?: string;
  baselineCd4Date?: string;
  baselineTbXpert?: string;
  baselineTbXpertDate?: string;
  baselineUrineLam?: string;
  baselineUrineLamDate?: string;
  baselineCrAg?: string;
  baselineCrAgDate?: string;

  // Optional legacy/reference fields
  enrollmentType?: 'new_initiation' | 'transfer_in' | 're_initiation';
  reasonForStarting?: string;
  whoStage?: string;
  tbInLast2Years?: boolean;
}

export interface ArtVisit {
  id: string;
  artClientId: string;
  patientId: string;
  patientName: string;
  visitDate: string; // ISO string
  visitType?: 'routine_refill' | 'clinical_review' | 'vl_monitoring' | 'initiation' | 'regimen_switch' | 'revisit' | 'Refill' | 'Clinical review' | 'Refill + review';
  visitTypeLabel?: string;
  
  // Core Simplified Fields (Weight, Pills, Missed Doses, Regimen, Appointment Date)
  weightKg: number;
  pillCountRemaining: number; // Number of remaining tablets
  tabletsSupplied: number; // Number of drugs / tablets issued
  totalTablets: number; // remaining + supplied
  missedDoses: number; // Missed doses count
  regimenDispensed: string; // Full regimen name
  regimenCode?: string; // e.g., '15A', '4A', '14P'
  nextAppointmentDate: string; // Calculated: visitDate + (totalTablets - 3) days
  calculationFormula?: string; // Description of calculation: "Remaining (X) + Supplied (Y) - 3 days = Z days"

  // Billing & Financial Record
  consultationFee?: number;
  dispensingFee?: number;
  feeCharged?: number;
  billingAmount?: number;
  paymentStatus?: 'paid' | 'pending' | 'exempted' | 'insurance';
  paymentMethod?: string;
  invoiceId?: string;

  // Quick Clinical Screening (Optional / Contextual)
  bpSystolic?: number;
  bpDiastolic?: number;
  heightCm?: number;
  pregnantOrBreastfeeding?: ArtPregnancyStatus;
  tbScreening?: ArtTbScreeningStatus;
  sideEffects?: boolean;
  sideEffectsReported?: string[];
  monthsAfterLastVl?: number;
  viralLoadSampleTaken?: boolean;
  vlDone?: boolean;
  viralLoadResult?: string;
  cptDispensed?: boolean;
  cotrimoxazoleQty?: number;
  outcome?: 'active' | 'died' | 'defaulter' | 'transfer_out' | 'stop';

  // Metadata
  adherencePercent?: number;
  adherenceCategory?: ArtAdherenceStatus;
  monthsDispensed?: number;
  bottlesDispensed?: number;
  recordedBy: string;
  notes?: string;
}

// --- Family Planning (FP) Reproductive Health Model ---
export type FpMethodCategory = 'Injectable' | 'Implant' | 'Oral Contraceptive' | 'IUD' | 'Barrier' | 'Emergency' | 'Permanent' | 'Natural';
export type FpClientStatus = 'active' | 'switched_method' | 'discontinued' | 'pregnant' | 'transferred';
export type FpClientCategory = 'New' | 'Revisit' | 'Restart' | 'Removal' | 'Changing Method';
export type FpHivStatus = 'Positive' | 'Negative' | 'Unknown';
export type FpMaritalStatus = 'Married' | 'Single' | 'Divorced' | 'Widow';

export interface FamilyPlanningClient {
  id: string;
  patientId: string;
  clientNumber: string;
  patientName: string;
  age: number;
  gender: 'Female' | 'Male';
  phone: string;
  address?: string;
  enrolledDate: string;
  
  // Demographics & Reproductive Register Fields
  clientCategory?: FpClientCategory;
  previousMethod?: string;
  parity?: string; // e.g. 'Para 2+0'
  parityCount?: number;
  survivingChildren?: number;
  maritalStatus?: FpMaritalStatus;
  hivStatus?: FpHivStatus;
  onArt?: 'Yes' | 'No' | 'N/A';
  accompaniedByPartner?: boolean;

  // Active Method & Clinical Details
  currentMethod: string;
  methodCategory: FpMethodCategory;
  larcAction?: 'Provide / Insertion' | 'Removal (RV)';
  lotNumber?: string;
  dosesSuppliedSI?: number; // for DMPA-SC SI self injection
  backupCondomsQty?: number;
  backupCondomsType?: 'Male' | 'Female' | 'None';
  isEarlyPostpartum?: boolean; // <= 6 weeks postpartum

  lmpDate?: string; // Last Menstrual Period
  weightKg?: number; // Baseline Weight (kg)
  bpSystolic?: number; // Baseline Systolic BP (mmHg)
  bpDiastolic?: number; // Baseline Diastolic BP (mmHg)
  temperatureC?: number; // Baseline Body Temp (°C)
  pulseBpm?: number; // Baseline Pulse (bpm)
  pregnancyTestDone?: boolean;
  pregnancyTestResult?: 'Negative' | 'Positive' | 'Not Done';
  nextVisitDate: string;
  lastVisitDate?: string;
  quantityRemainingOrExpiryDate?: string;
  status: FpClientStatus;
  discontinuationReason?: string;
  sideEffectsManagement?: string;
  counselingNotes?: string;
}

export interface FamilyPlanningVisit {
  id: string;
  fpClientId: string;
  patientId: string;
  patientName: string;
  visitDate: string;
  visitType: 'routine_refill' | 're_injection' | 'insertion' | 'removal' | 'switch_method' | 'counseling_initiation' | 'checkup_side_effects';
  
  // Register Fields
  clientCategory?: FpClientCategory;
  previousMethod?: string;
  parityCount?: number;
  survivingChildren?: number;
  maritalStatus?: FpMaritalStatus;
  hivStatus?: FpHivStatus;
  onArt?: 'Yes' | 'No' | 'N/A';
  accompaniedByPartner?: boolean;

  methodGiven: string;
  methodCategory?: FpMethodCategory;
  larcAction?: 'Provide / Insertion' | 'Removal (RV)';
  lotNumber?: string;
  quantityDispensed: number;
  unit: string;
  dosesSuppliedSI?: number; // for DMPA-SC SI
  backupCondomsQty?: number;
  backupCondomsType?: 'Male' | 'Female' | 'None';
  isEarlyPostpartum?: boolean;
  emergencyContraceptionFlag?: boolean;

  lmpDate?: string;
  weightKg?: number;
  bpSystolic?: number;
  bpDiastolic?: number;
  temperatureC?: number; // Body Temperature (°C)
  pulseBpm?: number; // Pulse (bpm)
  pregnancyTestDone?: boolean;
  pregnancyTestResult?: 'Negative' | 'Positive' | 'Not Done';
  sideEffectsReported: string[];
  discontinuationReason?: string;
  sideEffectsManagement?: string;
  nextVisitDate: string;
  recordedBy: string;
  notes?: string;
  feeCharged?: number;
  billingAmount?: number;
  consultationFee?: number;
  procedureFee?: number;
  paymentStatus?: 'paid' | 'pending' | 'exempted' | 'insurance';
  paymentMethod?: string;
  visitTypeLabel?: string;
  procedureCode?: string;
}

