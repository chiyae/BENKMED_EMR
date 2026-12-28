import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense, lazy } from 'react';
import { apiFetch, clearAuthToken, getActiveBearerToken, getAuthToken, registerUnauthorizedHandler, setAuthToken } from './lib/api';
import { auth, logOut } from './lib/firebase';
import { useIdleAutoLogout } from './hooks/useIdleAutoLogout';
import { toast } from './lib/toast';
import { clearAllSyncFailures, retryAllSyncFailures, trackedSync, useSyncFailures } from './lib/syncTracker';
import { ToastViewport } from './components/ToastViewport';
import type { ConsultationSubmission } from './components/ConsultationWorkspace';
import { 
  Patient, 
  Encounter,
  DestinationQueue,
  VisitType,
  VisitPriority,
  Vitals, 
  Consultation, 
  LabTest, 
  Prescription, 
  InventoryItem, 
  InventoryTransfer, 
  Invoice, 
  FinancialTransaction,
  CashierShift,
  UserRole,
  PrescriptionItem,
  InvoiceItem,
  ConsultationDraft,
  ClinicSettings,
  StaffUser,
  Vendor,
  VendorPriceQuote,
  LocalPurchaseOrder,
  StocktakeRecord,
  StaffMember,
  RecurringExpense,
  DepartmentMessage,
  BroadcastAnnouncement,
  InsuranceProvider,
  PaymentMethodConfig,
  DEFAULT_PAYMENT_METHODS,
  ArtClient,
  ArtVisit,
  FamilyPlanningClient,
  FamilyPlanningVisit,
  AllergyRecord,
  CurrentMedicationItem,
  TriageDraft,
  LabCatalogItem
} from './types';
import { 
  DEFAULT_INSURANCE_PROVIDERS, 
  resolveItemTariffPrice, 
  calculateCopayAndClaim 
} from './utils/tariffEngine';
import { resolveLabTestParameters } from './utils/labCatalog';
import { findFamilyPlanningInventoryItem } from './utils/fpInventory';
import { getArtAccessFee } from './utils/artBilling';
import { displayStaffName } from './utils/displayStaffName';
import { canUserAccessModule, getUserAllowedModules } from './utils/accessControl';
import { getEffectiveBillingModel, isInsuredInvoice } from './utils/serviceBilling';


// Staff users are loaded securely from PostgreSQL after authentication.
const DEFAULT_STAFF_USERS: StaffUser[] = [];
import { 
  INITIAL_PATIENTS, 
  INITIAL_VITALS, 
  INITIAL_CONSULTATIONS, 
  INITIAL_LAB_TESTS, 
  INITIAL_PRESCRIPTIONS, 
  INITIAL_INVENTORY, 
  INITIAL_TRANSFERS, 
  INITIAL_INVOICES, 
  INITIAL_TRANSACTIONS,
  DEFAULT_SYMPTOMS,
  DEFAULT_DIAGNOSES,
  INITIAL_VENDORS,
  INITIAL_VENDOR_QUOTES,
  INITIAL_LPOS,
  INITIAL_STAFF,
  INITIAL_RECURRING_EXPENSES,
  INITIAL_ART_CLIENTS,
  INITIAL_ART_VISITS,
  INITIAL_FP_CLIENTS,
  INITIAL_FP_VISITS
} from './data/mockData';


// Sub-modules (code-split per workstation for faster initial loads & smaller chunks)
import RoleHeader from './components/RoleHeader';
import { LoginScreen } from './components/LoginScreen';
import { FactoryResetModal, IdleTimeoutModal } from './components/SecurityModals';

function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await importer();
      sessionStorage.removeItem('opd_chunk_reload');
      return mod;
    } catch (err) {
      const alreadyReloaded = sessionStorage.getItem('opd_chunk_reload') === '1';
      if (!alreadyReloaded) {
        sessionStorage.setItem('opd_chunk_reload', '1');
        window.location.reload();
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }
  });
}

const NurseTriage = lazyWithRetry(() => import('./components/NurseTriage'));
const DoctorConsult = lazyWithRetry(() => import('./components/DoctorConsult'));
const LabModule = lazyWithRetry(() => import('./components/LabModule'));
const PharmacyModule = lazyWithRetry(() => import('./components/PharmacyModule'));
const BillingFinance = lazyWithRetry(() => import('./components/BillingFinance'));
const InventoryManager = lazyWithRetry(() => import('./components/InventoryManager'));
const DepartmentMessaging = lazyWithRetry(() => import('./components/DepartmentMessaging'));
const ClinicOnboardingWizard = lazyWithRetry(() =>
  import('./components/ClinicOnboardingWizard').then((m) => ({ default: m.ClinicOnboardingWizard }))
);

import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X
} from 'lucide-react';

export default function App() {
  // --- Persistent State Hooks ---
  const [patients, setPatients] = useState<Patient[]>(() => {
    const local = localStorage.getItem('opd_patients');
    const list: Patient[] = local ? JSON.parse(local) : INITIAL_PATIENTS;
    return list.map(p => {
      if (p.insuranceProviderId === 'INS-001' || p.insuranceProviderId === 'INS-002' || p.insuranceProviderId === 'INS-003') {
        return {
          ...p,
          insuranceProviderId: 'INS-CASH',
          insuranceProviderName: undefined,
          insurancePolicyNumber: undefined,
          insuranceSchemeTier: undefined
        };
      }
      return p;
    });
  });

  const [encounters, setEncounters] = useState<Encounter[]>(() => {
    const local = localStorage.getItem('opd_encounters');
    return local ? JSON.parse(local) : [];
  });

  const [vitals, setVitals] = useState<Vitals[]>(() => {
    const local = localStorage.getItem('opd_vitals');
    return local ? JSON.parse(local) : INITIAL_VITALS;
  });

  const [consultations, setConsultations] = useState<Consultation[]>(() => {
    const local = localStorage.getItem('opd_consultations');
    return local ? JSON.parse(local) : INITIAL_CONSULTATIONS;
  });

  const [labTests, setLabTests] = useState<LabTest[]>(() => {
    const local = localStorage.getItem('opd_lab_tests');
    return local ? JSON.parse(local) : INITIAL_LAB_TESTS;
  });

  const [prescriptions, setPrescriptions] = useState<Prescription[]>(() => {
    const local = localStorage.getItem('opd_prescriptions');
    return local ? JSON.parse(local) : INITIAL_PRESCRIPTIONS;
  });

// Ensure essential prescription drugs are properly classified as prescribable
const sanitizeInventoryList = (items: InventoryItem[]): InventoryItem[] => {
  return items.map(item => {
    const nameLower = (item.name || '').toLowerCase();
    const genericLower = (item.genericName || '').toLowerCase();
    const isKnownPrescriptionDrug = 
      nameLower.includes('amoxicillin') || 
      genericLower.includes('amoxicillin') ||
      nameLower.includes('depo') || 
      genericLower.includes('depo') ||
      nameLower.includes('dmpa') ||
      genericLower.includes('dmpa');

    if (isKnownPrescriptionDrug && item.prescribable === false) {
      return { ...item, prescribable: true };
    }
    return item;
  });
};

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const local = localStorage.getItem('opd_inventory');
    const raw = local ? JSON.parse(local) : INITIAL_INVENTORY;
    return sanitizeInventoryList(raw);
  });

  const [transfers, setTransfers] = useState<InventoryTransfer[]>(() => {
    const local = localStorage.getItem('opd_transfers');
    return local ? JSON.parse(local) : INITIAL_TRANSFERS;
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    const local = localStorage.getItem('opd_invoices');
    const list: Invoice[] = local ? JSON.parse(local) : INITIAL_INVOICES;
    return list.map(inv => {
      if (inv.insuranceProviderId === 'INS-001' || inv.insuranceProviderId === 'INS-002' || inv.insuranceProviderId === 'INS-003') {
        return {
          ...inv,
          insuranceProviderId: 'INS-CASH',
          insuranceProviderName: undefined,
          insurancePolicyNumber: undefined,
          insuranceSchemeTier: undefined,
          insuranceClaimAmount: 0,
          patientCopayAmount: 0,
          claimStatus: 'not_applicable'
        };
      }
      return inv;
    });
  });
  const pendingPrescriptionInvoices = useRef(new Map<string, Invoice>());

  const [transactions, setTransactions] = useState<FinancialTransaction[]>(() => {
    const local = localStorage.getItem('opd_transactions');
    return local ? JSON.parse(local) : INITIAL_TRANSACTIONS;
  });

  const [cashierShifts, setCashierShifts] = useState<CashierShift[]>(() => {
    const local = localStorage.getItem('opd_cashier_shifts');
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return [];
  });

  const [symptomsList, setSymptomsList] = useState<string[]>(() => {
    const local = localStorage.getItem('opd_symptoms_list');
    return local ? JSON.parse(local) : DEFAULT_SYMPTOMS;
  });

  const [diagnosesList, setDiagnosesList] = useState<string[]>(() => {
    const local = localStorage.getItem('opd_diagnoses_list');
    return local ? JSON.parse(local) : DEFAULT_DIAGNOSES;
  });

  const [vendors, setVendors] = useState<Vendor[]>(() => {
    const local = localStorage.getItem('opd_vendors');
    return local ? JSON.parse(local) : INITIAL_VENDORS;
  });

  const [vendorQuotes, setVendorQuotes] = useState<VendorPriceQuote[]>(() => {
    const local = localStorage.getItem('opd_vendor_quotes');
    return local ? JSON.parse(local) : INITIAL_VENDOR_QUOTES;
  });

  const [lpos, setLpos] = useState<LocalPurchaseOrder[]>(() => {
    const local = localStorage.getItem('opd_lpos');
    return local ? JSON.parse(local) : INITIAL_LPOS;
  });

  const [stocktakes, setStocktakes] = useState<StocktakeRecord[]>(() => {
    const local = localStorage.getItem('opd_stocktakes');
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return [];
  });

  const [consultationDrafts, setConsultationDrafts] = useState<ConsultationDraft[]>(() => {
    const local = localStorage.getItem('opd_consultation_drafts');
    return local ? JSON.parse(local) : [];
  });

  const [staffMembers, setStaffMembers] = useState<StaffMember[]>(() => {
    const local = localStorage.getItem('opd_staff_members');
    return local ? JSON.parse(local) : INITIAL_STAFF;
  });

  const [recurringExpenses, setRecurringExpenses] = useState<RecurringExpense[]>(() => {
    const local = localStorage.getItem('opd_recurring_expenses');
    return local ? JSON.parse(local) : INITIAL_RECURRING_EXPENSES;
  });

  const [insuranceProviders, setInsuranceProviders] = useState<InsuranceProvider[]>(() => {
    const local = localStorage.getItem('opd_insurance_providers');
    return local ? JSON.parse(local) : DEFAULT_INSURANCE_PROVIDERS;
  });

  // --- ART & Family Planning Persistent States ---
  const [artClients, setArtClients] = useState<ArtClient[]>(() => {
    const local = localStorage.getItem('opd_art_clients');
    return local ? JSON.parse(local) : INITIAL_ART_CLIENTS;
  });

  const [artVisits, setArtVisits] = useState<ArtVisit[]>(() => {
    const local = localStorage.getItem('opd_art_visits');
    return local ? JSON.parse(local) : INITIAL_ART_VISITS;
  });

  const [fpClients, setFpClients] = useState<FamilyPlanningClient[]>(() => {
    const local = localStorage.getItem('opd_fp_clients');
    return local ? JSON.parse(local) : INITIAL_FP_CLIENTS;
  });

  const [fpVisits, setFpVisits] = useState<FamilyPlanningVisit[]>(() => {
    const local = localStorage.getItem('opd_fp_visits');
    return local ? JSON.parse(local) : INITIAL_FP_VISITS;
  });

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(() => {
    const local = localStorage.getItem('opd_payment_methods');
    if (local) {
      try {
        return JSON.parse(local);
      } catch (e) {
        // fallback
      }
    }
    return DEFAULT_PAYMENT_METHODS;
  });

  useEffect(() => {
    localStorage.setItem('opd_payment_methods', JSON.stringify(paymentMethods));
  }, [paymentMethods]);

  const handleUpdatePaymentMethods = (updated: PaymentMethodConfig[]) => {
    setPaymentMethods(updated);
    const nextSettings: ClinicSettings = {
      ...clinicSettings,
      paymentMethods: updated
    };
    setClinicSettings(nextSettings);
    localStorage.setItem('opd_payment_methods', JSON.stringify(updated));
    localStorage.setItem('opd_clinic_settings', JSON.stringify(nextSettings));
    trackedSync('/api/clinic-settings', {
      method: 'POST',
      body: JSON.stringify(nextSettings)
    }, 'save payment methods');
  };

  useEffect(() => {
    localStorage.setItem('opd_insurance_providers', JSON.stringify(insuranceProviders));
  }, [insuranceProviders]);

  const handleUpdateInsuranceProviders = (updated: InsuranceProvider[]) => {
    setInsuranceProviders(updated);
    const nextSettings: ClinicSettings = {
      ...clinicSettings,
      insuranceProviders: updated
    };
    setClinicSettings(nextSettings);
    localStorage.setItem('opd_insurance_providers', JSON.stringify(updated));
    localStorage.setItem('opd_clinic_settings', JSON.stringify(nextSettings));
    trackedSync('/api/clinic-settings', {
      method: 'POST',
      body: JSON.stringify(nextSettings)
    }, 'save insurance providers');
  };

  const handleUpdateInvoiceClaimStatus = (
    invoiceId: string,
    claimStatus: 'pending' | 'submitted' | 'approved' | 'rejected' | 'settled' | 'not_applicable',
    claimReferenceNumber?: string,
    claimSettledAmount?: number,
    claimSettledDate?: string,
    notes?: string
  ) => {
    const existing = invoices.find(inv => inv.id === invoiceId);
    if (!existing) return;
    const resolvedRef = claimReferenceNumber ?? existing.claimReferenceNumber ?? existing.claimReference;
    const updatedInvoice: Invoice = {
      ...existing,
      claimStatus,
      claimReference: resolvedRef,
      claimReferenceNumber: resolvedRef,
      claimSettledAmount: claimSettledAmount ?? existing.claimSettledAmount,
      claimSettledDate: claimSettledDate ?? existing.claimSettledDate,
      claimNotes: notes ? (existing.claimNotes ? `${existing.claimNotes}\n${notes}` : notes) : existing.claimNotes,
      status: claimStatus === 'settled' && existing.paidAmount >= (existing.patientCopayAmount || 0) ? 'paid' : existing.status
    };
    setInvoices(prev => prev.map(inv => inv.id === invoiceId ? updatedInvoice : inv));
    trackedSync('/api/entity/invoices', {
      method: 'POST',
      body: JSON.stringify(updatedInvoice)
    }, 'update claim status');
  };

  const handleBatchSubmitClaims = (_providerId: string, invoiceIds: string[], batchReference: string) => {
    const today = new Date().toISOString().slice(0, 10);
    const updatedList: Invoice[] = [];
    setInvoices(prev => prev.map(inv => {
      if (invoiceIds.includes(inv.id)) {
        const ref = inv.claimReferenceNumber || inv.claimReference || `${batchReference}-${inv.id}`;
        const nextInv: Invoice = {
          ...inv,
          claimStatus: 'submitted',
          claimBatchId: batchReference,
          claimBatchReference: batchReference,
          claimSubmittedDate: today,
          claimReferenceNumber: ref,
          claimReference: ref
        };
        updatedList.push(nextInv);
        return nextInv;
      }
      return inv;
    }));
    updatedList.forEach(inv => {
      trackedSync('/api/entity/invoices', {
        method: 'POST',
        body: JSON.stringify(inv)
      }, 'submit insurance claim');
    });
  };

  // --- Department Messaging & Broadcasts State ---
  const [departmentMessages, setDepartmentMessages] = useState<DepartmentMessage[]>(() => {
    const local = localStorage.getItem('opd_department_messages');
    return local ? JSON.parse(local) : [];
  });

  const [announcements, setAnnouncements] = useState<BroadcastAnnouncement[]>(() => {
    const local = localStorage.getItem('opd_announcements');
    return local ? JSON.parse(local) : [];
  });

  const [isMessagingOpen, setIsMessagingOpen] = useState<boolean>(false);

  const handleSendMessage = (msgData: Omit<DepartmentMessage, 'id' | 'timestamp' | 'readBy'>) => {
    const newMsg: DepartmentMessage = {
      ...msgData,
      id: `MSG-${Date.now()}`,
      timestamp: new Date().toISOString(),
      readBy: [msgData.senderId]
    };
    setDepartmentMessages(prev => [...prev, newMsg]);
    trackedSync('/api/entity/department_messages', {
      method: 'POST',
      body: JSON.stringify(newMsg),
    }, 'send team message');
  };

  const handlePostAnnouncement = (annData: Omit<BroadcastAnnouncement, 'id' | 'timestamp'>) => {
    const newAnn: BroadcastAnnouncement = {
      ...annData,
      id: `ANN-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
    setAnnouncements(prev => [newAnn, ...prev]);
    trackedSync('/api/entity/broadcast_announcements', {
      method: 'POST',
      body: JSON.stringify(newAnn),
    }, 'publish announcement');
  };

  const syncFailures = useSyncFailures();
  const [isRetryingSync, setIsRetryingSync] = useState(false);

  // Current workplace role & navigation history stack
  const [currentRole, setCurrentRole] = useState<UserRole>('nurse');
  const [roleHistory, setRoleHistory] = useState<UserRole[]>(['nurse']);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Active consultation sub-view state (keeps top navigation unified without duplicate headers)
  const [consultPatientId, setConsultPatientId] = useState<string | null>(null);
  const [isConsultHistoryOpen, setIsConsultHistoryOpen] = useState(false);

  // Navigate to new workspace role (push to history stack)
  const handleNavigateRole = (newRole: UserRole) => {
    if (newRole === currentRole) return;
    if (currentUser && !canUserAccessModule(currentUser, newRole)) {
      return;
    }
    const newHistory = roleHistory.slice(0, historyIndex + 1);
    newHistory.push(newRole);
    setRoleHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setCurrentRole(newRole);
  };

  const isInActiveConsultSubView = currentRole === 'doctor' && Boolean(consultPatientId);
  const canGoBack = isInActiveConsultSubView || historyIndex > 0;
  const canGoForward = historyIndex < roleHistory.length - 1;

  const handleGoBack = () => {
    if (currentRole === 'doctor' && isConsultHistoryOpen) {
      setIsConsultHistoryOpen(false);
      return;
    }
    if (currentRole === 'doctor' && consultPatientId) {
      setConsultPatientId(null);
      return;
    }
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1;
      setHistoryIndex(prevIdx);
      setCurrentRole(roleHistory[prevIdx]);
    }
  };

  const handleGoForward = () => {
    if (canGoForward) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      setCurrentRole(roleHistory[nextIdx]);
    }
  };

  const ROLE_LABELS: Record<UserRole, string> = {
    nurse: 'Reception',
    doctor: 'Consultation',
    lab_tech: 'Labs',
    billing: 'Billing & Payment',
    pharmacist: 'Dispensary',
    stock_manager: 'Stock Management',
    admin: 'Clinic Admin'
  };

  const previousRoleLabel =
    currentRole === 'doctor' && isConsultHistoryOpen
      ? 'Active Consultation'
      : currentRole === 'doctor' && consultPatientId
      ? 'Patient Queue'
      : historyIndex > 0
      ? ROLE_LABELS[roleHistory[historyIndex - 1]]
      : undefined;
  const nextRoleLabel = canGoForward ? ROLE_LABELS[roleHistory[historyIndex + 1]] : undefined;

  // Global Keyboard Shortcuts for Back/Forward Navigation (Alt + Left / Alt + Right)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        handleGoBack();
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        handleGoForward();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, roleHistory, currentRole, consultPatientId, isConsultHistoryOpen]);

  // Clinic prefix configuration
  const [patientIdPrefix, setPatientIdPrefix] = useState<string>(() => {
    return localStorage.getItem('opd_patient_id_prefix') || 'P';
  });

  // Clinic settings (Name, Currency, Prefix)
  const [clinicSettings, setClinicSettings] = useState<ClinicSettings>(() => {
    const local = localStorage.getItem('opd_clinic_settings');
    if (local) {
      try {
        return JSON.parse(local);
      } catch (e) {
        // Fallback
      }
    }
    return {
      clinicName: '',
      currency: 'MWK',
      patientIdPrefix: localStorage.getItem('opd_patient_id_prefix') || 'P',
      isConfigured: false
    };
  });

  // Clinic Configuration / Initialized state
  const [isClinicConfigured, setIsClinicConfigured] = useState<boolean>(() => {
    const localConfigured = localStorage.getItem('opd_clinic_configured');
    if (localConfigured !== null) {
      try {
        return JSON.parse(localConfigured);
      } catch (e) {}
    }
    const localSettings = localStorage.getItem('opd_clinic_settings');
    if (localSettings) {
      try {
        const parsed = JSON.parse(localSettings);
        if (parsed.isConfigured !== undefined) return parsed.isConfigured;
        return Boolean(parsed.clinicName && parsed.clinicName.trim().length > 0);
      } catch (e) {}
    }
    return false;
  });

  // Staff & User Management state (populated strictly after authenticated server sync)
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>(DEFAULT_STAFF_USERS);

  // Current Logged-In Staff User state (verified via server session on bootstrap)
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null);
  const [isAuthInitializing, setIsAuthInitializing] = useState(true);
  const [isSyncingFromPostgres, setIsSyncingFromPostgres] = useState(false);

  const [logoutNotice, setLogoutNotice] = useState<string>('');
  const [idleTimeoutMs, setIdleTimeoutMs] = useState<number>(15 * 60 * 1000);

  // Password-verified Factory Reset Modal state
  const [isResetModalOpen, setIsResetModalOpen] = useState<boolean>(false);
  const [resetAdminPassword, setResetAdminPassword] = useState<string>('');
  const [resetConfirmError, setResetConfirmError] = useState<string>('');
  const [isResettingClinic, setIsResettingClinic] = useState<boolean>(false);

  const clearCachedClinicData = useCallback(() => {
    const keysToClear = [
      'opd_current_user',
      'opd_last_activity',
      'opd_staff_users',
      'opd_patients',
      'opd_encounters',
      'opd_vitals',
      'opd_consultations',
      'opd_lab_tests',
      'opd_prescriptions',
      'opd_inventory',
      'opd_transfers',
      'opd_invoices',
      'opd_transactions',
      'opd_cashier_shifts',
      'opd_consultation_drafts',
      'opd_vendors',
      'opd_vendor_quotes',
      'opd_lpos',
      'opd_staff_members',
      'opd_recurring_expenses',
      'opd_art_clients',
      'opd_art_visits',
      'opd_fp_clients',
      'opd_fp_visits',
      'opd_department_messages',
      'opd_announcements',
      'opd_stocktakes',
    ];
    for (const k of keysToClear) {
      try {
        localStorage.removeItem(k);
      } catch {}
    }
    clearAllSyncFailures();
  }, []);

  const resetInMemoryClinicalState = useCallback(() => {
    setPatients([]);
    setEncounters([]);
    setVitals([]);
    setConsultations([]);
    setLabTests([]);
    setPrescriptions([]);
    setInventory([]);
    setTransfers([]);
    setInvoices([]);
    setCashierShifts([]);
    setTransactions([]);
    setConsultationDrafts([]);
    setStaffMembers([]);
    setRecurringExpenses([]);
    setVendors([]);
    setVendorQuotes([]);
    setLpos([]);
    setStocktakes([]);
    setArtClients([]);
    setArtVisits([]);
    setFpClients([]);
    setFpVisits([]);
    setDepartmentMessages([]);
    setAnnouncements([]);
    setStaffUsers([]);
  }, []);

  const handleLogout = useCallback((reason?: string, serverReason: 'manual_logout' | 'idle_timeout' = 'manual_logout') => {
    const token = getAuthToken();
    fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ reason: serverReason }),
    }).catch(() => {});
    logOut().catch(() => {});
    clearAuthToken();
    clearCachedClinicData();
    try {
      localStorage.setItem('opd_force_logout', String(Date.now()));
    } catch {}
    resetInMemoryClinicalState();
    setCurrentUser(null);
    setConsultPatientId(null);
    setIsConsultHistoryOpen(false);
    setLogoutNotice(typeof reason === 'string' ? reason : '');
  }, [clearCachedClinicData, resetInMemoryClinicalState]);

  const handleRemoteLogout = useCallback(() => {
    clearAuthToken();
    clearCachedClinicData();
    resetInMemoryClinicalState();
    setCurrentUser(null);
    setConsultPatientId(null);
    setIsConsultHistoryOpen(false);
    setLogoutNotice('You were signed out from another tab.');
  }, [clearCachedClinicData, resetInMemoryClinicalState]);

  const { idleWarningSeconds, markActivity, handleStaySignedIn } = useIdleAutoLogout({
    currentUser,
    idleTimeoutMs,
    onLogout: handleLogout,
    onRemoteLogout: handleRemoteLogout,
  });

  useEffect(() => {
    registerUnauthorizedHandler((reason) => {
      handleLogout(reason || 'Your session has expired. Please sign in again.', 'idle_timeout');
    });
    return () => registerUnauthorizedHandler(null);
  }, [handleLogout]);

  const handleLogin = (user: StaffUser, meta?: { idleTimeoutMs?: number }) => {
    const { password, ...safeUser } = user;
    if (meta?.idleTimeoutMs && meta.idleTimeoutMs > 0) {
      setIdleTimeoutMs(meta.idleTimeoutMs);
    }
    markActivity();
    setLogoutNotice('');
    setIsSyncingFromPostgres(true);
    setCurrentUser(safeUser);
    const allowed = getUserAllowedModules(safeUser);
    setCurrentRole(allowed.includes(user.role) ? user.role : allowed[0] || user.role);
  };

  // Real-time unread messages count for logged-in user
  const unreadMessageCount = useMemo(() => {
    if (!currentUser) return 0;
    return departmentMessages.filter(m => {
      if (m.senderId === currentUser.id) return false;
      if (m.recipientStaffId) {
        return m.recipientStaffId === currentUser.id && !m.readBy.includes(currentUser.id);
      }
      return !m.readBy.includes(currentUser.id);
    }).length;
  }, [departmentMessages, currentUser]);

  const handleMarkMessagesRead = (messageIds: string[]) => {
    if (!currentUser || messageIds.length === 0) return;
    const updatedToSync: DepartmentMessage[] = [];
    setDepartmentMessages(prev => {
      let changed = false;
      const next = prev.map(msg => {
        if (messageIds.includes(msg.id) && !msg.readBy.includes(currentUser.id)) {
          changed = true;
          const updated = {
            ...msg,
            readBy: [...msg.readBy, currentUser.id]
          };
          updatedToSync.push(updated);
          return updated;
        }
        return msg;
      });
      return changed ? next : prev;
    });
    updatedToSync.forEach(msg => {
      trackedSync('/api/entity/department_messages', {
        method: 'POST',
        body: JSON.stringify(msg),
      }, 'mark message read');
    });
  };

  const handleCompleteOnboarding = async (newSettings: ClinicSettings, initialAdmin: StaffUser) => {
    const fullSettings: ClinicSettings = {
      ...newSettings,
      isConfigured: true
    };

    try {
      const res = await fetch('/api/onboarding/complete', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ clinicSettings: fullSettings, initialAdmin })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.token && data.user) {
        setAuthToken(data.token);
        if (data.idleTimeoutMs) setIdleTimeoutMs(data.idleTimeoutMs);
        markActivity();

        setClinicSettings(fullSettings);
        setPatientIdPrefix(fullSettings.patientIdPrefix || 'P');
        setStaffUsers([data.user]);
        setCurrentUser(data.user);
        setCurrentRole(data.user.role);
        setIsClinicConfigured(true);

        localStorage.setItem('opd_clinic_configured', 'true');
        localStorage.setItem('opd_clinic_settings', JSON.stringify(fullSettings));
        localStorage.setItem('opd_patient_id_prefix', fullSettings.patientIdPrefix || 'P');
        return;
      }
      toast.error(data.error || 'Failed to complete clinic setup.');
    } catch (err) {
      console.warn('Failed saving initial setup to Cloud SQL:', err);
      toast.error('Unable to reach server to complete setup.');
    }
  };

  const [adminTab, setAdminTab] = useState<'dashboard' | 'patients' | 'inventory_list' | 'transfers' | 'procurement' | 'lpos' | 'vendors' | 'stocktake' | 'reports' | 'clinical_reports' | 'payroll' | 'expenses' | 'add_item' | 'settings'>('dashboard');
  const [stockTab, setStockTab] = useState<'inventory_list' | 'transfers' | 'procurement' | 'lpos' | 'vendors' | 'stocktake' | 'add_item'>('inventory_list');
  const [stockFilterHandoff, setStockFilterHandoff] = useState<{ mode: 'all' | 'low_stock' | 'near_expiry'; trigger: number }>({ mode: 'all', trigger: 0 });
  const [stockProcurementHandoff, setStockProcurementHandoff] = useState<{ scope: 'low_stock' | 'all'; trigger: number }>({ scope: 'all', trigger: 0 });
  const [nurseTab, setNurseTab] = useState<'register' | 'waiting_triage' | 'completed_vitals' | 'art' | 'family_planning' | 'all_patients'>('register');

  const handleOpenStockTab = (
    tab: 'inventory_list' | 'transfers' | 'procurement' | 'lpos' | 'vendors' | 'stocktake' | 'add_item',
    options?: { filterMode?: 'all' | 'low_stock' | 'near_expiry'; procurementScope?: 'low_stock' | 'all' }
  ) => {
    setStockTab(tab);
    const filterMode = options?.filterMode;
    const procurementScope = options?.procurementScope;
    if (filterMode) {
      setStockFilterHandoff((prev) => ({ mode: filterMode, trigger: prev.trigger + 1 }));
    }
    if (procurementScope) {
      setStockProcurementHandoff((prev) => ({ scope: procurementScope, trigger: prev.trigger + 1 }));
    }
    handleNavigateRole('stock_manager');
  };

  const handleStockTabChange = (tab: string) => {
    switch (tab) {
      case 'inventory_list':
      case 'transfers':
      case 'procurement':
      case 'lpos':
      case 'vendors':
      case 'stocktake':
      case 'add_item':
        setStockTab(tab);
        break;
    }
  };

  const handleOpenSettings = () => {
    if (currentRole !== 'admin') {
      handleNavigateRole('admin');
    }
    setAdminTab('settings');
  };

  const handleRecordBackup = useCallback(async () => {
    try {
      const res = await apiFetch('/api/clinic-settings/record-backup', { method: 'POST' });
      const data = await res.json();
      if (data?.success && data.lastBackupAt) {
        setClinicSettings(prev => {
          const updated = { ...prev, lastBackupAt: data.lastBackupAt };
          localStorage.setItem('opd_clinic_settings', JSON.stringify(updated));
          return updated;
        });
      }
    } catch (err) {
      console.warn('Failed to persist backup timestamp:', err);
    }
  }, []);

  const handleUpdatePrefix = (newPrefix: string) => {
    const sanitized = newPrefix.trim().replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (sanitized) {
      setPatientIdPrefix(sanitized);
      localStorage.setItem('opd_patient_id_prefix', sanitized);
      setClinicSettings(prev => ({ ...prev, patientIdPrefix: sanitized }));
    }
  };

  const handleSaveClinicSettings = (newSettings: ClinicSettings) => {
    setClinicSettings(newSettings);
    localStorage.setItem('opd_clinic_settings', JSON.stringify(newSettings));
    if (newSettings.patientIdPrefix) {
      handleUpdatePrefix(newSettings.patientIdPrefix);
    }
    if (newSettings.insuranceProviders) {
      setInsuranceProviders(newSettings.insuranceProviders);
      localStorage.setItem('opd_insurance_providers', JSON.stringify(newSettings.insuranceProviders));
    }
    if (newSettings.paymentMethods) {
      setPaymentMethods(newSettings.paymentMethods);
      localStorage.setItem('opd_payment_methods', JSON.stringify(newSettings.paymentMethods));
    }
    trackedSync('/api/clinic-settings', {
      method: 'POST',
      body: JSON.stringify(newSettings)
    }, 'save clinic settings');
  };

  const handleSaveLabCatalog = (updatedCatalog: LabCatalogItem[]) => {
    const nextSettings: ClinicSettings = {
      ...clinicSettings,
      customLabTests: updatedCatalog,
    };
    setClinicSettings(nextSettings);
    localStorage.setItem('opd_clinic_settings', JSON.stringify(nextSettings));
    trackedSync('/api/lab-catalog', {
      method: 'POST',
      body: JSON.stringify({ customLabTests: updatedCatalog }),
    }, 'save lab test catalog');
  };

  const handleAddStaffUser = (newUser: Omit<StaffUser, 'id' | 'joinedDate'>) => {
    const maxNum = staffUsers.reduce((max, u) => {
      const m = /^STF-(\d+)$/i.exec(u.id || '');
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0);
    const created: StaffUser = {
      ...newUser,
      id: `STF-${String(maxNum + 1).padStart(3, '0')}`,
      joinedDate: new Date().toISOString().slice(0, 10)
    };
    const { password: _pass, ...safeCreated } = created;
    const updated = [safeCreated, ...staffUsers];
    setStaffUsers(updated);

    // Securely persist to backend with bcrypt hashing
    trackedSync('/api/entity/staff_users', {
      method: 'POST',
      body: JSON.stringify(created)
    }, 'create staff user');
  };

  const handleUpdateStaffUser = (updated: Pick<StaffUser, 'id' | 'name' | 'role' | 'allowedModules'>) => {
    setStaffUsers(prev =>
      prev.map(u =>
        u.id === updated.id
          ? {
              ...u,
              name: updated.name,
              role: updated.role,
              allowedModules: updated.allowedModules,
            }
          : u
      )
    );
    setCurrentUser(prev => {
      if (prev && prev.id === updated.id) {
        return {
          ...prev,
          name: updated.name,
          role: updated.role,
          allowedModules: updated.allowedModules,
        };
      }
      return prev;
    });
    trackedSync('/api/entity/staff_users', {
      method: 'POST',
      body: JSON.stringify({
        id: updated.id,
        name: updated.name,
        role: updated.role,
        allowedModules: updated.allowedModules ?? null,
      })
    }, 'update staff user permissions');
  };

  const handleToggleStaffStatus = (userId: string) => {
    let nextStatus: 'active' | 'inactive' = 'active';
    const updated = staffUsers.map(u => {
      if (u.id === userId) {
        nextStatus = (u.status === 'active' ? 'inactive' : 'active') as 'active' | 'inactive';
        return { ...u, status: nextStatus };
      }
      return u;
    });
    setStaffUsers(updated);

    trackedSync('/api/entity/staff_users', {
      method: 'POST',
      body: JSON.stringify({ id: userId, status: nextStatus })
    }, 'update staff status');
  };

  const handleResetStaffPassword = (userIdOrUsername: string, newPassword: string, fullUser?: StaffUser) => {
    setStaffUsers(prevStaff => {
      let found = false;
      let updated = prevStaff.map(u => {
        if (
          u.id === userIdOrUsername || 
          u.username?.toLowerCase() === userIdOrUsername.toLowerCase() ||
          (fullUser && u.id === fullUser.id)
        ) {
          found = true;
          const { password: _oldPass, ...rest } = u;
          return { ...rest, mustChangePassword: false };
        }
        return u;
      });

      if (!found) {
        if (fullUser) {
          const { password: _oldPass, ...safeFullUser } = fullUser;
          updated = [{ ...safeFullUser, mustChangePassword: false }, ...prevStaff];
        } else {
          const newAdmin: StaffUser = {
            id: userIdOrUsername.startsWith('STF-') ? userIdOrUsername : 'STF-001',
            name: 'System Administrator',
            username: userIdOrUsername,
            email: '',
            phone: '',
            role: 'admin',
            department: 'Administration & Management',
            status: 'active',
            joinedDate: new Date().toISOString().slice(0, 10),
            mustChangePassword: false
          };
          updated = [newAdmin, ...prevStaff];
        }
      }

      return updated;
    });

    apiFetch('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ userId: userIdOrUsername, newPassword })
    }).then(res => {
      if (res.status === 404 && fullUser) {
        return apiFetch('/api/entity/staff_users', {
          method: 'POST',
          body: JSON.stringify({ ...fullUser, password: newPassword, mustChangePassword: false })
        });
      }
    }).catch(err => console.warn('Backend password change sync error:', err));

    setCurrentUser(prevUser => {
      if (
        prevUser && (
          prevUser.id === userIdOrUsername || 
          prevUser.username?.toLowerCase() === userIdOrUsername.toLowerCase() ||
          (fullUser && prevUser.id === fullUser.id)
        )
      ) {
        const { password, ...safeUser } = { ...prevUser, mustChangePassword: false };
        return safeUser;
      }
      return prevUser;
    });
  };

  const handleUpdateSymptomsList = (newList: string[]) => {
    setSymptomsList(newList);
    const nextSettings: ClinicSettings = { ...clinicSettings, symptomsList: newList };
    setClinicSettings(nextSettings);
    trackedSync('/api/clinic-settings', {
      method: 'POST',
      body: JSON.stringify({ symptomsList: newList }),
    }, 'save symptoms catalog');
  };

  const handleUpdateDiagnosesList = (newList: string[]) => {
    setDiagnosesList(newList);
    const nextSettings: ClinicSettings = { ...clinicSettings, diagnosesList: newList };
    setClinicSettings(nextSettings);
    trackedSync('/api/clinic-settings', {
      method: 'POST',
      body: JSON.stringify({ diagnosesList: newList }),
    }, 'save diagnoses catalog');
  };

  // --- Initial PostgreSQL Database Sync (Authenticated & RLS-Scoped) ---
  const syncFromPostgres = useCallback(async () => {
    setIsSyncingFromPostgres(true);
    try {
      const res = await apiFetch('/api/sync-all');
      if (!res.ok) {
        if (res.status !== 401) {
          toast.error('Failed loading latest clinic records from PostgreSQL.');
        }
        return;
      }
      const data = await res.json();
      if (data.clinicSettings && data.clinicSettings.clinicName && data.clinicSettings.clinicName.trim().length > 0) {
        const normalizedSettings: ClinicSettings = {
          ...data.clinicSettings,
          defaultConsultationFee:
            data.clinicSettings.defaultConsultationFee !== null && data.clinicSettings.defaultConsultationFee !== undefined
              ? Number(data.clinicSettings.defaultConsultationFee)
              : undefined,
          defaultRegistrationFee:
            data.clinicSettings.defaultRegistrationFee !== null && data.clinicSettings.defaultRegistrationFee !== undefined
              ? Number(data.clinicSettings.defaultRegistrationFee)
              : undefined,
          defaultArtAccessFee:
            data.clinicSettings.defaultArtAccessFee !== null && data.clinicSettings.defaultArtAccessFee !== undefined
              ? Number(data.clinicSettings.defaultArtAccessFee)
              : undefined,
          isConfigured: true,
        };
        setClinicSettings(normalizedSettings);
        setIsClinicConfigured(true);
        localStorage.setItem('opd_clinic_configured', 'true');
        if (normalizedSettings.patientIdPrefix) {
          setPatientIdPrefix(normalizedSettings.patientIdPrefix);
        }
        if (normalizedSettings.paymentMethods) {
          setPaymentMethods(normalizedSettings.paymentMethods);
        }
        if (normalizedSettings.insuranceProviders) {
          setInsuranceProviders(normalizedSettings.insuranceProviders);
        }
        if (Array.isArray(normalizedSettings.symptomsList)) {
          setSymptomsList(normalizedSettings.symptomsList);
        }
        if (Array.isArray(normalizedSettings.diagnosesList)) {
          setDiagnosesList(normalizedSettings.diagnosesList);
        }
      } else {
        setIsClinicConfigured(false);
        localStorage.removeItem('opd_clinic_configured');
      }
      if (Array.isArray(data.patients)) setPatients(data.patients);
      if (Array.isArray(data.encounters)) setEncounters(data.encounters);
      if (Array.isArray(data.vitals)) setVitals(data.vitals);
      if (Array.isArray(data.consultations)) {
        setConsultations(data.consultations.map((c: any) => ({ ...c, price: Number(c.price) || 0 })));
      }
      if (Array.isArray(data.labTests)) {
        setLabTests(data.labTests.map((t: any) => ({ ...t, price: Number(t.price) || 0 })));
      }
      if (Array.isArray(data.prescriptions)) {
        setPrescriptions(data.prescriptions.map((p: any) => ({ ...p, price: Number(p.price) || 0 })));
      }
      if (Array.isArray(data.inventory)) {
        const normalizedInv = data.inventory.map((i: any) => ({
          ...i,
          unitPrice: Number(i.unitPrice) || 0,
          costPrice: Number(i.costPrice) || 0,
        }));
        setInventory(sanitizeInventoryList(normalizedInv));
      }
      if (Array.isArray(data.transfers)) setTransfers(data.transfers);
      if (Array.isArray(data.invoices)) {
        const normalizedInvoices: Invoice[] = data.invoices.map((raw: any) => ({
          ...raw,
          totalAmount: Number(raw.totalAmount) || 0,
          paidAmount: Number(raw.paidAmount) || 0,
          discountAmount: Number(raw.discountAmount) || 0,
          insuranceClaimAmount: Number(raw.insuranceClaimAmount) || 0,
          patientCopayAmount: Number(raw.patientCopayAmount) || 0,
          copayPaidAmount: Number(raw.copayPaidAmount) || 0,
          claimSettledAmount: raw.claimSettledAmount !== null && raw.claimSettledAmount !== undefined
            ? Number(raw.claimSettledAmount) || 0
            : undefined,
          claimReferenceNumber: raw.claimReferenceNumber || raw.claimReference || undefined,
          claimBatchId: raw.claimBatchId || raw.claimBatchReference || undefined,
        }));
        setInvoices(normalizedInvoices);
      }
      if (Array.isArray(data.cashierShifts)) {
        const normalizedShifts: CashierShift[] = data.cashierShifts.map((raw: any) => ({
          ...raw,
          openingFloat: Number(raw.openingFloat) || 0,
          expectedCash: Number(raw.expectedCash) || 0,
          countedCash: raw.countedCash !== null && raw.countedCash !== undefined ? Number(raw.countedCash) || 0 : undefined,
          variance: raw.variance !== null && raw.variance !== undefined ? Number(raw.variance) || 0 : undefined,
          cashSalesTotal: Number(raw.cashSalesTotal) || 0,
          mobileMoneyTotal: Number(raw.mobileMoneyTotal) || 0,
          cardTotal: Number(raw.cardTotal) || 0,
          insuranceTotal: Number(raw.insuranceTotal) || 0,
          otherTotal: Number(raw.otherTotal) || 0,
          paymentsCount: Number(raw.paymentsCount) || 0,
        }));
        setCashierShifts(normalizedShifts);
      }
      if (Array.isArray(data.transactions)) {
        setTransactions(data.transactions.map((t: any) => ({ ...t, amount: Number(t.amount) || 0 })));
      }
      if (Array.isArray(data.staffMembers)) {
        setStaffMembers(data.staffMembers.map((s: any) => ({ ...s, baseRate: Number(s.baseRate) || 0 })));
      }
      if (Array.isArray(data.recurringExpenses)) {
        setRecurringExpenses(data.recurringExpenses.map((r: any) => ({ ...r, estimatedAmount: Number(r.estimatedAmount) || 0 })));
      }
      if (Array.isArray(data.vendors)) setVendors(data.vendors);
      if (Array.isArray(data.vendorQuotes)) {
        setVendorQuotes(data.vendorQuotes.map((q: any) => ({ ...q, pricePerUnit: Number(q.pricePerUnit) || 0 })));
      }
      if (Array.isArray(data.lpos)) {
        setLpos(data.lpos.map((l: any) => ({ ...l, totalAmount: Number(l.totalAmount) || 0 })));
      }
      if (Array.isArray(data.stocktakes)) {
        setStocktakes(
          data.stocktakes.map((st: any) => ({
            ...st,
            costPrice: Number(st.costPrice) || 0,
            varianceValue: Number(st.varianceValue) || 0,
          }))
        );
      }
      if (Array.isArray(data.artClients)) setArtClients(data.artClients);
      if (Array.isArray(data.artVisits)) {
        setArtVisits(
          data.artVisits.map((v: any) => ({
            ...v,
            feeCharged: v.feeCharged !== null && v.feeCharged !== undefined ? Number(v.feeCharged) : undefined,
            billingAmount: v.billingAmount !== null && v.billingAmount !== undefined ? Number(v.billingAmount) : undefined,
          }))
        );
      }
      if (Array.isArray(data.fpClients)) setFpClients(data.fpClients);
      if (Array.isArray(data.fpVisits)) {
        setFpVisits(
          data.fpVisits.map((v: any) => ({
            ...v,
            feeCharged: v.feeCharged !== null && v.feeCharged !== undefined ? Number(v.feeCharged) : undefined,
            billingAmount: v.billingAmount !== null && v.billingAmount !== undefined ? Number(v.billingAmount) : undefined,
          }))
        );
      }
      if (Array.isArray(data.departmentMessages)) setDepartmentMessages(data.departmentMessages);
      if (Array.isArray(data.broadcastAnnouncements)) setAnnouncements(data.broadcastAnnouncements);
      if (Array.isArray(data.staffUsers) && data.staffUsers.length > 0) {
        setStaffUsers(data.staffUsers);
      }
    } catch (e) {
      console.warn('Could not sync initial state from PostgreSQL:', e);
      toast.warning('Unable to reach database server. Working with local session state.');
    } finally {
      setIsSyncingFromPostgres(false);
    }
  }, []);

  // Pre-login public branding bootstrap + existing session validation
  useEffect(() => {
    const bootstrapApp = async () => {
      try {
        try {
          const res = await fetch('/api/clinic-settings', { credentials: 'same-origin' });
          if (res.ok) {
            const settingsData = await res.json();
            if (settingsData && settingsData.clinicName && settingsData.clinicName.trim().length > 0) {
              setClinicSettings(prev => ({ ...prev, ...settingsData, isConfigured: true }));
              setIsClinicConfigured(true);
              localStorage.setItem('opd_clinic_configured', 'true');
              if (settingsData.patientIdPrefix) {
                setPatientIdPrefix(settingsData.patientIdPrefix);
              }
            } else {
              setIsClinicConfigured(false);
              localStorage.removeItem('opd_clinic_configured');
            }
          }
        } catch (e) {
          console.warn('Could not load clinic branding:', e);
        }

        await auth.authStateReady();
        const sessToken = await getActiveBearerToken();
        const sessHeaders: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
        if (sessToken) sessHeaders.Authorization = `Bearer ${sessToken}`;
        const sessRes = await fetch('/api/auth/session', {
          credentials: 'same-origin',
          headers: sessHeaders,
        });
        if (sessRes.ok) {
          const sessData = await sessRes.json();
          if (sessData.success && sessData.user) {
            setIsSyncingFromPostgres(true);
            setCurrentUser(sessData.user);
            setCurrentRole(sessData.user.role);
            if (sessData.idleTimeoutMs) setIdleTimeoutMs(sessData.idleTimeoutMs);
          }
        }
      } catch (e) {
        console.warn('Could not restore the existing session:', e);
      } finally {
        setIsAuthInitializing(false);
      }
    };
    bootstrapApp();
  }, []);

  // Sync full RLS-scoped data whenever a user signs in
  useEffect(() => {
    if (currentUser) {
      syncFromPostgres();
    }
  }, [currentUser?.id, syncFromPostgres]);

  // --- Synchronization & Side-Effects ---
  useEffect(() => {
    if (!currentUser) return;
    const entries: Array<[string, unknown]> = [
      ['opd_patients', patients],
      ['opd_encounters', encounters],
      ['opd_symptoms_list', symptomsList],
      ['opd_diagnoses_list', diagnosesList],
      ['opd_vitals', vitals],
      ['opd_consultations', consultations],
      ['opd_lab_tests', labTests],
      ['opd_prescriptions', prescriptions],
      ['opd_inventory', inventory],
      ['opd_transfers', transfers],
      ['opd_invoices', invoices],
      ['opd_transactions', transactions],
      ['opd_consultation_drafts', consultationDrafts],
      ['opd_clinic_settings', clinicSettings],
      ['opd_vendors', vendors],
      ['opd_vendor_quotes', vendorQuotes],
      ['opd_lpos', lpos],
      ['opd_staff_members', staffMembers],
      ['opd_recurring_expenses', recurringExpenses],
      ['opd_art_clients', artClients],
      ['opd_art_visits', artVisits],
      ['opd_fp_clients', fpClients],
      ['opd_fp_visits', fpVisits],
      ['opd_cashier_shifts', cashierShifts],
      ['opd_stocktakes', stocktakes],
    ];
    for (const [key, val] of entries) {
      localStorage.setItem(key, JSON.stringify(val));
    }
  }, [
    currentUser,
    patients, encounters, symptomsList, diagnosesList, vitals, consultations,
    labTests, prescriptions, inventory, transfers, invoices, transactions,
    consultationDrafts, clinicSettings, vendors, vendorQuotes, lpos, stocktakes,
    staffMembers, recurringExpenses, artClients, artVisits, fpClients, fpVisits,
    cashierShifts,
  ]);

  useEffect(() => {
    if (!currentUser) return;
    localStorage.setItem('opd_department_messages', JSON.stringify(departmentMessages));
  }, [currentUser, departmentMessages]);

  useEffect(() => {
    if (!currentUser) return;
    localStorage.setItem('opd_announcements', JSON.stringify(announcements));
  }, [currentUser, announcements]);

  // Handlers for Staff Payroll & Recurring Expenses
  const handleAddStaffMember = (newStaff: Omit<StaffMember, 'id'>) => {
    const maxNum = staffMembers.reduce((max, s) => {
      const m = /^STF-(\d+)$/i.exec(s.id || '');
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, staffMembers.length);
    const nextId = `STF-${String(maxNum + 1).padStart(3, '0')}`;
    const created: StaffMember = { ...newStaff, id: nextId };
    setStaffMembers(prev => [...prev, created]);
    trackedSync('/api/entity/staff_members', {
      method: 'POST',
      body: JSON.stringify(created)
    }, 'save staff member');
  };

  const handleUpdateStaffMember = (updatedStaff: StaffMember) => {
    setStaffMembers(prev => prev.map(s => s.id === updatedStaff.id ? updatedStaff : s));
    trackedSync('/api/entity/staff_members', {
      method: 'POST',
      body: JSON.stringify(updatedStaff)
    }, 'update staff member');
  };

  const handleAddRecurringExpense = (newExp: Omit<RecurringExpense, 'id'>) => {
    const maxNum = recurringExpenses.reduce((max, r) => {
      const m = /^REC-(\d+)$/i.exec(r.id || '');
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, recurringExpenses.length);
    const nextId = `REC-${String(maxNum + 1).padStart(3, '0')}`;
    const created: RecurringExpense = { ...newExp, id: nextId };
    setRecurringExpenses(prev => [...prev, created]);
    trackedSync('/api/entity/recurring_expenses', {
      method: 'POST',
      body: JSON.stringify(created)
    }, 'save recurring expense');
  };

  const handleUpdateRecurringExpense = (updatedExp: RecurringExpense) => {
    setRecurringExpenses(prev => prev.map(r => r.id === updatedExp.id ? updatedExp : r));
    trackedSync('/api/entity/recurring_expenses', {
      method: 'POST',
      body: JSON.stringify(updatedExp)
    }, 'update recurring expense');
  };

  const handleDeleteRecurringExpense = (id: string) => {
    setRecurringExpenses(prev => prev.filter(r => r.id !== id));
    trackedSync(`/api/entity/recurring_expenses/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    }, 'delete recurring expense');
  };

  // Handlers for Cashier Shifts
  const handleOpenCashierShift = (openingFloat: number, notes?: string) => {
    const nowIso = new Date().toISOString();
    const newShift: CashierShift = {
      id: `SHF-${Date.now()}`,
      cashierId: currentUser?.id || 'CASHIER-1',
      cashierName: displayStaffName(currentUser?.name),
      openedAt: nowIso,
      openingFloat: Number(openingFloat) || 0,
      expectedCash: Number(openingFloat) || 0,
      cashSalesTotal: 0,
      mobileMoneyTotal: 0,
      cardTotal: 0,
      insuranceTotal: 0,
      otherTotal: 0,
      paymentsCount: 0,
      status: 'open',
      notes: notes?.trim() || undefined,
    };
    setCashierShifts(prev => [newShift, ...prev]);
    trackedSync('/api/entity/cashier_shifts', {
      method: 'POST',
      body: JSON.stringify(newShift)
    }, 'open cashier shift');
  };

  const handleCloseCashierShift = (
    shiftId: string,
    reconciliation: {
      countedCash: number;
      expectedCash: number;
      cashSalesTotal: number;
      mobileMoneyTotal: number;
      cardTotal: number;
      insuranceTotal: number;
      otherTotal: number;
      paymentsCount: number;
      notes?: string;
    }
  ) => {
    const target = cashierShifts.find(s => s.id === shiftId);
    if (!target) return;
    const closedAt = new Date().toISOString();
    const variance = Number(reconciliation.countedCash) - Number(reconciliation.expectedCash);
    const updatedShift: CashierShift = {
      ...target,
      closedAt,
      expectedCash: Number(reconciliation.expectedCash),
      countedCash: Number(reconciliation.countedCash),
      variance,
      cashSalesTotal: Number(reconciliation.cashSalesTotal),
      mobileMoneyTotal: Number(reconciliation.mobileMoneyTotal),
      cardTotal: Number(reconciliation.cardTotal),
      insuranceTotal: Number(reconciliation.insuranceTotal),
      otherTotal: Number(reconciliation.otherTotal),
      paymentsCount: Number(reconciliation.paymentsCount),
      status: 'closed',
      notes: reconciliation.notes?.trim() || target.notes,
    };
    setCashierShifts(prev => prev.map(s => s.id === shiftId ? updatedShift : s));
    trackedSync('/api/entity/cashier_shifts', {
      method: 'POST',
      body: JSON.stringify(updatedShift)
    }, 'close cashier shift');
  };

  const handleAddVendor = (newVendor: Omit<Vendor, 'id'>): Vendor => {
    let maxNum = vendors.length;
    vendors.forEach(v => {
      const m = v.id.match(/^VEN-(\d+)$/);
      if (m) {
        const parsed = parseInt(m[1], 10);
        if (!isNaN(parsed) && parsed > maxNum) maxNum = parsed;
      }
    });
    const nextId = `VEN-${String(maxNum + 1).padStart(3, '0')}`;
    const vendor: Vendor = { id: nextId, ...newVendor };
    setVendors(prev => [...prev, vendor]);
    trackedSync('/api/entity/vendors', {
      method: 'POST',
      body: JSON.stringify(vendor)
    }, 'save vendor');
    return vendor;
  };

  const handleUpdateVendor = (updatedVendor: Vendor) => {
    setVendors(prev => prev.map(v => v.id === updatedVendor.id ? updatedVendor : v));
    trackedSync('/api/entity/vendors', {
      method: 'POST',
      body: JSON.stringify(updatedVendor)
    }, 'update vendor');
  };

  const handleUpdateVendorQuote = (quote: VendorPriceQuote) => {
    const quoteWithId: VendorPriceQuote = {
      ...quote,
      id: quote.id || `${quote.vendorId}__${quote.itemId}`
    };
    setVendorQuotes(prev => {
      const filtered = prev.filter(q => !(q.vendorId === quoteWithId.vendorId && q.itemId === quoteWithId.itemId));
      return [...filtered, quoteWithId];
    });
    trackedSync('/api/entity/vendor_quotes', {
      method: 'POST',
      body: JSON.stringify(quoteWithId)
    }, 'save vendor quote');
  };

  const handleRemoveVendorQuote = (vendorId: string, itemId: string) => {
    const existing = vendorQuotes.find(q => q.vendorId === vendorId && q.itemId === itemId);
    const quoteId = existing?.id || `${vendorId}__${itemId}`;
    setVendorQuotes(prev => prev.filter(q => !(q.vendorId === vendorId && q.itemId === itemId)));
    trackedSync(`/api/entity/vendor_quotes/${encodeURIComponent(quoteId)}`, {
      method: 'DELETE'
    }, 'delete vendor quote');
  };

  const handleCreateLPOs = (newLpos: LocalPurchaseOrder[]) => {
    setLpos(prev => [...newLpos, ...prev]);
    newLpos.forEach(lpo => {
      trackedSync('/api/entity/local_purchase_orders', {
        method: 'POST',
        body: JSON.stringify(lpo)
      }, 'save purchase order');
    });
  };

  const handleUpdateLPOStatus = (lpoId: string, newStatus: 'issued' | 'received' | 'cancelled') => {
    const targetLpo = lpos.find(l => l.id === lpoId);
    if (!targetLpo) return;

    const previousStatus = targetLpo.status;
    const receivedAt = newStatus === 'received' ? new Date().toISOString() : targetLpo.receivedAt;
    const updatedLpo: LocalPurchaseOrder = {
      ...targetLpo,
      status: newStatus,
      receivedAt
    };

    setLpos(prev => prev.map(l => l.id === lpoId ? updatedLpo : l));
    trackedSync('/api/entity/local_purchase_orders', {
      method: 'POST',
      body: JSON.stringify(updatedLpo)
    }, 'update purchase order');

    // Auto-restock bulk stock when received
    if (newStatus === 'received' && previousStatus !== 'received') {
      setInventory(prevInv => {
        return prevInv.map(invItem => {
          const lpoItem = targetLpo.items.find(i => i.itemId === invItem.id);
          if (lpoItem) {
            const updatedInv: InventoryItem = {
              ...invItem,
              bulkStock: invItem.bulkStock + lpoItem.requestedQty
            };
            syncInventoryItemToDb(updatedInv);
            return updatedInv;
          }
          return invItem;
        });
      });

      // Record financial expense
      const expenseTrans: FinancialTransaction = {
        id: `TX-${Date.now()}`,
        type: 'expense',
        category: 'supplies',
        amount: targetLpo.totalAmount,
        description: `LPO Delivery Fulfilled (${targetLpo.lpoNumber}) - ${targetLpo.vendorName}`,
        date: new Date().toISOString()
      };
      setTransactions(prev => [expenseTrans, ...prev]);
      trackedSync('/api/entity/financial_transactions', {
        method: 'POST',
        body: JSON.stringify(expenseTrans)
      }, 'record LPO expense');
    }
  };


  const handleSaveConsultationDraft = (draft: ConsultationDraft) => {
    setConsultationDrafts(prev => {
      const filtered = prev.filter(d => d.patientId !== draft.patientId);
      return [...filtered, draft];
    });
  };

  const handleClearConsultationDraft = (patientId: string) => {
    setConsultationDrafts(prev => prev.filter(d => d.patientId !== patientId));
  };

  const handleSendToLab = (patientId: string, draft: ConsultationDraft, newlyOrderedLabs: { name: string; price: number }[]) => {
    // 1. Save Consultation Draft
    setConsultationDrafts(prev => {
      const filtered = prev.filter(d => d.patientId !== patientId);
      return [...filtered, draft];
    });

    // 2. Add Lab Orders safely
    let shouldHoldAtBilling = false;
    if (newlyOrderedLabs.length > 0) {
      const timestamp = new Date().toISOString();
      const nowMs = Date.now();
      const patient = patients.find(p => p.id === patientId);
      const provider = insuranceProviders.find(p => p.id === patient?.insuranceProviderId);

      let currentLength = labTests.length;
      const newOrders: LabTest[] = [];
      const newLabFeeItems: InvoiceItem[] = [];

      newlyOrderedLabs.forEach((test, idx) => {
        currentLength++;
        const nextId = `L-${String(currentLength).padStart(3, '0')}`;

        const params = resolveLabTestParameters(test.name, clinicSettings.customLabTests);

        const resolvedLabPrice = resolveItemTariffPrice(test.price, test.name, provider).price;

        newOrders.push({
          id: nextId,
          patientId,
          testName: test.name,
          status: 'ordered',
          orderedAt: timestamp,
          parameters: params,
          orderedBy: displayStaffName(currentUser?.name),
          price: resolvedLabPrice
        });

        newLabFeeItems.push({
          id: `ITEM-${nowMs}-${nextId}-${idx}`,
          description: `${test.name} Laboratory Test Fee`,
          type: 'lab',
          price: resolvedLabPrice,
          qty: 1
        });
      });

      setLabTests(prev => [...prev, ...newOrders]);
      newOrders.forEach(order => {
        trackedSync('/api/entity/lab_tests', {
          method: 'POST',
          body: JSON.stringify(order)
        }, 'save lab order');
      });

      const activeEncounter = [...encounters]
        .filter(enc => enc.patientId === patientId && enc.status !== 'completed' && enc.status !== 'discharged')
        .sort((a, b) => Date.parse(b.checkInTime) - Date.parse(a.checkInTime))[0];
      const effectiveModel = getEffectiveBillingModel(activeEncounter, clinicSettings);
      const allowInsuredBypass = clinicSettings.allowInsuredBypassUpfrontPayment !== false;

      const extraPrice = newOrders.reduce((sum, o) => sum + o.price, 0);

      if (effectiveModel === 'per_service') {
        const split = calculateCopayAndClaim(extraPrice, provider);
        const createdInv: Invoice = {
          id: `INV-LAB-${nowMs.toString().slice(-6)}`,
          patientId,
          patientName: patient?.name || '',
          department: 'opd',
          encounterId: activeEncounter?.id,
          billingStage: 'lab',
          items: newLabFeeItems,
          totalAmount: extraPrice,
          paidAmount: 0,
          status: extraPrice > 0 ? 'unpaid' : 'paid',
          createdAt: timestamp,
          insuranceProviderId: patient?.insuranceProviderId,
          insuranceProviderName: provider?.name,
          insurancePolicyNumber: patient?.insurancePolicyNumber,
          insuranceClaimAmount: split.claimAmount,
          patientCopayAmount: split.copayAmount,
          claimStatus: split.isCovered ? 'pending' : 'not_applicable'
        };
        if (patient) {
          setInvoices(prev => [createdInv, ...prev]);
          trackedSync('/api/entity/invoices', {
            method: 'POST',
            body: JSON.stringify(createdInv)
          }, 'save lab invoice');
          const bypass = allowInsuredBypass && isInsuredInvoice(createdInv);
          shouldHoldAtBilling = extraPrice > 0 && !bypass;
        }
      } else {
        const existingActiveInv = invoices.find(inv =>
          inv.patientId === patientId &&
          (inv.status === 'unpaid' || inv.status === 'partial') &&
          (!activeEncounter || !inv.encounterId || inv.encounterId === activeEncounter.id)
        );
        if (existingActiveInv) {
          const existingIds = new Set(existingActiveInv.items.map(i => i.id));
          const filteredNewItems = newLabFeeItems.filter(i => !existingIds.has(i.id));
          if (filteredNewItems.length > 0) {
            const updatedTotal = existingActiveInv.totalAmount + extraPrice;
            const split = calculateCopayAndClaim(updatedTotal, provider);
            const updatedInv: Invoice = {
              ...existingActiveInv,
              encounterId: existingActiveInv.encounterId || activeEncounter?.id,
              billingStage: existingActiveInv.billingStage || 'consolidated',
              items: [...existingActiveInv.items, ...filteredNewItems],
              totalAmount: updatedTotal,
              insuranceClaimAmount: split.claimAmount,
              patientCopayAmount: split.copayAmount
            };
            setInvoices(prevInvoices => prevInvoices.map(inv => inv.id === existingActiveInv.id ? updatedInv : inv));
            trackedSync('/api/entity/invoices', {
              method: 'POST',
              body: JSON.stringify(updatedInv)
            }, 'update invoice with labs');
          }
        } else if (patient) {
          const split = calculateCopayAndClaim(extraPrice, provider);
          const createdInv: Invoice = {
            id: `INV-${nowMs.toString().slice(-6)}`,
            patientId,
            patientName: patient.name,
            department: 'opd',
            encounterId: activeEncounter?.id,
            billingStage: 'consolidated',
            items: newLabFeeItems,
            totalAmount: extraPrice,
            paidAmount: 0,
            status: extraPrice > 0 ? 'unpaid' : 'paid',
            createdAt: timestamp,
            insuranceProviderId: patient.insuranceProviderId,
            insuranceProviderName: provider?.name,
            insurancePolicyNumber: patient.insurancePolicyNumber,
            insuranceClaimAmount: split.claimAmount,
            patientCopayAmount: split.copayAmount,
            claimStatus: split.isCovered ? 'pending' : 'not_applicable'
          };
          setInvoices(prev => [createdInv, ...prev]);
          trackedSync('/api/entity/invoices', {
            method: 'POST',
            body: JSON.stringify(createdInv)
          }, 'save lab invoice');
        }
      }
    }

    // 3. Set patient's status to 'waiting_billing' (per-service unpaid) or 'waiting_lab'
    const nextStatus: Patient['status'] = shouldHoldAtBilling ? 'waiting_billing' : 'waiting_lab';
    const existingPatient = patients.find(p => p.id === patientId);
    setPatients(prev => 
      prev.map(p => p.id === patientId ? { ...p, status: nextStatus } : p)
    );
    if (existingPatient) {
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify({ ...existingPatient, status: nextStatus })
      }, 'update patient lab queue status');
    }
  };

  // Reset clinic to clean slate & trigger onboarding wizard (requires authenticated admin password)
  const handleResetClinic = () => {
    setResetAdminPassword('');
    setResetConfirmError('');
    setIsResetModalOpen(true);
  };

  const executeFactoryReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetConfirmError('');
    if (!resetAdminPassword.trim()) {
      setResetConfirmError('Please enter your administrator password to confirm.');
      return;
    }

    setIsResettingClinic(true);
    try {
      const res = await apiFetch('/api/reset-all', {
        method: 'POST',
        body: JSON.stringify({
          confirmKey: 'CONFIRM_RESET_ALL_DATA',
          adminPassword: resetAdminPassword.trim()
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setIsResettingClinic(false);
        setResetConfirmError(data.error || 'Factory reset authorization failed.');
        return;
      }
    } catch {
      setIsResettingClinic(false);
      setResetConfirmError('Unable to reach server to execute factory reset.');
      return;
    }

    setIsResettingClinic(false);
    setIsResetModalOpen(false);
    clearAuthToken();
    localStorage.clear();
    setPatients([]);
    setEncounters([]);
    setVitals([]);
    setConsultations([]);
    setLabTests([]);
    setPrescriptions([]);
    setInventory([]);
    setTransfers([]);
    setInvoices([]);
    setCashierShifts([]);
    setTransactions([]);
    setStaffMembers([]);
    setRecurringExpenses([]);
    setVendors([]);
    setVendorQuotes([]);
    setLpos([]);
    setStocktakes([]);
    setArtClients([]);
    setArtVisits([]);
    setFpClients([]);
    setFpVisits([]);
    setDepartmentMessages([]);
    setAnnouncements([]);
    setClinicSettings({
      clinicName: '',
      currency: 'MWK',
      patientIdPrefix: 'P',
      isConfigured: false
    });
    setStaffUsers([]);
    setCurrentUser(null);
    setIsClinicConfigured(false);
  };

  // --- ART & Family Planning Handlers ---
  const handleAddArtClient = (newClient: Omit<ArtClient, 'id'>) => {
    const nextNum = artClients.length + 1;
    const nowMs = Date.now();
    const client: ArtClient = {
      ...newClient,
      id: `ART-C-${String(nextNum).padStart(3, '0')}`
    };
    setArtClients(prev => [client, ...prev]);
    trackedSync('/api/entity/art_clients', {
      method: 'POST',
      body: JSON.stringify(client)
    }, 'save ART client');

    // Check if patient exists in master patients list; if not, add them
    const patId = newClient.patientId || `P-${nowMs.toString().slice(-4)}`;
    const existingPatient = patients.find(p => p.id === patId || p.name.toLowerCase() === newClient.patientName.toLowerCase());
    if (!existingPatient) {
      const newPat: Patient = {
        id: patId,
        name: newClient.patientName,
        age: newClient.age,
        gender: newClient.gender === 'Female' ? 'Female' : 'Male',
        phone: newClient.phone || '',
        address: newClient.address || '',
        registeredAt: newClient.enrolledDate || new Date().toISOString(),
        status: 'waiting_pharmacy',
        dob: newClient.dateOfBirth,
        nextOfKinName: newClient.nextOfKinName,
        nextOfKinPhone: newClient.nextOfKinPhone,
        insuranceProviderId: 'INS-CASH'
      };
      setPatients(prev => [...prev, newPat]);
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify(newPat)
      }, 'save ART patient');
    } else {
      const updatedPat = { ...existingPatient, status: 'waiting_pharmacy' as const };
      setPatients(prev => prev.map(p => p.id === existingPatient.id ? updatedPat : p));
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify(updatedPat)
      }, 'update ART patient status');
    }

    // Automatically create starter ART Prescription for the pharmacy
    const artRxId = `RX-ART-${nowMs.toString().slice(-4)}`;
    const rCode = (newClient.regimenCode || '15A').toUpperCase();
    const isEfv = rCode.includes('5A') || rCode.includes('EFV');
    const isAtv = rCode.includes('11A') || rCode.includes('ATV');

    // Look up matching ARV in inventory
    const matchedArv = inventory.find(i => 
      i.category === 'Antiretroviral' && (
        i.id === newClient.regimenCode ||
        (i.code && i.code.toUpperCase() === rCode) ||
        i.name.toLowerCase() === (newClient.currentRegimen || '').toLowerCase()
      )
    );

    const starterMed: PrescriptionItem = {
      drugId: matchedArv ? matchedArv.id : (isEfv ? 'M-ART-002' : isAtv ? 'M-ART-004' : 'M-ART-001'),
      drugName: matchedArv ? matchedArv.name : (isEfv 
        ? 'TDF + 3TC + EFV (Tenofovir + Lamivudine + Efavirenz 300/300/600mg)' 
        : isAtv 
        ? 'TDF + 3TC + ATV/r (Tenofovir + Lamivudine + Atazanavir/ritonavir)' 
        : (newClient.currentRegimen || 'TLD (Tenofovir + Lamivudine + Dolutegravir 300/300/50mg)')),
      dosage: matchedArv?.dosageForm ? `1 ${matchedArv.dosageForm}` : '1 Tab',
      frequency: 'Once Daily at bedtime (OD nocte)',
      duration: '30 Days (1 Month Starter Pack)',
      qtyPrescribed: matchedArv?.unitsPerPack || 30,
      qtyDispensed: 0
    };

    const artPrescription: Prescription = {
      id: artRxId,
      patientId: existingPatient ? existingPatient.id : patId,
      patientName: newClient.patientName,
      department: 'art',
      regimenCode: matchedArv?.code || newClient.regimenCode || '15A',
      medications: [starterMed],
      prescribedAt: new Date().toISOString(),
      status: 'pending',
      prescribedBy: displayStaffName(currentUser?.name),
      price: 0,
      instructions: 'Take 1 tablet every evening at bedtime. Ensure uninterrupted adherence and report any adverse drug reactions.'
    };
    setPrescriptions(prev => [artPrescription, ...prev]);
    trackedSync('/api/entity/prescriptions', {
      method: 'POST',
      body: JSON.stringify(artPrescription)
    }, 'save ART prescription');
    const artPrescriptionInvoice: Invoice = {
      id: `INV-${artRxId}`,
      patientId: existingPatient ? existingPatient.id : patId,
      patientName: newClient.patientName,
      department: 'art',
      items: artPrescription.medications.map((med, index) => ({
        id: `ITEM-${artRxId}-${index}`,
        description: `${med.drugName} - ${med.qtyPrescribed} units (ART program supply)`,
        type: 'pharmacy',
        price: 0,
        qty: med.qtyPrescribed,
        prescriptionId: artRxId,
        prescriptionItemIndex: index
      })),
      totalAmount: 0,
      paidAmount: 0,
      status: 'paid',
      createdAt: artPrescription.prescribedAt,
      insuranceProviderId: 'INS-CASH',
      claimStatus: 'not_applicable'
    };
    setInvoices(prev => [artPrescriptionInvoice, ...prev]);
    trackedSync('/api/entity/invoices', {
      method: 'POST',
      body: JSON.stringify(artPrescriptionInvoice)
    }, 'record zero-charge ART prescription');
  };

  const handleUpdateArtClient = (updatedClient: ArtClient) => {
    setArtClients(prev => prev.map(c => c.id === updatedClient.id ? updatedClient : c));
    trackedSync('/api/entity/art_clients', {
      method: 'POST',
      body: JSON.stringify(updatedClient)
    }, 'update ART client');
  };

  const handleAddArtVisit = (newVisit: Omit<ArtVisit, 'id'>) => {
    const nextNum = artVisits.length + 1;
    const nowMs = Date.now();
    const timestamp = newVisit.visitDate || new Date().toISOString();
    const fee = getArtAccessFee(clinicSettings, newVisit.paymentStatus);
    const visit: ArtVisit = {
      ...newVisit,
      consultationFee: fee,
      dispensingFee: 0,
      feeCharged: fee,
      billingAmount: fee,
      id: `ART-V-${String(nextNum).padStart(3, '0')}`
    };
    setArtVisits(prev => [visit, ...prev]);
    trackedSync('/api/entity/art_visits', {
      method: 'POST',
      body: JSON.stringify(visit)
    }, 'save ART visit');

    // Also update client's lastRegimen, adherenceRate, currentViralLoad if provided, and nextAppointmentDate
    const existingClient = artClients.find(c => c.id === newVisit.artClientId);
    if (existingClient) {
      const updatedClient: ArtClient = {
        ...existingClient,
        currentRegimen: newVisit.regimenDispensed || existingClient.currentRegimen,
        regimenCode: newVisit.regimenCode || existingClient.regimenCode,
        latestWeightKg: newVisit.weightKg > 0 ? newVisit.weightKg : existingClient.latestWeightKg,
        latestPillsRemaining: newVisit.pillCountRemaining ?? existingClient.latestPillsRemaining,
        latestMissedDoses: newVisit.missedDoses ?? existingClient.latestMissedDoses,
        latestTabletsSupplied: newVisit.tabletsSupplied ?? existingClient.latestTabletsSupplied,
        adherenceRate: newVisit.adherencePercent ?? existingClient.adherenceRate,
        adherenceStatus: newVisit.adherenceCategory ?? existingClient.adherenceStatus,
        latestViralLoad: newVisit.viralLoadResult ?? existingClient.latestViralLoad,
        lastRefillDate: (newVisit.visitDate || '').slice(0, 10),
        monthsOfRefill: newVisit.monthsDispensed ?? Math.max(1, Math.round((newVisit.tabletsSupplied || 30) / 30)),
        nextAppointmentDate: newVisit.nextAppointmentDate || existingClient.nextAppointmentDate,
        status: newVisit.outcome && newVisit.outcome !== 'active' ? newVisit.outcome : 'active'
      };
      setArtClients(prev => prev.map(c => c.id === newVisit.artClientId ? updatedClient : c));
      trackedSync('/api/entity/art_clients', {
        method: 'POST',
        body: JSON.stringify(updatedClient)
      }, 'update ART client summary');
    }

    // Ensure patient is in master patient list
    const patId = newVisit.patientId || `P-${nowMs.toString().slice(-4)}`;
    const existingPatient = patients.find(p => p.id === patId || p.name.toLowerCase() === newVisit.patientName.toLowerCase());

    const isPaid = newVisit.paymentStatus === 'paid';
    const isExempted = newVisit.paymentStatus === 'exempted';
    const isInsurance = newVisit.paymentStatus === 'insurance';
    const isSettled = isPaid || isExempted || fee === 0;

    if (!existingPatient) {
      const newPat: Patient = {
        id: patId,
        name: newVisit.patientName,
        age: 30,
        gender: 'Male',
        phone: '',
        address: '',
        registeredAt: timestamp,
        status: isSettled ? 'waiting_pharmacy' : 'waiting_billing',
        insuranceProviderId: isInsurance ? 'INS-001' : 'INS-CASH'
      };
      setPatients(prev => [...prev, newPat]);
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify(newPat)
      }, 'save ART visit patient');
    } else {
      const nextStatus = isSettled ? ('waiting_pharmacy' as const) : ('waiting_billing' as const);
      const updatedPat = { ...existingPatient, status: nextStatus };
      setPatients(prev => prev.map(p => p.id === existingPatient.id ? updatedPat : p));
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify(updatedPat)
      }, 'update ART patient queue');
    }

    // Create the ART Prescription for Pharmacy Dispensation
    const rCode = (newVisit.regimenCode || '15A').toUpperCase();
    const tabs = newVisit.tabletsSupplied || 90;
    const cptQty = newVisit.cotrimoxazoleQty || (newVisit.cptDispensed ? 90 : 0);
    const invoiceId = `INV-ART-${nowMs.toString().slice(-4)}`;
    const artRxId = `RX-ART-${nowMs.toString().slice(-4)}`;

    const matchedArv = inventory.find(i =>
      i.category === 'Antiretroviral' && (
        i.id === newVisit.regimenCode ||
        (i.code && i.code.toUpperCase() === rCode) ||
        i.name.toLowerCase() === (newVisit.regimenDispensed || '').toLowerCase()
      )
    );

    const artMedications: PrescriptionItem[] = [];
    if (matchedArv) {
      artMedications.push({
        drugId: matchedArv.id,
        drugName: matchedArv.name,
        dosage: matchedArv.dosageForm ? `1 ${matchedArv.dosageForm}` : '1 Tab',
        frequency: 'Once Daily at bedtime (OD nocte)',
        duration: `${Math.max(1, Math.round(tabs / 30))} Months (${tabs} Days)`,
        qtyPrescribed: tabs,
        qtyDispensed: 0
      });
    } else if (rCode.includes('5A') || rCode.includes('EFV')) {
      artMedications.push({
        drugId: 'M-ART-002',
        drugName: 'TDF + 3TC + EFV (Tenofovir + Lamivudine + Efavirenz 300/300/600mg)',
        dosage: '1 Tab',
        frequency: 'Once Daily at bedtime (OD nocte)',
        duration: `${Math.round(tabs / 30)} Months (${tabs} Days)`,
        qtyPrescribed: tabs,
        qtyDispensed: 0
      });
    } else if (rCode.includes('11A') || rCode.includes('ATV')) {
      artMedications.push({
        drugId: 'M-ART-004',
        drugName: 'TDF + 3TC + ATV/r (Tenofovir + Lamivudine + Atazanavir/ritonavir)',
        dosage: '1 Tab',
        frequency: 'Once Daily with food (OD)',
        duration: `${Math.round(tabs / 30)} Months (${tabs} Days)`,
        qtyPrescribed: tabs,
        qtyDispensed: 0
      });
    } else {
      artMedications.push({
        drugId: 'M-ART-001',
        drugName: newVisit.regimenDispensed || 'TLD (Tenofovir + Lamivudine + Dolutegravir 300/300/50mg)',
        dosage: '1 Tab',
        frequency: 'Once Daily at bedtime (OD nocte)',
        duration: `${Math.round(tabs / 30)} Months (${tabs} Days)`,
        qtyPrescribed: tabs,
        qtyDispensed: 0
      });
    }

    if (cptQty > 0) {
      artMedications.push({
        drugId: 'M-ART-003',
        drugName: 'Cotrimoxazole (Septrin) 960mg (CTX Prophylaxis)',
        dosage: '1 Tab',
        frequency: 'Once Daily in morning (OD mane)',
        duration: `${Math.round(cptQty / 30)} Months (${cptQty} Days)`,
        qtyPrescribed: cptQty,
        qtyDispensed: 0
      });
    }

    const artPrescriptionItems: InvoiceItem[] = artMedications.map((med, index) => ({
      id: `ITEM-${artRxId}-${index}`,
      description: `${med.drugName} - ${med.qtyPrescribed} units (ART program supply)`,
      type: 'pharmacy',
      price: 0,
      qty: med.qtyPrescribed,
      prescriptionId: artRxId,
      prescriptionItemIndex: index
    }));
    const artInvoiceItems: InvoiceItem[] = [
      ...(fee > 0
        ? [{
            id: `ITEM-ART-ACCESS-${nowMs}`,
            description: 'ART Access Fee',
            type: 'consultation' as const,
            price: fee,
            qty: 1,
            basePrice: fee
          }]
        : []),
      ...artPrescriptionItems
    ];
    const artInvoice: Invoice = {
      id: invoiceId,
      patientId: existingPatient ? existingPatient.id : patId,
      patientName: newVisit.patientName,
      department: 'art',
      items: artInvoiceItems,
      totalAmount: fee,
      paidAmount: isPaid ? fee : 0,
      status: fee <= 0 || isPaid ? 'paid' : 'unpaid',
      createdAt: timestamp,
      paidAt: isPaid && fee > 0 ? timestamp : undefined,
      paymentMethod: newVisit.paymentMethod || 'Cash',
      insuranceProviderId: isInsurance ? 'INS-001' : 'INS-CASH',
      claimStatus: isInsurance ? 'pending' : 'not_applicable'
    };
    setInvoices(prev => [artInvoice, ...prev]);
    trackedSync('/api/entity/invoices', {
      method: 'POST',
      body: JSON.stringify(artInvoice)
    }, fee > 0 ? 'save ART access fee invoice' : 'record zero-charge ART visit prescription');

    const artPrescription: Prescription = {
      id: artRxId,
      patientId: existingPatient ? existingPatient.id : patId,
      patientName: newVisit.patientName,
      department: 'art',
      sourceEncounterId: visit.id,
      regimenCode: matchedArv?.code || newVisit.regimenCode || '15A',
      medications: artMedications,
      prescribedAt: timestamp,
      status: 'pending',
      prescribedBy: displayStaffName(newVisit.recordedBy || currentUser?.name),
      price: 0,
      instructions: `Adherence: ${newVisit.adherencePercent || 98}%. Refill for ${tabs} tablets. Take once daily at bedtime.`
    };
    setPrescriptions(prev => [artPrescription, ...prev]);
    trackedSync('/api/entity/prescriptions', {
      method: 'POST',
      body: JSON.stringify(artPrescription)
    }, 'save ART visit prescription');

    // If paid upfront, log the financial transaction
    if (isPaid && fee > 0) {
      const trx: FinancialTransaction = {
        id: `T-ART-${nowMs}`,
        type: 'income',
        category: 'consultation',
        amount: fee,
        description: `ART Access Fee - ${newVisit.patientName} via ${newVisit.paymentMethod || 'Cash'}`,
        date: timestamp.slice(0, 10),
        paymentMethod: newVisit.paymentMethod || 'Cash',
        referenceId: invoiceId
      };
      setTransactions(prev => [trx, ...prev]);
      trackedSync('/api/entity/financial_transactions', {
        method: 'POST',
        body: JSON.stringify(trx)
      }, 'record ART payment transaction');
    }
  };

  const handleAddFpClient = (newClient: Omit<FamilyPlanningClient, 'id'>) => {
    const nextNum = fpClients.length + 1;
    const nowMs = Date.now();
    const isRemovalReg = newClient.larcAction === 'Removal (RV)' || (newClient.currentMethod || '').toLowerCase().includes('removed');
    const enrollmentPatientStatus: Patient['status'] = isRemovalReg ? 'waiting_fp' : 'waiting_pharmacy';
    const fpRxId = !isRemovalReg ? `RX-FP-${nowMs.toString().slice(-4)}` : undefined;
    const client: FamilyPlanningClient = {
      ...newClient,
      id: `FP-C-${String(nextNum).padStart(3, '0')}`
    };
    setFpClients(prev => [client, ...prev]);
    trackedSync('/api/entity/fp_clients', {
      method: 'POST',
      body: JSON.stringify(client)
    }, 'save FP client');

    // Check if patient exists in master patients list; if not, add them
    const patId = newClient.patientId || `P-${nowMs.toString().slice(-4)}`;
    const existingPatient = patients.find(p => p.id === patId || p.name.toLowerCase() === newClient.patientName.toLowerCase());

    if (!existingPatient) {
      const newPat: Patient = {
        id: patId,
        name: newClient.patientName,
        age: newClient.age,
        gender: newClient.gender === 'Female' ? 'Female' : 'Male',
        phone: newClient.phone || '',
        address: newClient.address || '',
        registeredAt: newClient.enrolledDate || new Date().toISOString(),
        status: enrollmentPatientStatus,
        insuranceProviderId: 'INS-CASH'
      };
      setPatients(prev => [...prev, newPat]);
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify(newPat)
      }, 'save FP patient');
    } else {
      const updatedPat = { ...existingPatient, status: enrollmentPatientStatus };
      setPatients(prev => prev.map(p => p.id === existingPatient.id ? updatedPat : p));
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify(updatedPat)
      }, 'update FP patient status');
    }

    // Automatically create FP Prescription for pharmacy dispensing (if not a removal)
    if (!isRemovalReg) {
      const prescriptionId = fpRxId!;
      const mLower = (newClient.currentMethod || '').toLowerCase();

      // Look up matching Contraceptive item in inventory
      const matchedContra = findFamilyPlanningInventoryItem(newClient.currentMethod, inventory);

      let fpDrugId = matchedContra ? matchedContra.id : 'M-FP-001';
      let fpDrugName = matchedContra ? matchedContra.name : 'Sayana Press (Subcutaneous DMPA 104mg Uniject)';
      let fpDosage = matchedContra?.dosageForm ? `${matchedContra.dosageForm}` : '104mg Subcutaneous';
      let fpFreq = 'Single Dose (Every 13 Weeks)';
      let fpDuration = '13 Weeks (3 Months)';
      let fpQty = matchedContra?.unitsPerPack || 1;

      if (mLower.includes('dmpa-sc si') || mLower.includes('self-injection')) {
        fpDrugId = 'M-FP-001';
        fpDrugName = 'Sayana Press (DMPA-SC SI 104mg / Self-Injection)';
        fpDosage = '104mg Subcutaneous';
        fpFreq = 'Self-injected every 13 weeks';
        const doses = newClient.dosesSuppliedSI || 2;
        fpDuration = `${doses * 13} Weeks (${doses * 3} Months)`;
        fpQty = doses;
      } else if (mLower.includes('depo') || mLower.includes('medroxyprogesterone') || mLower.includes('dmpa-im')) {
        fpDrugId = 'M-FP-002';
        fpDrugName = 'Depo-Provera (Medroxyprogesterone 150mg/mL Vial)';
        fpDosage = '150mg/mL Intramuscular';
        fpFreq = 'Single Dose (Every 12 Weeks)';
        fpDuration = '12 Weeks (3 Months)';
        fpQty = 1;
      } else if (mLower.includes('microgynon') || mLower.includes('coc') || (mLower.includes('oral') && !mLower.includes('progestin'))) {
        fpDrugId = 'M-FP-003';
        fpDrugName = 'Microgynon Combined Oral Contraceptives (28 Tabs)';
        fpDosage = '1 Tab';
        fpFreq = 'Once Daily at same hour (OD)';
        fpDuration = '3 Cycles (84 Days)';
        fpQty = 3;
      } else if (mLower.includes('microlut') || mLower.includes('pop') || mLower.includes('progestin-only')) {
        fpDrugId = 'M-FP-004';
        fpDrugName = 'Microlut Progestin-Only Oral Contraceptives (28 Tabs)';
        fpDosage = '1 Tab';
        fpFreq = 'Once Daily at same hour (OD)';
        fpDuration = '3 Cycles (84 Days)';
        fpQty = 3;
      } else if (mLower.includes('jadelle')) {
        fpDrugId = 'M-FP-005';
        fpDrugName = 'Jadelle Subdermal Implants (2-rod Levonorgestrel set)';
        fpDosage = '2-rod Subdermal insertion';
        fpFreq = 'Once (5 Years protection)';
        fpDuration = '5 Years';
        fpQty = 1;
      } else if (mLower.includes('levoplant')) {
        fpDrugId = 'M-FP-006B';
        fpDrugName = 'Levoplant Subdermal Implants (2-rod, 3-Year)';
        fpDosage = '2-rod Subdermal insertion';
        fpFreq = 'Once (3 Years protection)';
        fpDuration = '3 Years';
        fpQty = 1;
      } else if (mLower.includes('implanon')) {
        fpDrugId = 'M-FP-006';
        fpDrugName = 'Implanon NXT Single Rod Subdermal Implant';
        fpDosage = 'Single rod Subdermal insertion';
        fpFreq = 'Once (3 Years protection)';
        fpDuration = '3 Years';
        fpQty = 1;
      } else if (mLower.includes('liletta')) {
        fpDrugId = 'M-FP-007B';
        fpDrugName = 'Liletta Hormonal IUD (5-Year Levonorgestrel-IUS)';
        fpDosage = 'Intrauterine Insertion';
        fpFreq = 'Once (5 Years protection)';
        fpDuration = '5 Years';
        fpQty = 1;
      } else if (mLower.includes('avibela')) {
        fpDrugId = 'M-FP-007C';
        fpDrugName = 'Avibela Hormonal IUD (6-Year Levonorgestrel-IUS)';
        fpDosage = 'Intrauterine Insertion';
        fpFreq = 'Once (6 Years protection)';
        fpDuration = '6 Years';
        fpQty = 1;
      } else if (mLower.includes('mirena')) {
        fpDrugId = 'M-FP-007D';
        fpDrugName = 'Mirena Hormonal IUD (6-Year Levonorgestrel-IUS)';
        fpDosage = 'Intrauterine Insertion';
        fpFreq = 'Once (6 Years protection)';
        fpDuration = '6 Years';
        fpQty = 1;
      } else if (mLower.includes('iud') || mLower.includes('copper')) {
        fpDrugId = 'M-FP-007';
        fpDrugName = 'Copper T380A Intrauterine Device (IUD)';
        fpDosage = 'Intrauterine Insertion';
        fpFreq = 'Once (10-12 Years protection)';
        fpDuration = '10-12 Years';
        fpQty = 1;
      } else if (mLower.includes('emergency') || mLower.includes('postinor')) {
        fpDrugId = 'M-FP-008';
        fpDrugName = 'Postinor-2 / Emergency Contraception (Levonorgestrel 1.5mg)';
        fpDosage = 'Take as directed immediately';
        fpFreq = 'Stat dose';
        fpDuration = 'Single Treatment';
        fpQty = 1;
      } else if (mLower.includes('female condom')) {
        fpDrugId = 'M-FP-010';
        fpDrugName = 'Female Condoms (Dual Protection)';
        fpDosage = 'Use 1 condom per intercourse';
        fpFreq = 'Each intercourse';
        fpDuration = 'Supply duration';
        fpQty = 20;
      } else if (mLower.includes('condom')) {
        fpDrugId = 'M-FP-009';
        fpDrugName = 'Male Latex Condoms (Dual Protection)';
        fpDosage = 'Use 1 condom per intercourse';
        fpFreq = 'Each intercourse';
        fpDuration = 'Supply duration';
        fpQty = 60;
      }

      if (matchedContra) {
        fpDrugId = matchedContra.id;
        fpDrugName = matchedContra.name;
      }

      const fpPrescription: Prescription = {
        id: prescriptionId,
        patientId: existingPatient ? existingPatient.id : patId,
        patientName: newClient.patientName,
        department: 'fp',
        fpMethod: newClient.currentMethod,
        medications: [
          {
            drugId: fpDrugId,
            drugName: fpDrugName,
            dosage: fpDosage,
            frequency: fpFreq,
            duration: fpDuration,
            qtyPrescribed: fpQty,
            qtyDispensed: 0
          }
        ],
        prescribedAt: new Date().toISOString(),
        status: 'pending',
        prescribedBy: displayStaffName(currentUser?.name),
        price: 0,
        instructions: `Family Planning enrollment. Method: ${newClient.currentMethod}. Client advised on proper use and follow-up schedule.`
      };
      setPrescriptions(prev => [fpPrescription, ...prev]);
      trackedSync('/api/entity/prescriptions', {
        method: 'POST',
        body: JSON.stringify(fpPrescription)
      }, 'save FP enrollment prescription');
      const fpPrescriptionInvoice: Invoice = {
        id: `INV-${prescriptionId}`,
        patientId: existingPatient ? existingPatient.id : patId,
        patientName: newClient.patientName,
        department: 'fp',
        items: fpPrescription.medications.map((med, index) => ({
          id: `ITEM-${prescriptionId}-${index}`,
          description: `${med.drugName} - ${med.qtyPrescribed} units (Family Planning program supply)`,
          type: 'pharmacy',
          price: 0,
          qty: med.qtyPrescribed,
          prescriptionId,
          prescriptionItemIndex: index
        })),
        totalAmount: 0,
        paidAmount: 0,
        status: 'paid',
        createdAt: fpPrescription.prescribedAt,
        insuranceProviderId: 'INS-CASH',
        claimStatus: 'not_applicable'
      };
      setInvoices(prev => [fpPrescriptionInvoice, ...prev]);
      trackedSync('/api/entity/invoices', {
        method: 'POST',
        body: JSON.stringify(fpPrescriptionInvoice)
      }, 'record zero-charge FP enrollment prescription');
    }
  };

  const handleUpdateFpClient = (updatedClient: FamilyPlanningClient) => {
    setFpClients(prev => prev.map(c => c.id === updatedClient.id ? updatedClient : c));
    trackedSync('/api/entity/fp_clients', {
      method: 'POST',
      body: JSON.stringify(updatedClient)
    }, 'update FP client');
  };

  const handleAddFpVisit = (newVisit: Omit<FamilyPlanningVisit, 'id'>) => {
    const nextNum = fpVisits.length + 1;
    const nowMs = Date.now();
    const timestamp = newVisit.visitDate || new Date().toISOString();
    const visit: FamilyPlanningVisit = {
      ...newVisit,
      id: `FP-V-${String(nextNum).padStart(3, '0')}`
    };
    setFpVisits(prev => [visit, ...prev]);
    trackedSync('/api/entity/fp_visits', {
      method: 'POST',
      body: JSON.stringify(visit)
    }, 'save FP visit');

    const isRemovalVisit = newVisit.larcAction === 'Removal (RV)' || newVisit.visitType === 'removal';
    const patientStatus: Patient['status'] = isRemovalVisit
      ? 'waiting_fp'
      : newVisit.paymentStatus === 'paid' || newVisit.paymentStatus === 'exempted'
      ? 'waiting_pharmacy'
      : 'waiting_billing';

    // Update client current method & next appointment
    const existingFpClient = fpClients.find(c => c.id === newVisit.fpClientId);
    if (existingFpClient) {
      const updatedFpClient: FamilyPlanningClient = {
        ...existingFpClient,
        currentMethod: isRemovalVisit ? `Removed: ${newVisit.methodGiven}` : (newVisit.methodGiven || existingFpClient.currentMethod),
        lastVisitDate: newVisit.visitDate,
        nextVisitDate: isRemovalVisit ? 'As needed' : (newVisit.nextVisitDate || existingFpClient.nextVisitDate),
        status: isRemovalVisit ? 'discontinued' : 'active',
        lotNumber: newVisit.lotNumber || existingFpClient.lotNumber
      };
      setFpClients(prev => prev.map(c => c.id === newVisit.fpClientId ? updatedFpClient : c));
      trackedSync('/api/entity/fp_clients', {
        method: 'POST',
        body: JSON.stringify(updatedFpClient)
      }, 'update FP client summary');
    }

    // Ensure patient exists in master patient list
    const patId = newVisit.patientId || `P-${nowMs.toString().slice(-4)}`;
    const existingPatient = patients.find(p => p.id === patId || p.name.toLowerCase() === newVisit.patientName.toLowerCase());

    if (!existingPatient) {
      const newPat: Patient = {
        id: patId,
        name: newVisit.patientName,
        age: 28,
        gender: 'Female',
        phone: '',
        address: '',
        registeredAt: timestamp,
        status: patientStatus,
        insuranceProviderId: 'INS-CASH'
      };
      setPatients(prev => [...prev, newPat]);
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify(newPat)
      }, 'save FP visit patient');
    } else {
      const updatedPat = { ...existingPatient, status: patientStatus };
      setPatients(prev => prev.map(p => p.id === existingPatient.id ? updatedPat : p));
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify(updatedPat)
      }, 'update FP visit patient status');
    }

    // Determine method fee based on procedure type unless explicitly entered on encounter
    let defaultFpFee = 1000;
    const mLower = (newVisit.methodGiven || '').toLowerCase();
    if (isRemovalVisit) {
      defaultFpFee = 2500; // Minor procedure tariff for removals
    } else if (mLower.includes('implant') || mLower.includes('jadelle') || mLower.includes('implanon') || mLower.includes('levoplant')) {
      defaultFpFee = 3000;
    } else if (mLower.includes('iud') || mLower.includes('copper') || mLower.includes('mirena') || mLower.includes('liletta') || mLower.includes('avibela')) {
      defaultFpFee = 2500;
    } else if (mLower.includes('depo') || mLower.includes('sayana') || mLower.includes('inject')) {
      defaultFpFee = 1200;
    } else if (mLower.includes('pill') || mLower.includes('microgynon') || mLower.includes('oral') || mLower.includes('microlut')) {
      defaultFpFee = 800;
    } else if (mLower.includes('emergency') || mLower.includes('postinor')) {
      defaultFpFee = 600;
    } else if (mLower.includes('condom')) {
      defaultFpFee = 300;
    }

    const fpFee = newVisit.billingAmount ?? newVisit.feeCharged ?? defaultFpFee;
    const shouldCreatePrescription =
      !isRemovalVisit && (newVisit.quantityDispensed > 0 || !mLower.includes('removed'));
    const fpRxId = shouldCreatePrescription ? `RX-FP-${nowMs.toString().slice(-4)}` : undefined;

    // Automatically generate an invoice for Family Planning Visit (when fee > 0 or non-exempt)
    const invoiceId = `INV-FP-${nowMs.toString().slice(-4)}`;
    const invoiceDesc = isRemovalVisit
      ? `Family Planning Procedure: LARC Removal (${newVisit.methodGiven})`
      : `Family Planning Service: ${newVisit.methodGiven} (${newVisit.quantityDispensed || 1} ${newVisit.unit || 'unit'})`;

    const invoiceItems: Invoice['items'] = [];
    if ((newVisit.consultationFee ?? 0) > 0 || (newVisit.procedureFee ?? 0) > 0) {
      if ((newVisit.consultationFee ?? 0) > 0) {
        invoiceItems.push({
          id: `ITEM-FP-C-${nowMs}`,
          description: `FP Clinical Consultation (${newVisit.visitTypeLabel || newVisit.visitType.replace('_', ' ')})`,
          type: 'consultation',
          price: newVisit.consultationFee || 0,
          qty: 1,
          basePrice: newVisit.consultationFee || 0
        });
      }
      if ((newVisit.procedureFee ?? 0) > 0) {
        invoiceItems.push({
          id: `ITEM-FP-P-${nowMs}`,
          description: invoiceDesc,
          type: 'procedures',
          price: newVisit.procedureFee || 0,
          qty: 1,
          basePrice: newVisit.procedureFee || 0,
          prescriptionId: fpRxId,
          prescriptionItemIndex: fpRxId ? 0 : undefined
        });
      }
      if (fpRxId && !invoiceItems.some(item => item.prescriptionId === fpRxId)) {
        invoiceItems.push({
          id: `ITEM-FP-RX-${nowMs}`,
          description: `Family Planning program supply: ${newVisit.methodGiven}`,
          type: 'pharmacy',
          price: 0,
          qty: newVisit.quantityDispensed || 1,
          prescriptionId: fpRxId,
          prescriptionItemIndex: 0
        });
      }
    } else {
      invoiceItems.push({
        id: `ITEM-FP-${nowMs}`,
        description: invoiceDesc,
        type: 'procedures',
        price: fpFee,
        qty: 1,
        basePrice: fpFee,
        prescriptionId: fpRxId,
        prescriptionItemIndex: fpRxId ? 0 : undefined
      });
    }

    const resolvedInvStatus: Invoice['status'] =
      newVisit.paymentStatus === 'paid'
        ? 'paid'
        : newVisit.paymentStatus === 'exempted'
        ? 'paid'
        : 'unpaid';

    const fpVisitInvoice: Invoice = {
      id: invoiceId,
      patientId: existingPatient ? existingPatient.id : patId,
      patientName: newVisit.patientName,
      department: 'fp',
      items: invoiceItems,
      totalAmount: fpFee,
      paidAmount: resolvedInvStatus === 'paid' ? fpFee : 0,
      status: resolvedInvStatus,
      paymentMethod: newVisit.paymentMethod as Invoice['paymentMethod'] | undefined,
      createdAt: timestamp,
      insuranceProviderId: 'INS-CASH',
      claimStatus: newVisit.paymentStatus === 'insurance' ? 'pending' : 'not_applicable'
    };

    setInvoices(prev => [fpVisitInvoice, ...prev]);
    trackedSync('/api/entity/invoices', {
      method: 'POST',
      body: JSON.stringify(fpVisitInvoice)
    }, 'save FP visit invoice');

    // Create the Family Planning Prescription for Pharmacy Dispensation ONLY if not a removal procedure
    if (fpRxId) {
      const prescriptionId = fpRxId!;
      const qty = newVisit.quantityDispensed || 1;
      let fpDrugId = 'M-FP-001';
      let fpDrugName = 'Sayana Press (Subcutaneous DMPA 104mg Uniject)';
      let fpDosage = '104mg Subcutaneous';
      let fpFreq = 'Single Dose (Every 13 Weeks)';
      let fpDuration = '13 Weeks (3 Months)';

      if (mLower.includes('dmpa-sc si') || mLower.includes('self-injection')) {
        fpDrugId = 'M-FP-001';
        fpDrugName = 'Sayana Press (DMPA-SC SI 104mg / Self-Injection)';
        fpDosage = '104mg Subcutaneous';
        fpFreq = 'Self-injected every 13 weeks';
        const doses = newVisit.dosesSuppliedSI || qty || 2;
        fpDuration = `${doses * 13} Weeks (${doses * 3} Months)`;
      } else if (mLower.includes('depo') || mLower.includes('medroxyprogesterone') || mLower.includes('dmpa-im')) {
        fpDrugId = 'M-FP-002';
        fpDrugName = 'Depo-Provera (Medroxyprogesterone 150mg/mL Vial)';
        fpDosage = '150mg/mL Intramuscular';
        fpFreq = 'Single Dose (Every 12-13 Weeks)';
        fpDuration = '13 Weeks (3 Months)';
      } else if (mLower.includes('microgynon') || mLower.includes('coc') || (mLower.includes('oral') && !mLower.includes('progestin'))) {
        fpDrugId = 'M-FP-003';
        fpDrugName = 'Microgynon Combined Oral Contraceptives (28 Tabs)';
        fpDosage = '1 Tab';
        fpFreq = 'Once Daily at same hour (OD)';
        fpDuration = `${qty * 28} Days (${qty} Cycles)`;
      } else if (mLower.includes('microlut') || mLower.includes('pop') || mLower.includes('progestin-only')) {
        fpDrugId = 'M-FP-004';
        fpDrugName = 'Microlut Progestin-Only Oral Contraceptives (28 Tabs)';
        fpDosage = '1 Tab';
        fpFreq = 'Once Daily at same hour (OD)';
        fpDuration = `${qty * 28} Days (${qty} Cycles)`;
      } else if (mLower.includes('jadelle')) {
        fpDrugId = 'M-FP-005';
        fpDrugName = 'Jadelle Subdermal Implants (2-rod Levonorgestrel set)';
        fpDosage = '2-rod Subdermal insertion';
        fpFreq = 'Once (5 Years protection)';
        fpDuration = '5 Years';
      } else if (mLower.includes('levoplant')) {
        fpDrugId = 'M-FP-006B';
        fpDrugName = 'Levoplant Subdermal Implants (2-rod, 3-Year)';
        fpDosage = '2-rod Subdermal insertion';
        fpFreq = 'Once (3 Years protection)';
        fpDuration = '3 Years';
      } else if (mLower.includes('implanon')) {
        fpDrugId = 'M-FP-006';
        fpDrugName = 'Implanon NXT Single Rod Subdermal Implant';
        fpDosage = 'Single rod Subdermal insertion';
        fpFreq = 'Once (3 Years protection)';
        fpDuration = '3 Years';
      } else if (mLower.includes('liletta')) {
        fpDrugId = 'M-FP-007B';
        fpDrugName = 'Liletta Hormonal IUD (5-Year Levonorgestrel-IUS)';
        fpDosage = 'Intrauterine Insertion';
        fpFreq = 'Once (5 Years protection)';
        fpDuration = '5 Years';
      } else if (mLower.includes('avibela')) {
        fpDrugId = 'M-FP-007C';
        fpDrugName = 'Avibela Hormonal IUD (6-Year Levonorgestrel-IUS)';
        fpDosage = 'Intrauterine Insertion';
        fpFreq = 'Once (6 Years protection)';
        fpDuration = '6 Years';
      } else if (mLower.includes('mirena')) {
        fpDrugId = 'M-FP-007D';
        fpDrugName = 'Mirena Hormonal IUD (6-Year Levonorgestrel-IUS)';
        fpDosage = 'Intrauterine Insertion';
        fpFreq = 'Once (6 Years protection)';
        fpDuration = '6 Years';
      } else if (mLower.includes('iud') || mLower.includes('copper')) {
        fpDrugId = 'M-FP-007';
        fpDrugName = 'Copper T380A Intrauterine Device (IUD)';
        fpDosage = 'Intrauterine Insertion';
        fpFreq = 'Once (10-12 Years protection)';
        fpDuration = '10-12 Years';
      } else if (mLower.includes('emergency') || mLower.includes('postinor')) {
        fpDrugId = 'M-FP-008';
        fpDrugName = 'Postinor-2 / Emergency Contraception (Levonorgestrel 1.5mg)';
        fpDosage = 'Take as directed immediately';
        fpFreq = 'Stat dose';
        fpDuration = 'Single Treatment';
      } else if (mLower.includes('female condom')) {
        fpDrugId = 'M-FP-010';
        fpDrugName = 'Female Condoms (Dual Protection)';
        fpDosage = 'Use 1 condom per intercourse';
        fpFreq = 'Each intercourse';
        fpDuration = 'Supply duration';
      } else if (mLower.includes('condom')) {
        fpDrugId = 'M-FP-009';
        fpDrugName = 'Male Latex Condoms (Dual Protection)';
        fpDosage = 'Use 1 condom per intercourse';
        fpFreq = 'Each intercourse';
        fpDuration = 'Supply duration';
      }

      const matchedContra = findFamilyPlanningInventoryItem(newVisit.methodGiven, inventory);
      if (matchedContra) {
        fpDrugId = matchedContra.id;
        fpDrugName = matchedContra.name;
      }

      const fpPrescription: Prescription = {
        id: prescriptionId,
        patientId: existingPatient ? existingPatient.id : patId,
        patientName: newVisit.patientName,
        department: 'fp',
        sourceEncounterId: visit.id,
        fpMethod: newVisit.methodGiven,
        medications: [
          {
            drugId: fpDrugId,
            drugName: fpDrugName,
            dosage: fpDosage,
            frequency: fpFreq,
            duration: fpDuration,
            qtyPrescribed: qty,
            qtyDispensed: 0
          }
        ],
        prescribedAt: timestamp,
        status: 'pending',
        prescribedBy: displayStaffName(newVisit.recordedBy || currentUser?.name),
        price: fpFee,
        instructions: `Family Planning visit: ${newVisit.methodGiven}. Quantity: ${qty}. Next visit: ${newVisit.nextVisitDate || 'As scheduled'}.`
      };
      setPrescriptions(prev => [fpPrescription, ...prev]);
      trackedSync('/api/entity/prescriptions', {
        method: 'POST',
        body: JSON.stringify(fpPrescription)
      }, 'save FP prescription');
    }
  };

  // --- Handlers & Controllers ---

  // Get next unique running number for patient registration
  const getNextRunningNumber = () => {
    let maxNum = 0;
    patients.forEach(p => {
      const parts = p.id.split('-');
      const numPart = parts[parts.length - 1];
      const parsed = parseInt(numPart);
      if (!isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    });
    return maxNum + 1;
  };

  const destinationToStatus = (destination: DestinationQueue): Patient['status'] => {
    switch (destination) {
      case 'labs':
        return 'waiting_lab';
      case 'art':
        return 'waiting_art';
      case 'family_planning':
        return 'waiting_fp';
      case 'pharmacy':
        return 'waiting_pharmacy';
      case 'consultation':
      default:
        return 'waiting_triage';
    }
  };

  const getNextQueueNumber = (destination: DestinationQueue): string => {
    const prefixMap: Record<DestinationQueue, string> = {
      consultation: 'OPD',
      labs: 'LAB',
      art: 'ART',
      family_planning: 'FP',
      pharmacy: 'PHM',
    };
    const prefix = prefixMap[destination] || 'OPD';
    const today = new Date().toISOString().slice(0, 10);
    let maxNum = 0;

    encounters.forEach(enc => {
      if (enc.queueNumber && enc.queueNumber.startsWith(`${prefix}-`) && (enc.checkInTime || '').startsWith(today)) {
        const parsed = parseInt(enc.queueNumber.split('-').pop() || '0', 10);
        if (!isNaN(parsed) && parsed > maxNum) maxNum = parsed;
      }
    });

    patients.forEach(p => {
      if (p.queueNumber && p.queueNumber.startsWith(`${prefix}-`) && (p.registeredAt || '').startsWith(today)) {
        const parsed = parseInt(p.queueNumber.split('-').pop() || '0', 10);
        if (!isNaN(parsed) && parsed > maxNum) maxNum = parsed;
      }
    });

    return `${prefix}-${String(maxNum + 1).padStart(3, '0')}`;
  };

  // 1. Nurse / Reception: Register Patients
  const maybeCreateUpfrontConsultationInvoice = (
    patient: Patient,
    encounter: Encounter,
    destinationQueue: DestinationQueue
  ): boolean => {
    if (destinationQueue !== 'consultation') return false;
    const model = getEffectiveBillingModel(encounter, clinicSettings);
    if (model !== 'per_service') return false;

    const provider = insuranceProviders.find(p => p.id === patient.insuranceProviderId);
    const baseConsultFee = clinicSettings.defaultConsultationFee !== undefined
      ? Number(clinicSettings.defaultConsultationFee)
      : 1500;
    const finalConsultFee = resolveItemTariffPrice(baseConsultFee, 'C-FEE', provider).price;
    const split = calculateCopayAndClaim(finalConsultFee, provider);
    const consultItem: InvoiceItem = {
      id: `ITEM-CONSULT-${Date.now()}`,
      description: `General Practitioner Clinical Consultation Fee${provider && provider.type !== 'cash' ? ` (${provider.code})` : ''}`,
      type: 'consultation',
      price: finalConsultFee,
      qty: 1,
      patientCopayAmount: split.copayAmount
    };
    const newInv: Invoice = {
      id: `INV-CON-${Date.now().toString().slice(-6)}`,
      patientId: patient.id,
      patientName: patient.name,
      department: 'opd',
      encounterId: encounter.id,
      billingStage: 'consultation',
      items: [consultItem],
      totalAmount: finalConsultFee,
      paidAmount: 0,
      status: finalConsultFee > 0 ? 'unpaid' : 'paid',
      createdAt: encounter.checkInTime,
      insuranceProviderId: patient.insuranceProviderId,
      insuranceProviderName: provider?.name,
      insurancePolicyNumber: patient.insurancePolicyNumber,
      insuranceClaimAmount: split.claimAmount,
      patientCopayAmount: split.copayAmount,
      claimStatus: split.isCovered ? 'pending' : 'not_applicable'
    };
    setInvoices(prev => [newInv, ...prev]);
    trackedSync('/api/entity/invoices', {
      method: 'POST',
      body: JSON.stringify(newInv)
    }, 'save upfront consultation invoice');

    const allowInsuredBypass = clinicSettings.allowInsuredBypassUpfrontPayment !== false;
    const bypass = allowInsuredBypass && isInsuredInvoice(newInv);
    return finalConsultFee > 0 && !bypass;
  };

  const handleRegisterPatient = (
    newPatient: Omit<Patient, 'id' | 'registeredAt' | 'status'> & { status?: Patient['status'] }
  ): Patient => {
    const nextNum = getNextRunningNumber();
    const nextId = `${patientIdPrefix}-${String(nextNum).padStart(3, '0')}`;
    const timestamp = new Date().toISOString();
    const isQueued = newPatient.status !== 'registered';
    const destinationQueue: DestinationQueue = newPatient.destinationQueue || 'consultation';
    const queueNumber = isQueued ? (newPatient.queueNumber || getNextQueueNumber(destinationQueue)) : undefined;
    const defaultStatus: Patient['status'] = newPatient.status || (isQueued ? destinationToStatus(destinationQueue) : 'registered');
    const billingModel = clinicSettings.billingModel || 'one_invoice';

    let finalStatus: Patient['status'] = defaultStatus;
    const registered: Patient = {
      ...newPatient,
      id: nextId,
      registeredAt: timestamp,
      status: finalStatus,
      destinationQueue,
      visitType: newPatient.visitType || 'New visit',
      priority: newPatient.priority || 'routine',
      queueNumber
    };

    if (isQueued) {
      const encounter: Encounter = {
        id: `ENC-${Date.now()}-${nextNum}`,
        patientId: nextId,
        type: destinationQueue === 'labs' ? 'Laboratory' : destinationQueue === 'art' ? 'ART' : destinationQueue === 'family_planning' ? 'Family Planning' : destinationQueue === 'pharmacy' ? 'Pharmacy' : 'OPD',
        checkInTime: timestamp,
        status: 'in_progress',
        destinationQueue,
        visitType: registered.visitType || 'New visit',
        priority: registered.priority || 'routine',
        queueNumber,
        billingModel
      };
      const holdAtBilling = maybeCreateUpfrontConsultationInvoice(registered, encounter, destinationQueue);
      if (holdAtBilling) {
        finalStatus = 'waiting_billing';
        registered.status = 'waiting_billing';
      }
      setEncounters(prev => [...prev, encounter]);
      trackedSync('/api/entity/encounters', {
        method: 'POST',
        body: JSON.stringify(encounter)
      }, 'save encounter');
    }

    setPatients(prev => [...prev, registered]);

    trackedSync('/api/entity/patients', {
      method: 'POST',
      body: JSON.stringify(registered)
    }, 'register patient');

    return registered;
  };

  // 1b. Nurse / Reception: Initiate Queue Routing for an Existing Returning Patient
  const handleInitiateTriage = (
    patientId: string,
    options?: { destinationQueue?: DestinationQueue; visitType?: VisitType; priority?: VisitPriority }
  ): Patient | undefined => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient) return undefined;

    const destinationQueue: DestinationQueue = options?.destinationQueue || 'consultation';
    const visitType: VisitType = options?.visitType || 'Follow-up';
    const priority: VisitPriority = options?.priority || 'routine';
    let nextStatus = destinationToStatus(destinationQueue);
    const queueNumber = getNextQueueNumber(destinationQueue);
    const timestamp = new Date().toISOString();
    const billingModel = clinicSettings.billingModel || 'one_invoice';

    const encounter: Encounter = {
      id: `ENC-${Date.now()}`,
      patientId,
      type: destinationQueue === 'labs' ? 'Laboratory' : destinationQueue === 'art' ? 'ART' : destinationQueue === 'family_planning' ? 'Family Planning' : destinationQueue === 'pharmacy' ? 'Pharmacy' : 'OPD',
      checkInTime: timestamp,
      status: 'in_progress',
      destinationQueue,
      visitType,
      priority,
      queueNumber,
      billingModel
    };
    const holdAtBilling = maybeCreateUpfrontConsultationInvoice(patient, encounter, destinationQueue);
    if (holdAtBilling) {
      nextStatus = 'waiting_billing';
    }

    const updatedPatient: Patient = {
      ...patient,
      status: nextStatus,
      destinationQueue,
      visitType,
      priority,
      queueNumber
    };

    setPatients(prev => 
      prev.map(p => p.id === patientId ? updatedPatient : p)
    );

    trackedSync('/api/entity/patients', {
      method: 'POST',
      body: JSON.stringify(updatedPatient)
    }, 'queue returning patient');

    setEncounters(prev => [...prev, encounter]);
    trackedSync('/api/entity/encounters', {
      method: 'POST',
      body: JSON.stringify(encounter)
    }, 'save returning encounter');

    return updatedPatient;
  };

  const handleCancelConsultationQueue = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient || patient.status !== 'waiting_consult') return;
    if (!window.confirm(`Remove ${patient.name} from the consultation queue?`)) return;

    const updatedPatient: Patient = { ...patient, status: 'discharged' };
    setPatients(prev => prev.map(p => p.id === patientId ? updatedPatient : p));
    trackedSync('/api/entity/patients', {
      method: 'POST',
      body: JSON.stringify(updatedPatient)
    }, 'remove patient from consultation queue');

    const dischargedEncounters = encounters.filter(
      encounter =>
        encounter.patientId === patientId &&
        encounter.status === 'in_progress' &&
        (encounter.destinationQueue === 'consultation' || encounter.type === 'OPD')
    );
    if (dischargedEncounters.length > 0) {
      const dischargedIds = new Set(dischargedEncounters.map(encounter => encounter.id));
      setEncounters(prev =>
        prev.map(encounter =>
          dischargedIds.has(encounter.id) ? { ...encounter, status: 'discharged' } : encounter
        )
      );
      dischargedEncounters.forEach(encounter => {
        trackedSync('/api/entity/encounters', {
          method: 'POST',
          body: JSON.stringify({ ...encounter, status: 'discharged' })
        }, 'cancel consultation queue encounter');
      });
    }
  };

  const handleRemoveTriagePatient = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient || patient.status !== 'waiting_triage') return;
    if (!window.confirm(`Remove ${patient.name} from the triage queue?`)) return;

    const updatedPatient: Patient = { ...patient, status: 'discharged' };
    setPatients(prev => prev.map(p => p.id === patientId ? updatedPatient : p));
    trackedSync('/api/entity/patients', {
      method: 'POST',
      body: JSON.stringify(updatedPatient)
    }, 'remove patient from triage queue');

    const dischargedEncounters = encounters.filter(
      encounter =>
        encounter.patientId === patientId &&
        encounter.status === 'in_progress' &&
        (encounter.destinationQueue === 'consultation' || encounter.type === 'OPD')
    );
    if (dischargedEncounters.length > 0) {
      const dischargedIds = new Set(dischargedEncounters.map(encounter => encounter.id));
      setEncounters(prev =>
        prev.map(encounter =>
          dischargedIds.has(encounter.id) ? { ...encounter, status: 'discharged' } : encounter
        )
      );
      dischargedEncounters.forEach(encounter => {
        trackedSync('/api/entity/encounters', {
          method: 'POST',
          body: JSON.stringify({ ...encounter, status: 'discharged' })
        }, 'remove patient triage queue encounter');
      });
    }
  };

  // 2. Nurse: Save Triage Screening & Vitals Draft (persists without advancing status)
  const handleSaveTriageDraft = (patientId: string, draft: TriageDraft) => {
    const existingPatient = patients.find(p => p.id === patientId);
    if (!existingPatient) return;

    const updatedPatient: Patient = {
      ...existingPatient,
      triageDraft: draft
    };

    setPatients(prev =>
      prev.map(p => p.id === patientId ? updatedPatient : p)
    );

    trackedSync('/api/entity/patients', {
      method: 'POST',
      body: JSON.stringify(updatedPatient)
    }, 'save triage draft');
  };

  // 2b. Nurse: Record Vitals & Screening, optionally sending to Consultation or saving vitals-only
  const handleRecordVitals = (
    recordedVitals: Omit<Vitals, 'id' | 'recordedAt'>,
    screening?: {
      noKnownAllergies: boolean;
      allergyRecords: AllergyRecord[];
      noChronicConditions: boolean;
      chronicConditions: string[];
      noCurrentMedications: boolean;
      currentMedications: CurrentMedicationItem[];
    },
    options?: {
      targetStatus?: 'waiting_consult' | 'discharged';
    }
  ) => {
    const nextId = `V-${String(vitals.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-4)}`;
    const timestamp = new Date().toISOString();
    const recordedBy = displayStaffName(recordedVitals.recordedBy || currentUser?.name);
    const nextPatientStatus = options?.targetStatus || 'waiting_consult';

    const newVitalsRecord: Vitals = {
      ...recordedVitals,
      id: nextId,
      recordedAt: timestamp,
      recordedBy,
      allergyRecords: screening ? (screening.noKnownAllergies ? [] : screening.allergyRecords) : recordedVitals.allergyRecords,
      chronicConditions: screening ? (screening.noChronicConditions ? [] : screening.chronicConditions) : recordedVitals.chronicConditions,
      currentMedications: screening ? (screening.noCurrentMedications ? [] : screening.currentMedications) : recordedVitals.currentMedications,
    };

    setVitals(prev => [...prev, newVitalsRecord]);
    trackedSync('/api/entity/vitals', {
      method: 'POST',
      body: JSON.stringify(newVitalsRecord)
    }, 'save vitals');

    // Update patient screening data and status ('waiting_consult' or 'discharged' for vitals/BP check-only)
    const existingPatient = patients.find(p => p.id === recordedVitals.patientId);
    const updatedFields: Partial<Patient> = {
      status: nextPatientStatus,
      triageDraft: undefined,
      ...(screening
        ? {
            noKnownAllergies: screening.noKnownAllergies,
            allergyRecords: screening.noKnownAllergies ? [] : screening.allergyRecords,
            allergies: screening.noKnownAllergies ? [] : screening.allergyRecords.map(a => a.allergen),
            noChronicConditions: screening.noChronicConditions,
            chronicConditions: screening.noChronicConditions ? [] : screening.chronicConditions,
            noCurrentMedications: screening.noCurrentMedications,
            currentMedications: screening.noCurrentMedications ? [] : screening.currentMedications,
            screeningCompletedAt: timestamp,
            screeningRecordedBy: recordedBy,
          }
        : {}),
    };

    setPatients(prev =>
      prev.map(p => (p.id === recordedVitals.patientId ? { ...p, ...updatedFields } : p))
    );
    if (existingPatient) {
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify({
          ...existingPatient,
          ...updatedFields,
          triageDraft: null,
        })
      }, 'update patient screening status');
    }
  };

  // 3. Doctor: Conduct Consultation
  const handleAddConsultation = (consult: Omit<Consultation, 'id' | 'consultedAt'>) => {
    const nextId = `C-${Date.now().toString().slice(-6)}`;
    const timestamp = new Date().toISOString();
    const patient = patients.find(p => p.id === consult.patientId);

    // Ensure valid encounterId foreign key exists for PostgreSQL consultations table
    let activeEncounter = encounters.find(e => e.patientId === consult.patientId && e.status === 'in_progress')
      || encounters.find(e => e.patientId === consult.patientId);
    if (!activeEncounter) {
      activeEncounter = {
        id: `ENC-${Date.now()}`,
        patientId: consult.patientId,
        type: 'OPD',
        checkInTime: timestamp,
        status: 'in_progress',
        destinationQueue: 'consultation',
      };
      setEncounters(prev => [...prev, activeEncounter!]);
      trackedSync('/api/entity/encounters', {
        method: 'POST',
        body: JSON.stringify(activeEncounter)
      }, 'create consultation encounter');
    }

    const newConsultRecord: Consultation = {
      ...consult,
      id: nextId,
      consultedAt: timestamp
    };

    setConsultations(prev => [...prev, newConsultRecord]);
    trackedSync('/api/entity/consultations', {
      method: 'POST',
      body: JSON.stringify({ ...newConsultRecord, encounterId: activeEncounter.id })
    }, 'save consultation');

    const effectiveModel = getEffectiveBillingModel(activeEncounter, clinicSettings);
    const pendingPrescriptionInvoice = consult.prescriptionId
      ? pendingPrescriptionInvoices.current.get(consult.prescriptionId)
      : undefined;

    if (effectiveModel === 'per_service') {
      // In per-service mode, consultation is already billed upfront at check-in.
      // Flush any pending prescription invoice as a standalone pharmacy invoice.
      if (pendingPrescriptionInvoice) {
        const standaloneRxInv: Invoice = {
          ...pendingPrescriptionInvoice,
          encounterId: activeEncounter.id,
          billingStage: 'pharmacy'
        };
        pendingPrescriptionInvoices.current.delete(consult.prescriptionId || '');
        setInvoices(prev => [standaloneRxInv, ...prev.filter(inv => inv.id !== standaloneRxInv.id)]);
        trackedSync('/api/entity/invoices', {
          method: 'POST',
          body: JSON.stringify(standaloneRxInv)
        }, 'save standalone pharmacy invoice');
      }
      const alreadyHasConsultInv = invoices.some(inv =>
        inv.patientId === consult.patientId &&
        inv.status !== 'voided' &&
        (!inv.encounterId || inv.encounterId === activeEncounter.id) &&
        (inv.billingStage === 'consultation' || inv.items.some(i => i.type === 'consultation'))
      );
      if (!alreadyHasConsultInv && patient) {
        const provider = insuranceProviders.find(p => p.id === patient.insuranceProviderId);
        const baseConsultFee = clinicSettings.defaultConsultationFee !== undefined
          ? clinicSettings.defaultConsultationFee
          : (consult.price !== undefined ? consult.price : 1500);
        const finalConsultFee = resolveItemTariffPrice(baseConsultFee, 'C-FEE', provider).price;
        const split = calculateCopayAndClaim(finalConsultFee, provider);
        const consultFeeItem: InvoiceItem = {
          id: `ITEM-${Date.now()}`,
          description: `General Practitioner Clinical Consultation Fee${provider && provider.type !== 'cash' ? ` (${provider.code})` : ''}`,
          type: 'consultation',
          price: finalConsultFee,
          qty: 1,
          patientCopayAmount: split.copayAmount
        };
        const newInv: Invoice = {
          id: `INV-CON-${Date.now().toString().slice(-6)}`,
          patientId: consult.patientId,
          patientName: patient.name,
          department: 'opd',
          encounterId: activeEncounter.id,
          billingStage: 'consultation',
          items: [consultFeeItem],
          totalAmount: finalConsultFee,
          paidAmount: 0,
          status: finalConsultFee > 0 ? 'unpaid' : 'paid',
          createdAt: timestamp,
          insuranceProviderId: patient.insuranceProviderId,
          insuranceProviderName: provider?.name,
          insurancePolicyNumber: patient.insurancePolicyNumber,
          insuranceClaimAmount: split.claimAmount,
          patientCopayAmount: split.copayAmount,
          claimStatus: split.isCovered ? 'pending' : 'not_applicable'
        };
        setInvoices(prev => [newInv, ...prev]);
        trackedSync('/api/entity/invoices', {
          method: 'POST',
          body: JSON.stringify(newInv)
        }, 'save consultation invoice');
      }
    } else {
      // One Invoice mode: add consultation and same-visit prescription charges to one encounter invoice.
      const existingPrescriptionInvoice = consult.prescriptionId
        ? invoices.find(inv =>
            inv.patientId === consult.patientId &&
            inv.items.some(item => item.prescriptionId === consult.prescriptionId)
          )
        : undefined;
      const existingInv =
        pendingPrescriptionInvoice ||
        existingPrescriptionInvoice ||
        invoices.find(inv =>
          inv.patientId === consult.patientId &&
          (inv.status === 'unpaid' || inv.status === 'partial') &&
          (!inv.encounterId || inv.encounterId === activeEncounter.id)
        );
      const provider = insuranceProviders.find(p =>
        p.id === (existingInv?.insuranceProviderId || patient?.insuranceProviderId)
      );
      const baseConsultFee = clinicSettings.defaultConsultationFee !== undefined
        ? clinicSettings.defaultConsultationFee
        : (consult.price !== undefined ? consult.price : 1500);

      if (existingInv) {
        const itemExists = existingInv.items.some(i => i.type === 'consultation');
        if (!itemExists) {
          const invProvider = provider;
          const finalConsultFee = resolveItemTariffPrice(baseConsultFee, 'C-FEE', invProvider).price;
          const consultFeeItem: InvoiceItem = {
            id: `ITEM-${Date.now()}`,
            description: `General Practitioner Clinical Consultation Fee${invProvider && invProvider.type !== 'cash' ? ` (${invProvider.code})` : ''}`,
            type: 'consultation',
            price: finalConsultFee,
            qty: 1,
            patientCopayAmount: calculateCopayAndClaim(finalConsultFee, invProvider).copayAmount
          };
          const updatedItems = [...existingInv.items, consultFeeItem];
          const updatedTotal = updatedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
          const split = calculateCopayAndClaim(updatedTotal, invProvider);
          const updatedInv: Invoice = {
            ...existingInv,
            encounterId: existingInv.encounterId || activeEncounter.id,
            billingStage: existingInv.billingStage || 'consolidated',
            items: updatedItems,
            totalAmount: updatedTotal,
            status:
              pendingPrescriptionInvoice?.id === existingInv.id
                ? updatedTotal > 0 ? 'unpaid' : 'paid'
                : existingInv.status,
            paidAmount:
              pendingPrescriptionInvoice?.id === existingInv.id
                ? 0
                : existingInv.paidAmount,
            paidAt:
              pendingPrescriptionInvoice?.id === existingInv.id
                ? undefined
                : existingInv.paidAt,
            insuranceProviderId: existingInv.insuranceProviderId || patient?.insuranceProviderId,
            insuranceProviderName: existingInv.insuranceProviderName || invProvider?.name,
            insurancePolicyNumber: existingInv.insurancePolicyNumber || patient?.insurancePolicyNumber,
            insuranceClaimAmount: split.claimAmount,
            patientCopayAmount: split.copayAmount,
            claimStatus: split.isCovered ? (existingInv.claimStatus && existingInv.claimStatus !== 'not_applicable' ? existingInv.claimStatus : 'pending') : 'not_applicable'
          };
          pendingPrescriptionInvoices.current.delete(consult.prescriptionId || '');
          setInvoices(prev => [
            updatedInv,
            ...prev.filter(inv => inv.id !== updatedInv.id)
          ]);
          trackedSync('/api/entity/invoices', {
            method: 'POST',
            body: JSON.stringify(updatedInv)
          }, 'update consultation invoice');
        }
      } else if (patient) {
        const finalConsultFee = resolveItemTariffPrice(baseConsultFee, 'C-FEE', provider).price;
        const split = calculateCopayAndClaim(finalConsultFee, provider);
        const consultFeeItem: InvoiceItem = {
          id: `ITEM-${Date.now()}`,
          description: `General Practitioner Clinical Consultation Fee${provider && provider.type !== 'cash' ? ` (${provider.code})` : ''}`,
          type: 'consultation',
          price: finalConsultFee,
          qty: 1,
          patientCopayAmount: calculateCopayAndClaim(finalConsultFee, provider).copayAmount
        };
        const newInv: Invoice = {
          id: `INV-${Date.now().toString().slice(-6)}`,
          patientId: consult.patientId,
          patientName: patient.name,
          department: 'opd',
          encounterId: activeEncounter.id,
          billingStage: 'consolidated',
          items: [consultFeeItem],
          totalAmount: finalConsultFee,
          paidAmount: 0,
          status: finalConsultFee > 0 ? 'unpaid' : 'paid',
          createdAt: timestamp,
          insuranceProviderId: patient.insuranceProviderId,
          insuranceProviderName: provider?.name,
          insurancePolicyNumber: patient.insurancePolicyNumber,
          insuranceClaimAmount: split.claimAmount,
          patientCopayAmount: split.copayAmount,
          claimStatus: split.isCovered ? 'pending' : 'not_applicable'
        };
        pendingPrescriptionInvoices.current.delete(consult.prescriptionId || '');
        setInvoices(prev => [newInv, ...prev]);
        trackedSync('/api/entity/invoices', {
          method: 'POST',
          body: JSON.stringify(newInv)
        }, 'save consultation invoice');
      }
    }

    if (patient) {
      const activeLabs = labTests.some(l => l.patientId === patient.id && l.status === 'ordered');
      const nextStatus = activeLabs ? ('waiting_lab' as const) : ('waiting_billing' as const);
      const updatedPatient: Patient = { ...patient, status: nextStatus };
      setPatients(prev => prev.map(p => p.id === patient.id ? updatedPatient : p));
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify(updatedPatient)
      }, 'update post-consultation status');
    }
  };

  const handleAmendConsultation = (
    original: Consultation,
    submission: ConsultationSubmission
  ) => {
    const timestamp = new Date().toISOString();
    const amendmentId = `CA-${crypto.randomUUID()}`;
    let activeEncounter =
      (original.encounterId ? encounters.find((encounter) => encounter.id === original.encounterId) : undefined) ||
      encounters.find((encounter) => encounter.patientId === original.patientId);

    if (!activeEncounter) {
      const newEncounter: Encounter = {
        id: `ENC-${Date.now()}`,
        patientId: original.patientId,
        type: 'OPD',
        checkInTime: timestamp,
        status: 'in_progress',
        destinationQueue: 'consultation',
      };
      activeEncounter = newEncounter;
      setEncounters((previous) => [...previous, newEncounter]);
      trackedSync(
        '/api/entity/encounters',
        { method: 'POST', body: JSON.stringify(newEncounter) },
        'create consultation amendment encounter'
      );
    }

    const amendment: Consultation = {
      id: amendmentId,
      patientId: original.patientId,
      encounterId: activeEncounter.id,
      vitalsId: original.vitalsId,
      symptoms: submission.symptoms,
      historyOfPresentingComplaint: submission.historyOfPresentingComplaint,
      diagnosis: submission.diagnosis,
      diagnosisStatus: submission.diagnosisStatus,
      diagnosisNotes: submission.diagnosisNotes || original.diagnosisNotes,
      visitType: original.visitType,
      sickOffDays: submission.sickOffDays,
      department: original.department,
      notes: submission.notes,
      consultedAt: timestamp,
      consultedBy: displayStaffName(currentUser?.name),
      labTestIds: original.labTestIds,
      prescriptionId: original.prescriptionId,
      price: 0,
      amendsConsultationId: original.id,
      amendmentReason: submission.amendmentReason?.trim(),
      amendedAt: timestamp,
      amendedBy: displayStaffName(currentUser?.name),
    };

    setConsultations((previous) => [...previous, amendment]);
    trackedSync(
      '/api/entity/consultations',
      {
        method: 'POST',
        body: JSON.stringify(amendment),
      },
      'save consultation amendment'
    );
  };

  // 4. Doctor: Order Lab Test
  const handleAddLabOrder = (patientId: string, testName: string, price: number) => {
    const nextId = `L-${Date.now().toString().slice(-6)}-${labTests.length + 1}`;
    const timestamp = new Date().toISOString();
    const patient = patients.find(p => p.id === patientId);
    const provider = insuranceProviders.find(p => p.id === patient?.insuranceProviderId);
    const resolvedPrice = resolveItemTariffPrice(price, testName, provider).price;

    const params = resolveLabTestParameters(testName, clinicSettings.customLabTests);

    const newLabOrder: LabTest = {
      id: nextId,
      patientId,
      testName,
      status: 'ordered',
      orderedAt: timestamp,
      parameters: params,
      orderedBy: displayStaffName(currentUser?.name),
      price: resolvedPrice
    };

    setLabTests(prev => [...prev, newLabOrder]);
    trackedSync('/api/entity/lab_tests', {
      method: 'POST',
      body: JSON.stringify(newLabOrder)
    }, 'save lab order');

    const newLabFeeItem: InvoiceItem = {
      id: `ITEM-${Date.now()}-${nextId}`,
      description: `${testName} Laboratory Test Fee`,
      type: 'lab',
      price: resolvedPrice,
      qty: 1
    };

    const activeEncounter = [...encounters]
      .filter(enc => enc.patientId === patientId && enc.status !== 'completed' && enc.status !== 'discharged')
      .sort((a, b) => Date.parse(b.checkInTime) - Date.parse(a.checkInTime))[0];
    const effectiveModel = getEffectiveBillingModel(activeEncounter, clinicSettings);

    if (effectiveModel === 'per_service' && patient) {
      const split = calculateCopayAndClaim(resolvedPrice, provider);
      const newInv: Invoice = {
        id: `INV-LAB-${Date.now().toString().slice(-6)}`,
        patientId,
        patientName: patient.name,
        department: 'opd',
        encounterId: activeEncounter?.id,
        billingStage: 'lab',
        items: [newLabFeeItem],
        totalAmount: resolvedPrice,
        paidAmount: 0,
        status: resolvedPrice > 0 ? 'unpaid' : 'paid',
        createdAt: timestamp,
        insuranceProviderId: patient.insuranceProviderId,
        insuranceProviderName: provider?.name,
        insurancePolicyNumber: patient.insurancePolicyNumber,
        insuranceClaimAmount: split.claimAmount,
        patientCopayAmount: split.copayAmount,
        claimStatus: split.isCovered ? 'pending' : 'not_applicable'
      };
      setInvoices(prev => [newInv, ...prev]);
      trackedSync('/api/entity/invoices', {
        method: 'POST',
        body: JSON.stringify(newInv)
      }, 'save new lab invoice');
      return;
    }

    const existingInv = invoices.find(inv =>
      inv.patientId === patientId &&
      (inv.status === 'unpaid' || inv.status === 'partial') &&
      (!activeEncounter || !inv.encounterId || inv.encounterId === activeEncounter.id)
    );
    if (existingInv) {
      const updatedItems = [...existingInv.items, newLabFeeItem];
      const updatedTotal = existingInv.totalAmount + resolvedPrice;
      const split = calculateCopayAndClaim(updatedTotal, provider);
      const updatedInv: Invoice = {
        ...existingInv,
        encounterId: existingInv.encounterId || activeEncounter?.id,
        billingStage: existingInv.billingStage || 'consolidated',
        items: updatedItems,
        totalAmount: updatedTotal,
        insuranceClaimAmount: split.claimAmount,
        patientCopayAmount: split.copayAmount
      };
      setInvoices(prev => prev.map(inv => inv.id === existingInv.id ? updatedInv : inv));
      trackedSync('/api/entity/invoices', {
        method: 'POST',
        body: JSON.stringify(updatedInv)
      }, 'update lab invoice');
    } else if (patient) {
      const split = calculateCopayAndClaim(resolvedPrice, provider);
      const newInv: Invoice = {
        id: `INV-${Date.now().toString().slice(-6)}`,
        patientId,
        patientName: patient.name,
        department: 'opd',
        encounterId: activeEncounter?.id,
        billingStage: 'consolidated',
        items: [newLabFeeItem],
        totalAmount: resolvedPrice,
        paidAmount: 0,
        status: resolvedPrice > 0 ? 'unpaid' : 'paid',
        createdAt: timestamp,
        insuranceProviderId: patient.insuranceProviderId,
        insuranceProviderName: provider?.name,
        insurancePolicyNumber: patient.insurancePolicyNumber,
        insuranceClaimAmount: split.claimAmount,
        patientCopayAmount: split.copayAmount,
        claimStatus: split.isCovered ? 'pending' : 'not_applicable'
      };
      setInvoices(prev => [newInv, ...prev]);
      trackedSync('/api/entity/invoices', {
        method: 'POST',
        body: JSON.stringify(newInv)
      }, 'save new lab invoice');
    }
  };

  // 5. Doctor: Prescribe Medications
  const handleAddPrescription = (patientId: string, medications: PrescriptionItem[], price: number): string => {
    const nextId = `RX-${Date.now().toString().slice(-6)}`;
    const timestamp = new Date().toISOString();
    const patient = patients.find(p => p.id === patientId);
    const provider = insuranceProviders.find(p => p.id === patient?.insuranceProviderId);

    const newRxRecord: Prescription = {
      id: nextId,
      patientId,
      patientName: patient?.name,
      department: 'opd',
      medications,
      prescribedAt: timestamp,
      status: 'pending',
      prescribedBy: displayStaffName(currentUser?.name),
      price
    };

    setPrescriptions(prev => [...prev, newRxRecord]);
    trackedSync('/api/entity/prescriptions', {
      method: 'POST',
      body: JSON.stringify(newRxRecord)
    }, 'save prescription');

    let rxTotal = 0;
    const rxInvoiceItems: InvoiceItem[] = medications.map((med, index) => {
      const itemFromInv = inventory.find(i => i.id === med.drugId);
      const baseUnitPrice = itemFromInv ? itemFromInv.unitPrice : 10;
      const resolvedUnitPrice = resolveItemTariffPrice(baseUnitPrice, itemFromInv?.code, provider, itemFromInv?.customTariffs).price;
      rxTotal += resolvedUnitPrice * med.qtyPrescribed;
      return {
        id: `ITEM-${Date.now()}-${nextId}-${index}`,
        description: `${med.drugName} - ${med.qtyPrescribed} units`,
        type: 'pharmacy',
        price: resolvedUnitPrice,
        qty: med.qtyPrescribed,
        prescriptionId: nextId,
        prescriptionItemIndex: index,
        patientCopayAmount: calculateCopayAndClaim(resolvedUnitPrice, provider).copayAmount
      };
    });

    if (patient) {
      const split = calculateCopayAndClaim(rxTotal, provider);
      const newInv: Invoice = {
        id: `INV-${nextId}`,
        patientId,
        patientName: patient.name,
        department: 'opd',
        items: rxInvoiceItems,
        totalAmount: rxTotal,
        paidAmount: 0,
        status: rxTotal > 0 ? 'unpaid' : 'paid',
        createdAt: timestamp,
        insuranceProviderId: patient.insuranceProviderId,
        insuranceProviderName: provider?.name,
        insurancePolicyNumber: patient.insurancePolicyNumber,
        insuranceClaimAmount: split.claimAmount,
        patientCopayAmount: split.copayAmount,
        claimStatus: split.isCovered ? 'pending' : 'not_applicable'
      };
      pendingPrescriptionInvoices.current.set(nextId, newInv);
    }

    return nextId;
  };

  // 6. Lab: Complete Lab Test
  const handleCompleteLabTest = (
    testId: string, 
    parameters: { name: string; value: string; range: string; unit: string }[], 
    resultNotes: string
  ) => {
    const timestamp = new Date().toISOString();
    const targetTest = labTests.find(t => t.id === testId);
    if (!targetTest) return;

    const updatedTest: LabTest = {
      ...targetTest,
      status: 'completed',
      parameters,
      resultNotes,
      completedAt: timestamp,
      conductedBy: displayStaffName(currentUser?.name)
    };
    const nextTests = labTests.map(t => t.id === testId ? updatedTest : t);
    setLabTests(nextTests);
    trackedSync('/api/entity/lab_tests', {
      method: 'POST',
      body: JSON.stringify(updatedTest)
    }, 'save completed lab result');

    const pendingCount = nextTests.filter(t => t.patientId === targetTest.patientId && t.status === 'ordered').length;
    if (pendingCount === 0) {
      const pat = patients.find(p => p.id === targetTest.patientId);
      if (pat) {
        const patientTestsAfter = nextTests.filter(t => t.patientId === pat.id);
        const isOtcOnlyLabFlow =
          patientTestsAfter.length > 0 &&
          patientTestsAfter.every(t => t.id.startsWith('L-OTC-') || t.orderedBy?.startsWith('OTC')) &&
          !consultationDrafts.some(d => d.patientId === pat.id);

        const hasPendingPharmacy = prescriptions.some(rx => rx.patientId === pat.id && rx.status === 'pending');
        const nextStatus: Patient['status'] = isOtcOnlyLabFlow
          ? hasPendingPharmacy
            ? 'waiting_pharmacy'
            : 'discharged'
          : 'waiting_consult';

        const updatedPat: Patient = { ...pat, status: nextStatus };
        setPatients(prev => prev.map(p => p.id === pat.id ? updatedPat : p));
        trackedSync('/api/entity/patients', {
          method: 'POST',
          body: JSON.stringify(updatedPat)
        }, 'update patient status after lab');
      }
    }
  };

  const applyAtomicInventoryUpdates = (serverItems: any[]) => {
    if (!Array.isArray(serverItems) || serverItems.length === 0) return;
    const itemMap = new Map<string, any>(serverItems.map(it => [it.id, it]));
    setInventory(prevInv =>
      prevInv.map(item => {
        const srv = itemMap.get(item.id);
        if (!srv) return item;
        return {
          ...item,
          bulkStock: Number(srv.bulkStock ?? item.bulkStock),
          dispensaryStock: Number(srv.dispensaryStock ?? item.dispensaryStock),
        };
      })
    );
  };

  const notifyFefoAlerts = (data: any) => {
    if (Array.isArray(data?.fefoSubstitutions) && data.fefoSubstitutions.length > 0) {
      toast.info(`FEFO selected earlier-expiring batch (${data.fefoSubstitutions.length} item${data.fefoSubstitutions.length > 1 ? 's' : ''}).`);
    }
    if (Array.isArray(data?.expiryAlerts)) {
      for (const alert of data.expiryAlerts) {
        const batchLabel = alert.batchNumber ? ` (Batch ${alert.batchNumber})` : '';
        toast.warning(
          `Expiry alert [${alert.severity}]: ${alert.name}${batchLabel} expires in ${alert.daysRemaining} day(s) (${alert.expiryDate}).`
        );
      }
    }
  };

  // 7. Pharmacist: Atomic Server-Side Dispense Prescription or Individual Item
  const handleDispensePrescription = async (prescriptionId: string, drugId?: string) => {
    const rx = prescriptions.find(p => p.id === prescriptionId);
    if (!rx) return;

    try {
      const res = await apiFetch('/api/inventory/dispense', {
        method: 'POST',
        body: JSON.stringify({ prescriptionId, drugId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        toast.error(data?.error || 'Could not dispense prescription.');
        return;
      }

      if (data.updatedItems) applyAtomicInventoryUpdates(data.updatedItems);
      if (data.prescription) {
        setPrescriptions(prevRx =>
          prevRx.map(p => (p.id === prescriptionId ? { ...p, ...data.prescription, price: Number(data.prescription.price ?? p.price) || 0 } : p))
        );
      }
      if (data.dischargedPatient) {
        setPatients(prevPat =>
          prevPat.map(p => (p.id === data.dischargedPatient.id ? { ...p, status: 'discharged' } : p))
        );
      }
      toast.success(data.isFullyDispensed ? 'Prescription dispensed and inventory deducted.' : 'Medication item dispensed.');
      notifyFefoAlerts(data);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to reach server to complete prescription dispense.');
    }
  };

  // 7b. Pharmacist: Atomic Partial Dispense with Per-Item Quantities
  const handlePartialDispensePrescription = async (
    prescriptionId: string,
    allocations: { index: number; drugId: string; qty: number }[]
  ) => {
    const rx = prescriptions.find(p => p.id === prescriptionId);
    if (!rx || !allocations || allocations.length === 0) return;

    try {
      const res = await apiFetch('/api/inventory/dispense', {
        method: 'POST',
        body: JSON.stringify({ prescriptionId, allocations }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        toast.error(data?.error || 'Could not complete partial dispense.');
        return;
      }

      if (data.updatedItems) applyAtomicInventoryUpdates(data.updatedItems);
      if (data.prescription) {
        setPrescriptions(prevRx =>
          prevRx.map(p => (p.id === prescriptionId ? { ...p, ...data.prescription, price: Number(data.prescription.price ?? p.price) || 0 } : p))
        );
      }
      if (data.dischargedPatient) {
        setPatients(prevPat =>
          prevPat.map(p => (p.id === data.dischargedPatient.id ? { ...p, status: 'discharged' } : p))
        );
      }
      toast.success(data.isFullyDispensed ? 'Remaining items dispensed cleanly.' : 'Partial dispense recorded and stock updated.');
      notifyFefoAlerts(data);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to reach server to record partial dispense.');
    }
  };

  // 7c. Pharmacist: Substitute Prescription Item with Alternative Strength/Brand
  const handleSubstitutePrescriptionItem = (
    prescriptionId: string,
    itemIndex: number,
    replacementInventoryId: string,
    newDosage?: string,
    newQtyPrescribed?: number
  ) => {
    const timestamp = new Date().toISOString();
    const rx = prescriptions.find(p => p.id === prescriptionId);
    const replacement = inventory.find(i => i.id === replacementInventoryId);
    if (!rx || !replacement) return;

    const pharmacistName = displayStaffName(currentUser?.name);
    const updatedMeds = rx.medications.map((med, idx) => {
      if (idx !== itemIndex) return med;
      const previousName = med.substitutedFrom || med.drugName;
      const replacementStrength = replacement.strengthValue
        ? `${replacement.strengthValue}${replacement.strengthUnit || ''}`
        : replacement.dosageForm || med.dosage;
      return {
        ...med,
        drugId: replacement.id,
        drugName: replacement.name,
        dosage: newDosage || replacementStrength,
        qtyPrescribed: newQtyPrescribed && newQtyPrescribed > 0 ? newQtyPrescribed : med.qtyPrescribed,
        substitutedFrom: previousName,
        requiresClinicianSignOff: true,
        substitutedAt: timestamp,
        substitutedBy: pharmacistName
      };
    });

    const updatedRx: Prescription = {
      ...rx,
      medications: updatedMeds
    };

    setPrescriptions(prevRx => prevRx.map(p => p.id === prescriptionId ? updatedRx : p));
    trackedSync('/api/entity/prescriptions', {
      method: 'POST',
      body: JSON.stringify(updatedRx)
    }, 'substitute prescription medication');

    const linkedInvoice = invoices.find(invoice =>
      invoice.patientId === rx.patientId &&
      invoice.items.some(item =>
        item.prescriptionId === prescriptionId &&
        item.prescriptionItemIndex === itemIndex &&
        item.type === 'pharmacy'
      )
    );
    if (linkedInvoice) {
      const invoiceItem = linkedInvoice.items.find(item =>
        item.prescriptionId === prescriptionId &&
        item.prescriptionItemIndex === itemIndex &&
        item.type === 'pharmacy'
      );
      if (invoiceItem && invoiceItem.price > 0) {
        const provider = insuranceProviders.find(p => p.id === linkedInvoice.insuranceProviderId);
        const updatedUnitPrice = resolveItemTariffPrice(
          replacement.unitPrice,
          replacement.code,
          provider,
          replacement.customTariffs
        ).price;
        const updatedItems = linkedInvoice.items.map(item =>
          item.id === invoiceItem.id
            ? {
                ...item,
                description: `${replacement.name} - ${updatedMeds[itemIndex].qtyPrescribed} units`,
                price: updatedUnitPrice,
                qty: updatedMeds[itemIndex].qtyPrescribed,
                patientCopayAmount: calculateCopayAndClaim(updatedUnitPrice, provider).copayAmount
              }
            : item
        );
        const updatedTotal = updatedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
        const split = calculateCopayAndClaim(updatedTotal, provider);
        const remainsDeferred =
          linkedInvoice.status === 'deferred' &&
          updatedTotal === linkedInvoice.totalAmount;
        const isPaid = linkedInvoice.paidAmount >= updatedTotal;
        const updatedInvoice: Invoice = {
          ...linkedInvoice,
          items: updatedItems,
          totalAmount: updatedTotal,
          status: remainsDeferred
            ? 'deferred'
            : isPaid
              ? 'paid'
              : linkedInvoice.paidAmount > 0
                ? 'partial'
                : 'unpaid',
          paidAt: isPaid ? linkedInvoice.paidAt : undefined,
          insuranceClaimAmount: split.claimAmount,
          patientCopayAmount: split.copayAmount
        };
        setInvoices(prev => prev.map(invoice =>
          invoice.id === updatedInvoice.id ? updatedInvoice : invoice
        ));
        trackedSync('/api/entity/invoices', {
          method: 'POST',
          body: JSON.stringify(updatedInvoice)
        }, 'update substituted medicine billing');
      }
    }
  };

  // 7d. Pharmacist: Record Medicine Labels Printed
  const handleMarkLabelsPrinted = (prescriptionId: string) => {
    const timestamp = new Date().toISOString();
    const rx = prescriptions.find(p => p.id === prescriptionId);
    if (!rx) return;
    const updatedRx: Prescription = { ...rx, labelsPrintedAt: timestamp };
    setPrescriptions(prevRx => prevRx.map(p => p.id === prescriptionId ? updatedRx : p));
    trackedSync('/api/entity/prescriptions', {
      method: 'POST',
      body: JSON.stringify(updatedRx)
    }, 'record printed labels');
  };

  // 8. Pharmacist: Request Inventory Stock Transfer (Dispensary Replenishment)
  const handleRequestTransfer = (itemId: string, qty: number) => {
    const maxNum = transfers.reduce((max, t) => {
      const m = /^TRF-(\d+)$/i.exec(t.id || '');
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, transfers.length);
    const nextId = `TRF-${String(maxNum + 1).padStart(3, '0')}`;
    const timestamp = new Date().toISOString();

    const item = inventory.find(i => i.id === itemId);
    if (!item) return;

    const newTransfer: InventoryTransfer = {
      id: nextId,
      itemId,
      itemName: item.name,
      qty,
      fromLocation: 'bulk',
      toLocation: 'dispensary',
      transferredAt: timestamp,
      transferredBy: displayStaffName(currentUser?.name),
      status: 'pending'
    };

    setTransfers(prev => [...prev, newTransfer]);
    trackedSync('/api/entity/inventory_transfers', {
      method: 'POST',
      body: JSON.stringify(newTransfer)
    }, 'request stock transfer');
  };

  // 9. Admin: Atomic Server-Side Stock Transfer Approval
  const handleApproveTransfer = async (transferId: string) => {
    const transfer = transfers.find(t => t.id === transferId);
    if (!transfer) return;

    try {
      const res = await apiFetch('/api/inventory/transfer', {
        method: 'POST',
        body: JSON.stringify({ transferId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        toast.error(data?.error || 'Could not approve stock transfer.');
        return;
      }

      if (data.updatedItem) applyAtomicInventoryUpdates([data.updatedItem]);
      if (data.transfer) {
        setTransfers(prevTrf =>
          prevTrf.map(t => (t.id === transferId ? { ...t, ...data.transfer } : t))
        );
      }
      toast.success(`Transfer ${transferId} approved (${transfer.qty} units moved to Dispensary).`);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to reach server to approve stock transfer.');
    }
  };

  const handleSaveStocktakeRecords = async (records: StocktakeRecord[]): Promise<boolean> => {
    if (!records || records.length === 0) return false;
    try {
      const res = await apiFetch('/api/inventory/stocktake', {
        method: 'POST',
        body: JSON.stringify({ records }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        toast.error(data?.error || 'Failed to save stocktake reconciliation.');
        return false;
      }

      const savedRecs: StocktakeRecord[] = Array.isArray(data.savedRecords)
        ? data.savedRecords.map((st: any) => ({
            ...st,
            costPrice: Number(st.costPrice) || 0,
            varianceValue: Number(st.varianceValue) || 0,
          }))
        : records;

      setStocktakes(prev => {
        const savedIds = new Set(savedRecs.map(r => r.id));
        return [...savedRecs, ...prev.filter(r => !savedIds.has(r.id))];
      });
      if (Array.isArray(data.updatedItems)) {
        applyAtomicInventoryUpdates(data.updatedItems);
      }
      toast.success(`Reconciled ${savedRecs.length} stocktake record${savedRecs.length > 1 ? 's' : ''} in PostgreSQL.`);
      return true;
    } catch (err: any) {
      toast.error(err?.message || 'Unable to reach server to save stocktake.');
      return false;
    }
  };

  const handleCancelTransfer = (transferId: string) => {
    setTransfers(prev => prev.filter(t => t.id !== transferId));
    trackedSync(`/api/entity/inventory_transfers/${encodeURIComponent(transferId)}`, {
      method: 'DELETE'
    }, 'cancel stock transfer');
  };

  // 10. Admin: Register New Stock Item
  const handleAddNewItem = (newItem: Omit<InventoryItem, 'id'>) => {
    let maxNum = inventory.length;
    inventory.forEach(item => {
      const m = item.id.match(/^M-(\d+)$/);
      if (m) {
        const parsed = parseInt(m[1], 10);
        if (!isNaN(parsed) && parsed > maxNum) maxNum = parsed;
      }
    });
    const nextId = `M-${String(maxNum + 1).padStart(3, '0')}`;
    const registeredItem: InventoryItem = {
      ...newItem,
      id: nextId
    };

    setInventory(prev => [...prev, registeredItem]);
    trackedSync('/api/entity/inventory_items', {
      method: 'POST',
      body: JSON.stringify({
        ...registeredItem,
        strengthValue: registeredItem.strengthValue !== undefined ? String(registeredItem.strengthValue) : undefined,
        concentration: registeredItem.concentration !== undefined ? String(registeredItem.concentration) : undefined
      })
    }, 'save inventory item');
  };

  const handleBulkAddItems = (newItems: Omit<InventoryItem, 'id'>[]) => {
    setInventory(prev => {
      let currentLength = prev.length;
      prev.forEach(item => {
        const m = item.id.match(/^M-(\d+)$/);
        if (m) {
          const parsed = parseInt(m[1], 10);
          if (!isNaN(parsed) && parsed > currentLength) currentLength = parsed;
        }
      });
      const itemsWithIds: InventoryItem[] = newItems.map(item => {
        currentLength++;
        return {
          ...item,
          id: `M-${String(currentLength).padStart(3, '0')}`
        };
      });
      itemsWithIds.forEach(registeredItem => {
        trackedSync('/api/entity/inventory_items', {
          method: 'POST',
          body: JSON.stringify({
            ...registeredItem,
            strengthValue: registeredItem.strengthValue !== undefined ? String(registeredItem.strengthValue) : undefined,
            concentration: registeredItem.concentration !== undefined ? String(registeredItem.concentration) : undefined
          })
        }, 'save bulk inventory item');
      });
      return [...prev, ...itemsWithIds];
    });
  };

  const syncInventoryItemToDb = (item: InventoryItem) => {
    trackedSync('/api/entity/inventory_items', {
      method: 'POST',
      body: JSON.stringify({
        ...item,
        strengthValue: item.strengthValue !== undefined ? String(item.strengthValue) : undefined,
        concentration: item.concentration !== undefined ? String(item.concentration) : undefined
      })
    }, 'update inventory stock');
  };

  const handleUpdateStockQuantity = (itemId: string, location: 'bulk' | 'dispensary', newQuantity: number) => {
    setInventory(prevInv => 
      prevInv.map(item => {
        if (item.id === itemId) {
          const updated: InventoryItem = {
            ...item,
            bulkStock: location === 'bulk' ? Math.max(0, newQuantity) : item.bulkStock,
            dispensaryStock: location === 'dispensary' ? Math.max(0, newQuantity) : item.dispensaryStock
          };
          syncInventoryItemToDb(updated);
          return updated;
        }
        return item;
      })
    );
  };

  const handleUpdateInventoryItem = (updatedItem: InventoryItem) => {
    setInventory(prevInv => 
      prevInv.map(item => item.id === updatedItem.id ? updatedItem : item)
    );
    syncInventoryItemToDb(updatedItem);
  };

  // 11. Billing: Process Invoice Payment
  const handlePayInvoice = (
    invoiceId: string,
    amountPaid: number,
    discountAmount?: number,
    paymentMethod?: string,
    waiverReason?: string
  ) => {
    const timestamp = new Date().toISOString();
    const targetInv = invoices.find(i => i.id === invoiceId);
    if (!targetInv) return;

    const discount = Number(discountAmount) || 0;
    const paid = Number(amountPaid) || 0;
    const updatedPaid = Number(targetInv.paidAmount) + paid;
    const adjustedTotal = Math.max(0, Number(targetInv.totalAmount) - discount);
    const isFullyPaid = updatedPaid >= adjustedTotal;

    const reasonSuffix = waiverReason && waiverReason.trim() ? ` (Waiver: ${waiverReason.trim()})` : '';
    const newInstallment = {
      id: `INST-${Date.now()}`,
      amount: paid,
      date: timestamp,
      method: paymentMethod || 'Cash',
      notes: `${isFullyPaid ? 'Final Settlement' : 'Partial Payment Installment'}${reasonSuffix}`
    };

    const existingHistory = targetInv.paymentHistory || [];
    const updatedInvoice: Invoice = {
      ...targetInv,
      totalAmount: adjustedTotal,
      paidAmount: updatedPaid,
      discountAmount: (Number(targetInv.discountAmount) || 0) + discount,
      waiverReason: waiverReason?.trim() || targetInv.waiverReason,
      paymentMethod: paymentMethod || targetInv.paymentMethod,
      status: isFullyPaid ? 'paid' : 'partial',
      paidAt: isFullyPaid ? timestamp : undefined,
      paymentHistory: [...existingHistory, newInstallment]
    };

    setInvoices(prevInv => prevInv.map(inv => inv.id === invoiceId ? updatedInvoice : inv));
    trackedSync('/api/entity/invoices', {
      method: 'POST',
      body: JSON.stringify(updatedInvoice)
    }, 'record invoice payment');

    if (isFullyPaid) {
      const hasPendingRx = prescriptions.some(r => r.patientId === targetInv.patientId && r.status === 'pending');
      const targetPatient = patients.find(p => p.id === targetInv.patientId);
      if (targetPatient) {
        let nextStatus: Patient['status'];
        switch (targetInv.billingStage) {
          case 'consultation':
            nextStatus = targetPatient.screeningCompletedAt ? 'waiting_consult' : 'waiting_triage';
            break;
          case 'lab':
            nextStatus = 'waiting_lab';
            break;
          case 'pharmacy':
            nextStatus = 'waiting_pharmacy';
            break;
          case 'procedure':
          case 'consolidated':
          default:
            nextStatus = hasPendingRx ? 'waiting_pharmacy' : 'discharged';
            break;
        }
        const updatedPatient: Patient = {
          ...targetPatient,
          status: nextStatus
        };
        setPatients(prevPat => prevPat.map(p => p.id === targetPatient.id ? updatedPatient : p));
        trackedSync('/api/entity/patients', {
          method: 'POST',
          body: JSON.stringify(updatedPatient)
        }, 'update patient status after payment');
      }
    }
  };

  // 11b. Billing: Convert Invoice to Deferred / Pay Later Credit Account
  const handleDeferInvoice = (
    invoiceId: string, 
    dueDate: string, 
    guarantorName: string, 
    guarantorPhone: string, 
    deferredNotes: string
  ) => {
    const targetInv = invoices.find(i => i.id === invoiceId);
    if (!targetInv) return;
    const updatedInvoice: Invoice = {
      ...targetInv,
      status: 'deferred',
      dueDate,
      guarantorName,
      guarantorPhone,
      deferredNotes
    };
    setInvoices(prevInv => prevInv.map(inv => inv.id === invoiceId ? updatedInvoice : inv));
    trackedSync('/api/entity/invoices', {
      method: 'POST',
      body: JSON.stringify(updatedInvoice)
    }, 'defer invoice');
  };

  // 11c. Billing: Void Invoice
  const handleVoidInvoice = (invoiceId: string, voidReason: string) => {
    const targetInv = invoices.find(i => i.id === invoiceId);
    if (!targetInv) return;
    const timestamp = new Date().toISOString();
    const updatedInvoice: Invoice = {
      ...targetInv,
      status: 'voided',
      voidedAt: timestamp,
      voidReason
    };
    setInvoices(prevInv => prevInv.map(inv => inv.id === invoiceId ? updatedInvoice : inv));
    trackedSync('/api/entity/invoices', {
      method: 'POST',
      body: JSON.stringify(updatedInvoice)
    }, 'void invoice');
  };

  // 11d. Billing: Void Financial Transaction
  const handleVoidTransaction = (transactionId: string, voidReason: string) => {
    const targetTrx = transactions.find(t => t.id === transactionId);
    if (!targetTrx) return;
    const timestamp = new Date().toISOString();
    const updatedTrx: FinancialTransaction = {
      ...targetTrx,
      isVoided: true,
      voidedAt: timestamp,
      voidReason
    };
    setTransactions(prevTrx => prevTrx.map(t => t.id === transactionId ? updatedTrx : t));
    trackedSync('/api/entity/financial_transactions', {
      method: 'POST',
      body: JSON.stringify(updatedTrx)
    }, 'void transaction');
  };

  // 11e. Billing: Update Invoice Items & Quantities (for pay later / quantity adjustments)
  const handleUpdateInvoiceItems = (invoiceId: string, updatedItems: InvoiceItem[]) => {
    const targetInvoice = invoices.find(i => i.id === invoiceId);
    if (!targetInvoice) return;

    const newTotal = updatedItems.reduce((sum, item) => sum + (item.price * item.qty), 0);
    let newStatus = targetInvoice.status;
    if (targetInvoice.paidAmount >= newTotal && newTotal > 0) {
      newStatus = 'paid';
    } else if (targetInvoice.paidAmount > 0 && targetInvoice.paidAmount < newTotal) {
      newStatus = 'partial';
    } else if (targetInvoice.paidAmount === 0 && targetInvoice.status === 'paid') {
      newStatus = 'unpaid';
    }
    const provider = insuranceProviders.find(p => p.id === targetInvoice.insuranceProviderId);
    const split = calculateCopayAndClaim(newTotal, provider);

    const updatedInvoice: Invoice = {
      ...targetInvoice,
      items: updatedItems,
      totalAmount: newTotal,
      status: newStatus,
      insuranceClaimAmount: split.claimAmount,
      patientCopayAmount: split.copayAmount
    };

    setInvoices(prev => prev.map(inv => inv.id === invoiceId ? updatedInvoice : inv));
    trackedSync('/api/entity/invoices', {
      method: 'POST',
      body: JSON.stringify(updatedInvoice)
    }, 'update invoice items');

    // Sync associated pending prescription for this patient if pharmacy items changed
    if (targetInvoice.patientId) {
      prescriptions.forEach(rx => {
        if (rx.patientId === targetInvoice.patientId && rx.status === 'pending') {
          const pharmacyItems = updatedItems.filter(i => i.type === 'pharmacy');
          const updatedMeds = rx.medications.map(med => {
            const matchedItem = pharmacyItems.find(pItem =>
              pItem.description.toLowerCase().includes(med.drugName.toLowerCase()) ||
              med.drugName.toLowerCase().includes(pItem.description.toLowerCase())
            );
            if (matchedItem) {
              return { ...med, qtyPrescribed: matchedItem.qty };
            }
            return med;
          });
          const newRxPrice = updatedMeds.reduce((sum, m) => {
            const invMatch = inventory.find(i => i.id === m.drugId);
            return sum + (m.qtyPrescribed * (invMatch ? invMatch.unitPrice : 10));
          }, 0);
          const updatedRx: Prescription = { ...rx, medications: updatedMeds, price: newRxPrice };
          setPrescriptions(prevRx => prevRx.map(r => r.id === rx.id ? updatedRx : r));
          trackedSync('/api/entity/prescriptions', {
            method: 'POST',
            body: JSON.stringify(updatedRx)
          }, 'sync updated prescription');
        }
      });
    }
  };

  // 11e-2. Billing: Assign or Switch Insurance Provider for an Invoice
  const handleUpdateInvoiceInsurance = (
    invoiceId: string, 
    providerId: string, 
    policyNumber?: string
  ) => {
    const targetInv = invoices.find(inv => inv.id === invoiceId);
    if (!targetInv) return;
    const provider = insuranceProviders.find(p => p.id === providerId);
    const split = calculateCopayAndClaim(targetInv.totalAmount, provider);
    const updatedInv: Invoice = {
      ...targetInv,
      insuranceProviderId: providerId,
      insuranceProviderName: provider && provider.type !== 'cash' ? provider.name : undefined,
      insurancePolicyNumber: policyNumber ?? targetInv.insurancePolicyNumber,
      insuranceClaimAmount: split.claimAmount,
      patientCopayAmount: split.copayAmount,
      claimStatus: split.isCovered ? (targetInv.claimStatus && targetInv.claimStatus !== 'not_applicable' ? targetInv.claimStatus : 'pending') : 'not_applicable'
    };
    setInvoices(prev => prev.map(inv => inv.id === invoiceId ? updatedInv : inv));
    trackedSync('/api/entity/invoices', {
      method: 'POST',
      body: JSON.stringify(updatedInv)
    }, 'update invoice insurance');
  };

  // 11. Billing: Create Direct OTC Sale (Medicines and/or Lab Tests without Consultation)
  const buildLabTemplateParams = (testName: string): { name: string; value: string; range: string; unit: string }[] => {
    if (testName.includes('Malaria')) {
      return [{ name: 'P. falciparum Antigen', value: '', range: 'Negative', unit: '' }];
    }
    if (testName.includes('Count') || testName.includes('CBC')) {
      return [
        { name: 'White Blood Cells (WBC)', value: '', range: '4.0 - 11.0', unit: '10^3/uL' },
        { name: 'Red Blood Cells (RBC)', value: '', range: '4.5 - 5.9', unit: '10^6/uL' },
        { name: 'Hemoglobin (Hb)', value: '', range: '13.5 - 17.5', unit: 'g/dL' },
        { name: 'Platelets', value: '', range: '150 - 450', unit: '10^3/uL' },
      ];
    }
    if (testName.includes('Sugar') || testName.includes('RBS')) {
      return [{ name: 'Random Blood Glucose', value: '', range: '70 - 140', unit: 'mg/dL' }];
    }
    if (testName.includes('Urinalysis')) {
      return [
        { name: 'Urine Leukocytes', value: '', range: 'Negative', unit: '' },
        { name: 'Urine Glucose', value: '', range: 'Negative', unit: '' },
        { name: 'Urine Protein', value: '', range: 'Negative', unit: '' },
      ];
    }
    if (testName.includes('Widal')) {
      return [
        { name: 'S. typhi O Titre', value: '', range: '< 1:80', unit: '' },
        { name: 'S. typhi H Titre', value: '', range: '< 1:80', unit: '' },
      ];
    }
    return [{ name: 'Specimen Evaluation', value: '', range: 'Normal', unit: '' }];
  };

  const handleCreateDirectOtcOrder = (
    patientId: string,
    patientName: string,
    medicineItems: { drugId: string; drugName: string; qty: number; unitPrice: number }[],
    labItems: { testName: string; unitPrice: number }[],
    isInstantPayment: boolean,
    paymentMethod: string = 'Cash'
  ) => {
    const timestamp = new Date().toISOString();
    const nowMs = Date.now();
    const medsTotal = medicineItems.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
    const labsTotal = labItems.reduce((sum, l) => sum + l.unitPrice, 0);

    const finalPatientId = patientId || `P-OTC-${nowMs.toString().slice(-5)}`;
    const finalPatientName = patientName || 'Walk-in OTC Customer';
    const nextStatus: Patient['status'] = labItems.length > 0 ? 'waiting_lab' : 'waiting_pharmacy';

    const existingPatient = patients.find(p => p.id === finalPatientId);
    if (!existingPatient) {
      const newWalkInPatient: Patient = {
        id: finalPatientId,
        name: finalPatientName,
        age: 30,
        gender: 'Male',
        phone: 'N/A',
        address: labItems.length > 0 && medicineItems.length === 0 ? 'OTC Walk-in Lab' : 'OTC Walk-in',
        registeredAt: timestamp,
        status: nextStatus
      };
      setPatients(prev => [newWalkInPatient, ...prev]);
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify(newWalkInPatient)
      }, 'save OTC patient');
    } else {
      const updatedPatient: Patient = { ...existingPatient, status: nextStatus };
      setPatients(prev => prev.map(p => p.id === finalPatientId ? updatedPatient : p));
      trackedSync('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify(updatedPatient)
      }, 'update OTC patient status');
    }

    const invoiceItems: InvoiceItem[] = [
      ...medicineItems.map((i, idx) => ({
        id: `ITEM-OTC-${nowMs}-${idx}`,
        description: `${i.drugName} (OTC Direct)`,
        type: 'pharmacy' as const,
        price: i.unitPrice,
        qty: i.qty,
        prescriptionId: medicineItems.length > 0 ? `RX-OTC-${nowMs.toString().slice(-6)}` : undefined,
        prescriptionItemIndex: idx
      })),
      ...labItems.map((l, idx) => ({
        id: `ITEM-OTC-LAB-${nowMs}-${idx}`,
        description: `${l.testName} (OTC Lab Order)`,
        type: 'lab' as const,
        price: l.unitPrice,
        qty: 1
      })),
    ];

    const invoiceSuffix = nowMs.toString().slice(-6);
    const invoiceId = `INV-OTC-${invoiceSuffix}`;
    const invoicesToCreate: Invoice[] = [];
    if (medicineItems.length > 0) {
      const zeroCost = medsTotal <= 0;
      invoicesToCreate.push({
        id: invoiceId,
        patientId: finalPatientId,
        patientName: finalPatientName,
        department: 'otc',
        items: invoiceItems.filter(item => item.type === 'pharmacy'),
        totalAmount: medsTotal,
        paidAmount: isInstantPayment || zeroCost ? medsTotal : 0,
        status: isInstantPayment || zeroCost ? 'paid' : 'unpaid',
        createdAt: timestamp,
        paidAt: isInstantPayment && !zeroCost ? timestamp : undefined,
        paymentMethod: isInstantPayment && !zeroCost ? paymentMethod : undefined,
        paymentHistory: isInstantPayment && !zeroCost ? [{
          id: `INST-${nowMs}-MED`,
          amount: medsTotal,
          date: timestamp,
          method: paymentMethod,
          notes: 'OTC Medicine Sale Settlement'
        }] : []
      });
    }
    if (labItems.length > 0) {
      const zeroCost = labsTotal <= 0;
      invoicesToCreate.push({
        id: medicineItems.length > 0 ? `INV-OTC-LAB-${invoiceSuffix}` : invoiceId,
        patientId: finalPatientId,
        patientName: finalPatientName,
        department: 'otc',
        items: invoiceItems.filter(item => item.type === 'lab'),
        totalAmount: labsTotal,
        paidAmount: isInstantPayment || zeroCost ? labsTotal : 0,
        status: isInstantPayment || zeroCost ? 'paid' : 'unpaid',
        createdAt: timestamp,
        paidAt: isInstantPayment && !zeroCost ? timestamp : undefined,
        paymentMethod: isInstantPayment && !zeroCost ? paymentMethod : undefined,
        paymentHistory: isInstantPayment && !zeroCost ? [{
          id: `INST-${nowMs}-LAB`,
          amount: labsTotal,
          date: timestamp,
          method: paymentMethod,
          notes: 'OTC Lab Order Settlement'
        }] : []
      });
    }

    setInvoices(prev => [...invoicesToCreate, ...prev]);
    invoicesToCreate.forEach(invoice => {
      trackedSync('/api/entity/invoices', {
        method: 'POST',
        body: JSON.stringify(invoice)
      }, 'save OTC invoice');
    });

    if (medicineItems.length > 0) {
      const prescriptionMeds: PrescriptionItem[] = medicineItems.map(i => ({
        drugId: i.drugId,
        drugName: i.drugName,
        dosage: 'OTC Direct Sale',
        frequency: 'As directed',
        duration: 'N/A',
        qtyPrescribed: i.qty,
        qtyDispensed: 0
      }));

      const rxId = `RX-OTC-${nowMs.toString().slice(-6)}`;
      const newPrescription: Prescription = {
        id: rxId,
        patientId: finalPatientId,
        patientName: finalPatientName,
        department: 'otc',
        medications: prescriptionMeds,
        prescribedAt: timestamp,
        status: 'pending',
        prescribedBy: `OTC Sale (${isInstantPayment ? 'Paid at Cashier' : 'Pay Later'})`,
        price: medsTotal
      };

      setPrescriptions(prev => [newPrescription, ...prev]);
      trackedSync('/api/entity/prescriptions', {
        method: 'POST',
        body: JSON.stringify(newPrescription)
      }, 'save OTC prescription');
    }

    if (labItems.length > 0) {
      const createdLabOrders: LabTest[] = labItems.map((l, idx) => ({
        id: `L-OTC-${nowMs.toString().slice(-6)}-${idx + 1}`,
        patientId: finalPatientId,
        testName: l.testName,
        status: 'ordered',
        orderedAt: timestamp,
        parameters: buildLabTemplateParams(l.testName),
        orderedBy: `OTC Direct Lab (${isInstantPayment ? 'Paid at Cashier' : 'Pay Later'})`,
        price: l.unitPrice
      }));

      setLabTests(prev => [...createdLabOrders, ...prev]);
      createdLabOrders.forEach((order) => {
        trackedSync('/api/entity/lab_tests', {
          method: 'POST',
          body: JSON.stringify(order)
        }, 'save OTC lab order');
      });
    }

    if (isInstantPayment) {
      const otcTransactions: FinancialTransaction[] = [
        ...(medsTotal > 0 ? [{
          id: `TRX-${nowMs}-MED`,
          type: 'income' as const,
          category: 'pharmacy' as const,
          amount: medsTotal,
          description: `OTC Medicine Sale Settlement (${finalPatientName}) via ${paymentMethod}`,
          date: timestamp,
          paymentMethod,
          referenceId: invoiceId
        }] : []),
        ...(labsTotal > 0 ? [{
          id: `TRX-${nowMs}-LAB`,
          type: 'income' as const,
          category: 'lab' as const,
          amount: labsTotal,
          description: `OTC Lab Order Settlement (${finalPatientName}) via ${paymentMethod}`,
          date: timestamp,
          paymentMethod,
          referenceId: medicineItems.length > 0 ? `INV-OTC-LAB-${invoiceSuffix}` : invoiceId
        }] : [])
      ];
      setTransactions(prev => [...otcTransactions, ...prev]);
      otcTransactions.forEach(transaction => {
        trackedSync('/api/entity/financial_transactions', {
          method: 'POST',
          body: JSON.stringify(transaction)
        }, 'record OTC transaction');
      });
    }
  };

  const handleCreateDirectMedicineSale = (
    patientId: string,
    patientName: string,
    items: { drugId: string; drugName: string; qty: number; unitPrice: number }[],
    isInstantPayment: boolean,
    paymentMethod: string = 'Cash'
  ) => {
    handleCreateDirectOtcOrder(patientId, patientName, items, [], isInstantPayment, paymentMethod);
  };

  // 12. Billing: Record generic clinical income/expense transactions
  const handleAddTransaction = (transaction: Omit<FinancialTransaction, 'id' | 'date'>) => {
    const maxNum = transactions.reduce((max, t) => {
      const m = /^T-(\d+)$/i.exec(t.id || '');
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0);
    const nextId = `T-${String(maxNum + 1).padStart(3, '0')}`;
    const todayDate = new Date().toISOString().slice(0, 10);

    const loggedTrf: FinancialTransaction = {
      ...transaction,
      id: nextId,
      date: todayDate
    };

    setTransactions(prev => [...prev, loggedTrf]);
    trackedSync('/api/entity/financial_transactions', {
      method: 'POST',
      body: JSON.stringify(loggedTrf)
    }, 'record financial transaction');
  };

  // --- Summary Counts ---
  const counts = {
    triage: patients.filter(p => p.status === 'waiting_triage').length,
    consult: patients.filter(p => {
      if (p.status === 'waiting_consult') return true;
      if (p.status === 'waiting_lab') {
        const patientLabs = labTests.filter(l => l.patientId === p.id);
        const isOtcOnly =
          patientLabs.length > 0 &&
          patientLabs.every(l => l.id.startsWith('L-OTC-') || l.orderedBy?.startsWith('OTC')) &&
          !consultationDrafts.some(d => d.patientId === p.id);
        if (isOtcOnly) return false;
        return patientLabs.length > 0 && patientLabs.some(l => l.status === 'completed');
      }
      return false;
    }).length,
    lab: labTests.filter(t => t.status === 'ordered').length + patients.filter(p => p.status === 'waiting_lab' && !labTests.some(t => t.patientId === p.id && t.status === 'ordered')).length,
    pharmacy: patients.filter(p => p.status === 'waiting_pharmacy').length,
    billing: invoices.filter(i => i.status === 'unpaid' || i.status === 'partial').length,
    lowStock:
      inventory.filter(i => i.dispensaryStock <= i.minThreshold || i.bulkStock <= i.minThreshold * 3).length +
      transfers.filter(t => t.status === 'pending').length
  };

  const ADMIN_SUBTAB_LABELS: Record<string, string> = {
    dashboard: 'Dashboard',
    patients: 'All Patients',
    inventory_list: 'Stock Management',
    transfers: 'Transfers',
    procurement: 'Procurement',
    lpos: 'Purchase Orders (LPOs)',
    vendors: 'Vendors',
    stocktake: 'Stocktake',
    reports: 'Finance & P&L',
    clinical_reports: 'Clinical Reports',
    payroll: 'Staff & Payroll',
    expenses: 'Expenses',
    add_item: 'Add / Edit Stock',
    settings: 'Clinic Setup',
  };

  if (isAuthInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground font-body">
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm text-muted-foreground shadow-sm"
        >
          <RefreshCw className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  if (!isClinicConfigured) {
    return (
      <>
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading setup wizard...</div>}>
          <ClinicOnboardingWizard
            onComplete={handleCompleteOnboarding}
          />
        </Suspense>
        <ToastViewport />
      </>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginScreen
          staffUsers={staffUsers}
          clinicSettings={clinicSettings}
          onLogin={handleLogin}
          onUpdateStaffPassword={handleResetStaffPassword}
          logoutNotice={logoutNotice}
        />
        <ToastViewport />
      </>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-[#e8eaf6] font-sans antialiased selection:bg-[#7c5cf0] selection:text-white">
      {/* Sidebar and Mobile navigation switcher */}
      <RoleHeader 
        currentRole={currentRole} 
        onRoleChange={(role) => {
          if (role === 'admin') setAdminTab('dashboard');
          if (role === 'stock_manager') setStockTab('inventory_list');
          if (role === 'nurse') setNurseTab('register');
          handleNavigateRole(role);
        }} 
        counts={counts}
        clinicSettings={clinicSettings}
        onOpenSettings={!currentUser || canUserAccessModule(currentUser, 'admin') ? handleOpenSettings : undefined}
        onOpenMessaging={() => setIsMessagingOpen(true)}
        onOpenPatientsDirectory={() => {
          if (!currentUser || canUserAccessModule(currentUser, 'admin')) {
            handleNavigateRole('admin');
            setAdminTab('patients');
          } else {
            handleNavigateRole('nurse');
            setNurseTab('all_patients');
          }
        }}
        isPatientsDirectoryActive={
          (currentRole === 'admin' && adminTab === 'patients') ||
          (currentRole === 'nurse' && nurseTab === 'all_patients')
        }
        totalPatientsCount={patients.length}
        unreadMessageCount={unreadMessageCount}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        onGoBack={handleGoBack}
        onGoForward={handleGoForward}
        previousRoleLabel={previousRoleLabel}
        nextRoleLabel={nextRoleLabel}
        currentUser={currentUser}
        onLogout={() => handleLogout()}
      />

      {/* Main Content Workspace Pane */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Sleek Top Header */}
        {(() => {
          const activeConsultPatient =
            currentRole === 'doctor' && consultPatientId
              ? patients.find((p) => p.id === consultPatientId) || null
              : null;

          return (
            <header className="min-h-16 py-2 bg-white/95 dark:bg-[#151a33]/95 backdrop-blur-xs border-b border-[#d9dcee] dark:border-[#2c3262] px-4 sm:px-8 flex items-center justify-between gap-3 flex-wrap shrink-0 sticky top-0 z-20">
              <div className="flex items-center gap-3 min-w-0">
                {/* Browser-style Back & Forward Navigation Buttons */}
                <div className="hidden sm:flex items-center gap-1 bg-[#f4f5fb] dark:bg-[#0b0e1f] p-1 rounded-[10px] border border-[#d9dcee] dark:border-[#2c3262] shrink-0">
                  <button
                    type="button"
                    onClick={handleGoBack}
                    disabled={!canGoBack}
                    className="p-1.5 rounded-[8px] bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#ede9fe]/50 dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] disabled:opacity-30 disabled:hover:bg-white dark:disabled:hover:bg-[#151a33] disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
                    title={previousRoleLabel ? `Back to ${previousRoleLabel} (Alt + Left)` : "Navigate Back"}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleGoForward}
                    disabled={!canGoForward}
                    className="p-1.5 rounded-[8px] bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] hover:bg-[#ede9fe]/50 dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] disabled:opacity-30 disabled:hover:bg-white dark:disabled:hover:bg-[#151a33] disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
                    title={nextRoleLabel ? `Forward to ${nextRoleLabel} (Alt + Right)` : "Navigate Forward"}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="h-5 w-px bg-[#d9dcee] dark:bg-[#2c3262] mx-0.5 hidden sm:block shrink-0"></div>

                {activeConsultPatient ? (
                  <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
                        isConsultHistoryOpen
                          ? setIsConsultHistoryOpen(false)
                          : setConsultPatientId(null)
                      }
                      className="px-3 py-1.5 rounded-[9px] border border-[#b9bfdc] dark:border-[#3a4180] bg-transparent hover:bg-[#f0f2fa] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] font-semibold text-xs sm:text-[13px] inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      {isConsultHistoryOpen ? '← Back to consultation' : '← Patient queue'}
                    </button>

                    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm truncate">
                      {isConsultHistoryOpen ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setIsConsultHistoryOpen(false)}
                            className="text-[#4a5072] dark:text-[#b4bad6] hover:text-[#1a1d33] dark:hover:text-white font-medium truncate cursor-pointer"
                          >
                            Consultation
                          </button>
                          <span aria-hidden="true" className="text-[#4a5072] dark:text-[#b4bad6]">›</span>
                          <span className="font-bold text-[#1a1d33] dark:text-white truncate">
                            Patient History
                          </span>
                        </>
                      ) : (
                        <span className="font-bold text-[#1a1d33] dark:text-white truncate">
                          Consultation
                        </span>
                      )}
                    </nav>
                  </div>
                ) : (
                  <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm truncate">
                    <span className="text-[#4a5072] dark:text-[#b4bad6] font-medium truncate">
                      {ROLE_LABELS[currentRole]}
                    </span>
                    <span aria-hidden="true" className="text-[#4a5072] dark:text-[#b4bad6]">›</span>
                    <span className="font-bold text-[#1a1d33] dark:text-white truncate">
                      {currentRole === 'admin'
                        ? ADMIN_SUBTAB_LABELS[adminTab] || 'Dashboard'
                        : currentRole === 'stock_manager'
                        ? ADMIN_SUBTAB_LABELS[stockTab] || 'Stock Management'
                        : currentRole === 'nurse'
                        ? nurseTab === 'all_patients'
                          ? 'All Patients'
                          : 'Registration & Vitals'
                        : currentRole === 'doctor'
                        ? 'Clinical Queue'
                        : currentRole === 'lab_tech'
                        ? 'Lab Diagnostics'
                        : currentRole === 'billing'
                        ? 'Cashier & Ledger'
                        : 'Dispensing Queue'}
                    </span>
                  </nav>
                )}
              </div>

              {activeConsultPatient && (
                <div className="ml-auto flex items-center gap-2.5 flex-wrap justify-end text-xs sm:text-[13px] text-[#4a5072] dark:text-[#b4bad6]">
                  <b className="text-[#1a1d33] dark:text-[#e8eaf6] text-[14px] sm:text-[16px]">
                    {activeConsultPatient.name}
                  </b>
                  <span className="tabular-nums whitespace-nowrap">
                    {activeConsultPatient.age} {activeConsultPatient.ageUnit === 'months' ? 'mos' : 'yrs'} · {activeConsultPatient.gender}
                  </span>
                  <span className="border border-[#5b3fd0] dark:border-[#c4b5fd] text-[#5b3fd0] dark:text-[#c4b5fd] rounded-[6px] px-2 py-0.5 text-[11px] sm:text-[12px] font-bold font-mono tabular-nums whitespace-nowrap">
                    {activeConsultPatient.id}
                  </span>
                </div>
              )}
            </header>
          );
        })()}

        {/* Main Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {syncFailures.length > 0 && (
            <div className="mb-4 rounded-[12px] border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950 dark:text-amber-100">
              <div className="min-w-0">
                <p className="font-bold">
                  {syncFailures.length} database write{syncFailures.length > 1 ? 's' : ''} pending sync
                </p>
                <p className="text-[11px] opacity-85 truncate">
                  Last issue ({syncFailures[syncFailures.length - 1].label}): {syncFailures[syncFailures.length - 1].error}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isRetryingSync}
                  onClick={async () => {
                    setIsRetryingSync(true);
                    await retryAllSyncFailures();
                    setIsRetryingSync(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold cursor-pointer transition-colors"
                >
                  {isRetryingSync ? 'Retrying...' : 'Retry All'}
                </button>
                <button
                  type="button"
                  onClick={() => syncFromPostgres()}
                  className="px-3 py-1.5 rounded-lg border border-amber-400 dark:border-amber-700 bg-white dark:bg-[#151a33] hover:bg-amber-100/60 dark:hover:bg-amber-900/30 font-semibold cursor-pointer transition-colors"
                >
                  Re-sync
                </button>
                <button
                  type="button"
                  onClick={clearAllSyncFailures}
                  className="px-2.5 py-1.5 rounded-lg hover:bg-amber-200/60 dark:hover:bg-amber-900/40 font-semibold cursor-pointer transition-colors"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
          {/* Dynamic Workplace Screen Rendering */}
          <div className="min-h-[500px]">
            <Suspense
              fallback={
                <div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-8 text-center text-xs font-semibold text-[#4a5072] dark:text-[#b4bad6]">
                  Loading workspace module...
                </div>
              }
            >
            {currentRole === 'nurse' && (
              <NurseTriage 
                patients={patients} 
                vitals={vitals} 
                onRegisterPatient={handleRegisterPatient}
                onRecordVitals={handleRecordVitals}
                onSaveTriageDraft={handleSaveTriageDraft}
                onInitiateTriage={handleInitiateTriage}
                onRemoveTriagePatient={handleRemoveTriagePatient}
                recordedByName={displayStaffName(currentUser?.name)}
                insuranceProviders={insuranceProviders}
                artClients={artClients}
                artVisits={artVisits}
                onAddArtClient={handleAddArtClient}
                onUpdateArtClient={handleUpdateArtClient}
                onAddArtVisit={handleAddArtVisit}
                fpClients={fpClients}
                fpVisits={fpVisits}
                isLoadingData={isSyncingFromPostgres}
                onAddFpClient={handleAddFpClient}
                onUpdateFpClient={handleUpdateFpClient}
                onAddFpVisit={handleAddFpVisit}
                inventory={inventory}
                currency={clinicSettings.currency}
                clinicName={clinicSettings.clinicName}
                clinicSettings={clinicSettings}
                activeTabProp={nurseTab}
                onActiveTabChange={(tab) => setNurseTab(tab as typeof nurseTab)}
              />
            )}

            {currentRole === 'doctor' && (
              <DoctorConsult 
                patients={patients}
                vitals={vitals}
                consultations={consultations}
                labTests={labTests}
                prescriptions={prescriptions}
                inventory={inventory}
                insuranceProviders={insuranceProviders}
                onAddConsultation={handleAddConsultation}
                currentUserName={currentUser?.name}
                onCancelConsultationQueue={handleCancelConsultationQueue}
                onAmendConsultation={handleAmendConsultation}
                onAddLabOrder={handleAddLabOrder}
                onAddPrescription={handleAddPrescription}
                symptomsList={symptomsList}
                diagnosesList={diagnosesList}
                consultationDrafts={consultationDrafts}
                onSaveConsultationDraft={handleSaveConsultationDraft}
                onClearConsultationDraft={handleClearConsultationDraft}
                onSendToLab={handleSendToLab}
                currency={clinicSettings.currency}
                consultationFee={clinicSettings.defaultConsultationFee}
                clinicSettings={clinicSettings}
                invoices={invoices}
                encounters={encounters}
                selectedPatientId={consultPatientId}
                onSelectPatientId={(id) => {
                  setConsultPatientId(id);
                  setIsConsultHistoryOpen(false);
                }}
                isHistoryOpen={isConsultHistoryOpen}
                onHistoryOpenChange={setIsConsultHistoryOpen}
              />
            )}

            {currentRole === 'lab_tech' && (
              <LabModule 
                labTests={labTests}
                patients={patients}
                invoices={invoices}
                encounters={encounters}
                clinicSettings={clinicSettings}
                currency={clinicSettings.currency}
                onCompleteLabTest={handleCompleteLabTest}
                onSaveLabCatalog={handleSaveLabCatalog}
                onAddLabOrder={handleAddLabOrder}
              />
            )}

            {currentRole === 'pharmacist' && (
              <PharmacyModule 
                prescriptions={prescriptions}
                patients={patients}
                inventory={inventory}
                invoices={invoices}
                transfers={transfers}
                lpos={lpos}
                vendors={vendors}
                vendorQuotes={vendorQuotes}
                clinicSettings={clinicSettings}
                currentUser={currentUser}
                onDispensePrescription={handleDispensePrescription}
                onPartialDispensePrescription={handlePartialDispensePrescription}
                onSubstitutePrescriptionItem={handleSubstitutePrescriptionItem}
                onMarkLabelsPrinted={handleMarkLabelsPrinted}
                onRequestTransfer={handleRequestTransfer}
                onCancelTransfer={handleCancelTransfer}
                onCreateLPOs={handleCreateLPOs}
                onUpdateLPOStatus={handleUpdateLPOStatus}
                currency={clinicSettings.currency}
              />
            )}

            {currentRole === 'billing' && (
              <BillingFinance 
                invoices={invoices}
                patients={patients}
                transactions={transactions}
                inventory={inventory}
                consultations={consultations}
                staffMembers={staffMembers}
                recurringExpenses={recurringExpenses}
                insuranceProviders={insuranceProviders}
                paymentMethods={paymentMethods}
                cashierShifts={cashierShifts}
                currentUser={currentUser}
                onOpenCashierShift={handleOpenCashierShift}
                onCloseCashierShift={handleCloseCashierShift}
                onPayInvoice={handlePayInvoice}
                onDeferInvoice={handleDeferInvoice}
                onVoidInvoice={handleVoidInvoice}
                onVoidTransaction={handleVoidTransaction}
                onAddTransaction={handleAddTransaction}
                onUpdateInvoiceItems={handleUpdateInvoiceItems}
                onUpdateInvoiceInsurance={handleUpdateInvoiceInsurance}
                onUpdateInvoiceClaimStatus={handleUpdateInvoiceClaimStatus}
                onBatchSubmitClaims={handleBatchSubmitClaims}
                onCreateDirectMedicineSale={handleCreateDirectMedicineSale}
                onCreateDirectOtcOrder={handleCreateDirectOtcOrder}
                onAddStaffMember={handleAddStaffMember}
                onUpdateStaffMember={handleUpdateStaffMember}
                onAddRecurringExpense={handleAddRecurringExpense}
                onUpdateRecurringExpense={handleUpdateRecurringExpense}
                onDeleteRecurringExpense={handleDeleteRecurringExpense}
                currency={clinicSettings.currency}
                clinicName={clinicSettings.clinicName}
                clinicSettings={clinicSettings}
              />
            )}

            {currentRole === 'stock_manager' && (
              <InventoryManager
                mode="stock"
                currentUser={currentUser}
                inventory={inventory}
                transfers={transfers}
                vendors={vendors}
                vendorQuotes={vendorQuotes}
                lpos={lpos}
                onAddTransaction={handleAddTransaction}
                onAddNewItem={handleAddNewItem}
                onBulkAddItems={handleBulkAddItems}
                onUpdateStockQuantity={handleUpdateStockQuantity}
                onUpdateInventoryItem={handleUpdateInventoryItem}
                onApproveTransfer={handleApproveTransfer}
                onCancelTransfer={handleCancelTransfer}
                onAddVendor={handleAddVendor}
                onUpdateVendor={handleUpdateVendor}
                onUpdateVendorQuote={handleUpdateVendorQuote}
                onRemoveVendorQuote={handleRemoveVendorQuote}
                onCreateLPOs={handleCreateLPOs}
                onUpdateLPOStatus={handleUpdateLPOStatus}
                patientIdPrefix={patientIdPrefix}
                onUpdatePrefix={handleUpdatePrefix}
                insuranceProviders={insuranceProviders}
                clinicSettings={clinicSettings}
                currency={clinicSettings.currency}
                stocktakes={stocktakes}
                onSaveStocktakeRecords={handleSaveStocktakeRecords}
                activeTabProp={stockTab}
                onActiveTabChange={handleStockTabChange}
                stockFilterModeProp={stockFilterHandoff.mode}
                stockFilterTrigger={stockFilterHandoff.trigger}
                procurementScopeProp={stockProcurementHandoff.scope}
                procurementScopeTrigger={stockProcurementHandoff.trigger}
              />
            )}

            {currentRole === 'admin' && (
              <InventoryManager 
                mode="admin"
                currentUser={currentUser}
                inventory={inventory}
                transfers={transfers}
                vendors={vendors}
                vendorQuotes={vendorQuotes}
                lpos={lpos}
                patients={patients}
                vitals={vitals}
                consultations={consultations}
                invoices={invoices}
                prescriptions={prescriptions}
                labTests={labTests}
                transactions={transactions}
                staffMembers={staffMembers}
                recurringExpenses={recurringExpenses}
                onAddStaffMember={handleAddStaffMember}
                onUpdateStaffMember={handleUpdateStaffMember}
                onAddRecurringExpense={handleAddRecurringExpense}
                onUpdateRecurringExpense={handleUpdateRecurringExpense}
                insuranceProviders={insuranceProviders}
                onUpdateInsuranceProviders={handleUpdateInsuranceProviders}
                paymentMethods={paymentMethods}
                onUpdatePaymentMethods={handleUpdatePaymentMethods}
                onAddTransaction={handleAddTransaction}
                onAddNewItem={handleAddNewItem}
                onBulkAddItems={handleBulkAddItems}
                onUpdateStockQuantity={handleUpdateStockQuantity}
                onUpdateInventoryItem={handleUpdateInventoryItem}
                onApproveTransfer={handleApproveTransfer}
                onCancelTransfer={handleCancelTransfer}
                onAddVendor={handleAddVendor}
                onUpdateVendor={handleUpdateVendor}
                onUpdateVendorQuote={handleUpdateVendorQuote}
                onRemoveVendorQuote={handleRemoveVendorQuote}
                onCreateLPOs={handleCreateLPOs}
                onUpdateLPOStatus={handleUpdateLPOStatus}
                patientIdPrefix={patientIdPrefix}
                onUpdatePrefix={handleUpdatePrefix}
                symptomsList={symptomsList}
                onUpdateSymptomsList={handleUpdateSymptomsList}
                diagnosesList={diagnosesList}
                onUpdateDiagnosesList={handleUpdateDiagnosesList}
                clinicSettings={clinicSettings}
                onUpdateSettings={handleSaveClinicSettings}
                currency={clinicSettings.currency}
                onNavigateRole={handleNavigateRole}
                staffUsers={staffUsers}
                onAddStaffUser={handleAddStaffUser}
                onUpdateStaffUser={handleUpdateStaffUser}
                onToggleStaffStatus={handleToggleStaffStatus}
                onResetStaffPassword={handleResetStaffPassword}
                onResetClinic={handleResetClinic}
                onRecordBackup={handleRecordBackup}
                stocktakes={stocktakes}
                onSaveStocktakeRecords={handleSaveStocktakeRecords}
                activeTabProp={adminTab}
                onActiveTabChange={(tab) => setAdminTab(tab as any)}
                onOpenStockTab={handleOpenStockTab}
              />
            )}
            </Suspense>
          </div>
        </main>
      </div>

      {/* Inter-Department Messaging Dispatch Modal */}
      {isMessagingOpen && (
        <div className="fixed inset-0 bg-[#0b0e1f]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 z-50">
          <Suspense fallback={<div className="bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] p-6 text-xs text-[#4a5072] dark:text-[#b4bad6]">Loading team chat...</div>}>
            <DepartmentMessaging
            currentRole={currentRole}
            currentStaffUser={currentUser}
            staffUsers={staffUsers}
            patients={patients}
            messages={departmentMessages}
            announcements={announcements}
            onSendMessage={handleSendMessage}
            onPostAnnouncement={handlePostAnnouncement}
            onMarkMessagesRead={handleMarkMessagesRead}
            onClose={() => setIsMessagingOpen(false)}
            isModal={true}
          />
          </Suspense>
        </div>
      )}

      {idleWarningSeconds !== null && (
        <IdleTimeoutModal
          secondsRemaining={idleWarningSeconds}
          onSignOutNow={() => handleLogout('You signed out.', 'manual_logout')}
          onStaySignedIn={handleStaySignedIn}
        />
      )}

      {isResetModalOpen && (
        <FactoryResetModal
          adminPassword={resetAdminPassword}
          error={resetConfirmError}
          isResetting={isResettingClinic}
          onPasswordChange={setResetAdminPassword}
          onCancel={() => setIsResetModalOpen(false)}
          onConfirm={executeFactoryReset}
        />
      )}

      <ToastViewport />
    </div>
  );
}
