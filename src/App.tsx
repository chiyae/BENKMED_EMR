import React, { useState, useEffect, useMemo, useCallback, Suspense, lazy } from 'react';
import { apiFetch, clearAuthToken, getAuthToken, registerUnauthorizedHandler, setAuthToken } from './lib/api';
import { useIdleAutoLogout } from './hooks/useIdleAutoLogout';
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
  UserRole,
  PrescriptionItem,
  InvoiceItem,
  ConsultationDraft,
  ClinicSettings,
  StaffUser,
  Vendor,
  VendorPriceQuote,
  LocalPurchaseOrder,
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
  FamilyPlanningVisit
} from './types';
import { 
  DEFAULT_INSURANCE_PROVIDERS, 
  resolveItemTariffPrice, 
  calculateCopayAndClaim 
} from './utils/tariffEngine';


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
import { GlobalQuickSearchModal, QuickSearchSelection } from './components/GlobalQuickSearchModal';

const NurseTriage = lazy(() => import('./components/NurseTriage'));
const DoctorConsult = lazy(() => import('./components/DoctorConsult'));
const LabModule = lazy(() => import('./components/LabModule'));
const PharmacyModule = lazy(() => import('./components/PharmacyModule'));
const BillingFinance = lazy(() => import('./components/BillingFinance'));
const InventoryManager = lazy(() => import('./components/InventoryManager'));
const DepartmentMessaging = lazy(() => import('./components/DepartmentMessaging'));
const ClinicOnboardingWizard = lazy(() =>
  import('./components/ClinicOnboardingWizard').then((m) => ({ default: m.ClinicOnboardingWizard }))
);

import {
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Search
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

  const [transactions, setTransactions] = useState<FinancialTransaction[]>(() => {
    const local = localStorage.getItem('opd_transactions');
    return local ? JSON.parse(local) : INITIAL_TRANSACTIONS;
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
    setClinicSettings(prev => ({
      ...prev,
      paymentMethods: updated
    }));
    localStorage.setItem('opd_payment_methods', JSON.stringify(updated));
  };

  useEffect(() => {
    localStorage.setItem('opd_insurance_providers', JSON.stringify(insuranceProviders));
  }, [insuranceProviders]);

  const handleUpdateInsuranceProviders = (updated: InsuranceProvider[]) => {
    setInsuranceProviders(updated);
    setClinicSettings(prev => ({
      ...prev,
      insuranceProviders: updated
    }));
    localStorage.setItem('opd_insurance_providers', JSON.stringify(updated));
  };

  const handleUpdateInvoiceClaimStatus = (
    invoiceId: string,
    claimStatus: 'pending' | 'submitted' | 'approved' | 'rejected' | 'settled' | 'not_applicable',
    claimReferenceNumber?: string,
    claimSettledAmount?: number,
    claimSettledDate?: string,
    notes?: string
  ) => {
    setInvoices(prev => prev.map(inv => {
      if (inv.id === invoiceId) {
        return {
          ...inv,
          claimStatus,
          claimReferenceNumber: claimReferenceNumber ?? inv.claimReferenceNumber,
          claimSettledAmount: claimSettledAmount ?? inv.claimSettledAmount,
          claimSettledDate: claimSettledDate ?? inv.claimSettledDate,
          claimNotes: notes ? (inv.claimNotes ? `${inv.claimNotes}\n${notes}` : notes) : inv.claimNotes,
          status: claimStatus === 'settled' && inv.paidAmount >= (inv.patientCopayAmount || 0) ? 'paid' : inv.status
        };
      }
      return inv;
    }));
  };

  const handleBatchSubmitClaims = (_providerId: string, invoiceIds: string[], batchReference: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setInvoices(prev => prev.map(inv => {
      if (invoiceIds.includes(inv.id)) {
        return {
          ...inv,
          claimStatus: 'submitted',
          claimBatchId: batchReference,
          claimSubmittedDate: today,
          claimReferenceNumber: inv.claimReferenceNumber || `${batchReference}-${inv.id}`
        };
      }
      return inv;
    }));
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

  useEffect(() => {
    localStorage.setItem('opd_department_messages', JSON.stringify(departmentMessages));
  }, [departmentMessages]);

  useEffect(() => {
    localStorage.setItem('opd_announcements', JSON.stringify(announcements));
  }, [announcements]);

  const handleSendMessage = (msgData: Omit<DepartmentMessage, 'id' | 'timestamp' | 'readBy'>) => {
    const newMsg: DepartmentMessage = {
      ...msgData,
      id: `MSG-${Date.now()}`,
      timestamp: new Date().toISOString(),
      readBy: [msgData.senderId]
    };
    setDepartmentMessages(prev => [...prev, newMsg]);
  };

  const handlePostAnnouncement = (annData: Omit<BroadcastAnnouncement, 'id' | 'timestamp'>) => {
    const newAnn: BroadcastAnnouncement = {
      ...annData,
      id: `ANN-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
    setAnnouncements(prev => [newAnn, ...prev]);
  };


  // Ensure light theme mode on mount
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    localStorage.removeItem('app_theme');
  }, []);

  // Current workplace role & navigation history stack
  const [currentRole, setCurrentRole] = useState<UserRole>('nurse');
  const [roleHistory, setRoleHistory] = useState<UserRole[]>(['nurse']);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Navigate to new workspace role (push to history stack)
  const handleNavigateRole = (newRole: UserRole) => {
    if (newRole === currentRole) return;
    if (currentUser && currentUser.role !== 'admin') {
      const isAllowed = 
        currentUser.role === newRole ||
        (currentUser.role === 'doctor' && (newRole === 'doctor' || newRole === 'nurse' || newRole === 'lab_tech'));
      if (!isAllowed) return;
    }
    const newHistory = roleHistory.slice(0, historyIndex + 1);
    newHistory.push(newRole);
    setRoleHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setCurrentRole(newRole);
  };

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < roleHistory.length - 1;

  const handleGoBack = () => {
    if (canGoBack) {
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
    admin: 'Clinic Admin'
  };

  const previousRoleLabel = canGoBack ? ROLE_LABELS[roleHistory[historyIndex - 1]] : undefined;
  const nextRoleLabel = canGoForward ? ROLE_LABELS[roleHistory[historyIndex + 1]] : undefined;

  // Global Keyboard Shortcuts for Back/Forward Navigation (Alt + Left / Alt + Right) & Ctrl/Cmd+K Search
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const [quickSearchFilter, setQuickSearchFilter] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickSearchOpen(prev => !prev);
        return;
      }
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
  }, [historyIndex, roleHistory]);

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

  // Staff & User Management state
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>(() => {
    const local = localStorage.getItem('opd_staff_users');
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return DEFAULT_STAFF_USERS;
  });

  // Current Logged-In Staff User state (requires an active session token)
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(() => {
    if (!getAuthToken()) {
      localStorage.removeItem('opd_current_user');
      return null;
    }
    const local = localStorage.getItem('opd_current_user');
    if (local) {
      try {
        return JSON.parse(local);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [logoutNotice, setLogoutNotice] = useState<string>('');
  const [idleTimeoutMs, setIdleTimeoutMs] = useState<number>(15 * 60 * 1000);

  // Password-verified Factory Reset Modal state
  const [isResetModalOpen, setIsResetModalOpen] = useState<boolean>(false);
  const [resetAdminPassword, setResetAdminPassword] = useState<string>('');
  const [resetConfirmError, setResetConfirmError] = useState<string>('');
  const [isResettingClinic, setIsResettingClinic] = useState<boolean>(false);

  const handleLogout = useCallback((reason?: string, serverReason: 'manual_logout' | 'idle_timeout' = 'manual_logout') => {
    const token = getAuthToken();
    if (token) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: serverReason }),
      }).catch(() => {});
    }
    clearAuthToken();
    localStorage.removeItem('opd_current_user');
    localStorage.removeItem('opd_last_activity');
    try {
      localStorage.setItem('opd_force_logout', String(Date.now()));
    } catch {}
    setCurrentUser(null);
    setLogoutNotice(reason || '');
  }, []);

  const handleRemoteLogout = useCallback(() => {
    setCurrentUser(null);
    setLogoutNotice('You were signed out from another tab.');
  }, []);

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
    // Sanitize user before saving to localStorage - never store plaintext password!
    const { password, ...safeUser } = user;
    if (meta?.idleTimeoutMs && meta.idleTimeoutMs > 0) {
      setIdleTimeoutMs(meta.idleTimeoutMs);
    }
    markActivity();
    setLogoutNotice('');
    setCurrentUser(safeUser);
    localStorage.setItem('opd_current_user', JSON.stringify(safeUser));
    setCurrentRole(user.role);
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
    setDepartmentMessages(prev => {
      let changed = false;
      const next = prev.map(msg => {
        if (messageIds.includes(msg.id) && !msg.readBy.includes(currentUser.id)) {
          changed = true;
          return {
            ...msg,
            readBy: [...msg.readBy, currentUser.id]
          };
        }
        return msg;
      });
      return changed ? next : prev;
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
        headers: { 'Content-Type': 'application/json' },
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
        localStorage.setItem('opd_staff_users', JSON.stringify([data.user]));
        localStorage.setItem('opd_current_user', JSON.stringify(data.user));
        return;
      }
      alert(data.error || 'Failed to complete clinic setup.');
    } catch (err) {
      console.warn('Failed saving initial setup to Cloud SQL:', err);
      alert('Unable to reach server to complete setup.');
    }
  };

  const [adminTab, setAdminTab] = useState<'dashboard' | 'patients' | 'inventory_list' | 'transfers' | 'procurement' | 'lpos' | 'vendors' | 'stocktake' | 'reports' | 'clinical_reports' | 'payroll' | 'expenses' | 'add_item' | 'settings'>('dashboard');
  const [nurseTab, setNurseTab] = useState<'register' | 'waiting_triage' | 'completed_vitals' | 'art' | 'family_planning' | 'all_patients'>('register');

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

  const handleQuickSearchSelect = useCallback((selection: QuickSearchSelection) => {
    if (selection.type === 'patient' && selection.patient) {
      setQuickSearchFilter(selection.patient.name);
      if (!currentUser || currentUser.role === 'admin') {
        handleNavigateRole('admin');
        setAdminTab('patients');
      } else {
        handleNavigateRole('nurse');
        setNurseTab('all_patients');
      }
    } else if (selection.type === 'inventory' && selection.item) {
      setQuickSearchFilter(selection.item.name);
      if (!currentUser || currentUser.role === 'admin') {
        handleNavigateRole('admin');
        setAdminTab('inventory_list');
      } else if (currentUser.role === 'pharmacist') {
        handleNavigateRole('pharmacist');
      }
    } else if (selection.type === 'lpo') {
      setQuickSearchFilter('');
      if (!currentUser || currentUser.role === 'admin') {
        handleNavigateRole('admin');
        setAdminTab('lpos');
      }
    }
  }, [currentUser]);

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
    apiFetch('/api/clinic-settings', {
      method: 'POST',
      body: JSON.stringify(newSettings)
    }).catch(err => console.warn('Failed syncing clinic settings:', err));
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
    localStorage.setItem('opd_staff_users', JSON.stringify(updated));

    // Securely persist to backend with bcrypt hashing
    apiFetch('/api/entity/staff_users', {
      method: 'POST',
      body: JSON.stringify(created)
    }).catch(err => console.warn('Backend staff user sync error:', err));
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
    localStorage.setItem('opd_staff_users', JSON.stringify(updated));

    apiFetch('/api/entity/staff_users', {
      method: 'POST',
      body: JSON.stringify({ id: userId, status: nextStatus })
    }).catch(err => console.warn('Backend staff status sync error:', err));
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
            username: userIdOrUsername.toLowerCase() === 'kasinja' ? 'Kasinja' : userIdOrUsername,
            email: 'admin@clinic.mw',
            phone: '+265 999 100 200',
            role: 'admin',
            department: 'Administration & Management',
            status: 'active',
            joinedDate: new Date().toISOString().slice(0, 10),
            mustChangePassword: false
          };
          updated = [newAdmin, ...prevStaff];
        }
      }

      localStorage.setItem('opd_staff_users', JSON.stringify(updated));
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
        localStorage.setItem('opd_current_user', JSON.stringify(safeUser));
        return safeUser;
      }
      return prevUser;
    });
  };

  const handleUpdateSymptomsList = (newList: string[]) => {
    setSymptomsList(newList);
  };

  const handleUpdateDiagnosesList = (newList: string[]) => {
    setDiagnosesList(newList);
  };

  // --- Initial PostgreSQL Database Sync (Authenticated & RLS-Scoped) ---
  const syncFromPostgres = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const res = await apiFetch('/api/sync-all');
      if (res.ok) {
        const data = await res.json();
        if (data.clinicSettings && data.clinicSettings.clinicName && data.clinicSettings.clinicName.trim().length > 0) {
          setClinicSettings({ ...data.clinicSettings, isConfigured: true });
          setIsClinicConfigured(true);
          localStorage.setItem('opd_clinic_configured', 'true');
          if (data.clinicSettings.patientIdPrefix) {
            setPatientIdPrefix(data.clinicSettings.patientIdPrefix);
          }
          if (data.clinicSettings.paymentMethods) {
            setPaymentMethods(data.clinicSettings.paymentMethods);
          }
          if (data.clinicSettings.insuranceProviders) {
            setInsuranceProviders(data.clinicSettings.insuranceProviders);
          }
        } else {
          setIsClinicConfigured(false);
          localStorage.removeItem('opd_clinic_configured');
        }
        if (Array.isArray(data.patients)) setPatients(data.patients);
        if (Array.isArray(data.encounters)) setEncounters(data.encounters);
        if (Array.isArray(data.vitals)) setVitals(data.vitals);
        if (Array.isArray(data.consultations)) setConsultations(data.consultations);
        if (Array.isArray(data.labTests)) setLabTests(data.labTests);
        if (Array.isArray(data.prescriptions)) setPrescriptions(data.prescriptions);
        if (Array.isArray(data.inventory)) setInventory(sanitizeInventoryList(data.inventory));
        if (Array.isArray(data.transfers)) setTransfers(data.transfers);
        if (Array.isArray(data.invoices)) setInvoices(data.invoices);
        if (Array.isArray(data.transactions)) setTransactions(data.transactions);
        if (Array.isArray(data.staffMembers)) setStaffMembers(data.staffMembers);
        if (Array.isArray(data.recurringExpenses)) setRecurringExpenses(data.recurringExpenses);
        if (Array.isArray(data.vendors)) setVendors(data.vendors);
        if (Array.isArray(data.vendorQuotes)) setVendorQuotes(data.vendorQuotes);
        if (Array.isArray(data.lpos)) setLpos(data.lpos);
        if (Array.isArray(data.artClients)) setArtClients(data.artClients);
        if (Array.isArray(data.artVisits)) setArtVisits(data.artVisits);
        if (Array.isArray(data.fpClients)) setFpClients(data.fpClients);
        if (Array.isArray(data.fpVisits)) setFpVisits(data.fpVisits);
        if (Array.isArray(data.departmentMessages)) setDepartmentMessages(data.departmentMessages);
        if (Array.isArray(data.broadcastAnnouncements)) setAnnouncements(data.broadcastAnnouncements);
        if (Array.isArray(data.staffUsers) && data.staffUsers.length > 0) {
          setStaffUsers(data.staffUsers);
          localStorage.setItem('opd_staff_users', JSON.stringify(data.staffUsers));
        }
      }
    } catch (e) {
      console.warn('Could not sync initial state from PostgreSQL:', e);
    }
  }, []);

  // Pre-login public branding bootstrap + existing session validation
  useEffect(() => {
    const bootstrapApp = async () => {
      try {
        const res = await fetch('/api/clinic-settings');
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

      if (getAuthToken()) {
        try {
          const sessRes = await apiFetch('/api/auth/session');
          if (sessRes.ok) {
            const sessData = await sessRes.json();
            if (sessData.success && sessData.user) {
              setCurrentUser(sessData.user);
              setCurrentRole(sessData.user.role);
              localStorage.setItem('opd_current_user', JSON.stringify(sessData.user));
              if (sessData.idleTimeoutMs) setIdleTimeoutMs(sessData.idleTimeoutMs);
              await syncFromPostgres();
            }
          }
        } catch {}
      }
    };
    bootstrapApp();
  }, [syncFromPostgres]);

  // Sync full RLS-scoped data whenever a user signs in
  useEffect(() => {
    if (currentUser && getAuthToken()) {
      syncFromPostgres();
    }
  }, [currentUser?.id, syncFromPostgres]);

  // --- Synchronization & Side-Effects ---
  useEffect(() => {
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
    ];
    for (const [key, val] of entries) {
      localStorage.setItem(key, JSON.stringify(val));
    }
  }, [
    patients, encounters, symptomsList, diagnosesList, vitals, consultations,
    labTests, prescriptions, inventory, transfers, invoices, transactions,
    consultationDrafts, clinicSettings, vendors, vendorQuotes, lpos,
    staffMembers, recurringExpenses, artClients, artVisits, fpClients, fpVisits,
  ]);

  // Handlers for Staff Payroll & Recurring Expenses
  const handleAddStaffMember = (newStaff: Omit<StaffMember, 'id'>) => {
    const nextId = `STF-${String(staffMembers.length + 1).padStart(3, '0')}`;
    const created: StaffMember = { ...newStaff, id: nextId };
    setStaffMembers(prev => [...prev, created]);
  };

  const handleUpdateStaffMember = (updatedStaff: StaffMember) => {
    setStaffMembers(prev => prev.map(s => s.id === updatedStaff.id ? updatedStaff : s));
  };

  const handleAddRecurringExpense = (newExp: Omit<RecurringExpense, 'id'>) => {
    const nextId = `REC-${String(recurringExpenses.length + 1).padStart(3, '0')}`;
    const created: RecurringExpense = { ...newExp, id: nextId };
    setRecurringExpenses(prev => [...prev, created]);
  };

  const handleUpdateRecurringExpense = (updatedExp: RecurringExpense) => {
    setRecurringExpenses(prev => prev.map(r => r.id === updatedExp.id ? updatedExp : r));
  };

  const handleDeleteRecurringExpense = (id: string) => {
    setRecurringExpenses(prev => prev.filter(r => r.id !== id));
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
    apiFetch('/api/entity/vendors', {
      method: 'POST',
      body: JSON.stringify(vendor)
    }).catch(err => console.warn('Failed syncing new vendor:', err));
    return vendor;
  };

  const handleUpdateVendor = (updatedVendor: Vendor) => {
    setVendors(prev => prev.map(v => v.id === updatedVendor.id ? updatedVendor : v));
    apiFetch('/api/entity/vendors', {
      method: 'POST',
      body: JSON.stringify(updatedVendor)
    }).catch(err => console.warn('Failed syncing updated vendor:', err));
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
    apiFetch('/api/entity/vendor_quotes', {
      method: 'POST',
      body: JSON.stringify(quoteWithId)
    }).catch(err => console.warn('Failed syncing vendor quote:', err));
  };

  const handleRemoveVendorQuote = (vendorId: string, itemId: string) => {
    const existing = vendorQuotes.find(q => q.vendorId === vendorId && q.itemId === itemId);
    const quoteId = existing?.id || `${vendorId}__${itemId}`;
    setVendorQuotes(prev => prev.filter(q => !(q.vendorId === vendorId && q.itemId === itemId)));
    apiFetch(`/api/entity/vendor_quotes/${encodeURIComponent(quoteId)}`, {
      method: 'DELETE'
    }).catch(err => console.warn('Failed deleting vendor quote:', err));
  };

  const handleCreateLPOs = (newLpos: LocalPurchaseOrder[]) => {
    setLpos(prev => [...newLpos, ...prev]);
    newLpos.forEach(lpo => {
      apiFetch('/api/entity/local_purchase_orders', {
        method: 'POST',
        body: JSON.stringify(lpo)
      }).catch(err => console.warn('Failed syncing created LPO:', err));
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
    apiFetch('/api/entity/local_purchase_orders', {
      method: 'POST',
      body: JSON.stringify(updatedLpo)
    }).catch(err => console.warn('Failed syncing LPO status:', err));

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
      apiFetch('/api/entity/financial_transactions', {
        method: 'POST',
        body: JSON.stringify(expenseTrans)
      }).catch(err => console.warn('Failed syncing LPO expense transaction:', err));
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

        // Determine parameter structures for standard templates
        let params: { name: string; value: string; range: string; unit: string }[] = [];
        if (test.name.includes('Malaria')) {
          params = [{ name: 'P. falciparum Antigen', value: '', range: 'Negative', unit: '' }];
        } else if (test.name.includes('Count') || test.name.includes('CBC')) {
          params = [
            { name: 'White Blood Cells (WBC)', value: '', range: '4.0 - 11.0', unit: '10^3/uL' },
            { name: 'Red Blood Cells (RBC)', value: '', range: '4.5 - 5.9', unit: '10^6/uL' },
            { name: 'Hemoglobin (Hb)', value: '', range: '13.5 - 17.5', unit: 'g/dL' },
            { name: 'Platelets', value: '', range: '150 - 450', unit: '10^3/uL' }
          ];
        } else if (test.name.includes('Sugar') || test.name.includes('RBS')) {
          params = [{ name: 'Random Blood Glucose', value: '', range: '70 - 140', unit: 'mg/dL' }];
        } else if (test.name.includes('Urinalysis')) {
          params = [
            { name: 'Urine Leukocytes', value: '', range: 'Negative', unit: '' },
            { name: 'Urine Glucose', value: '', range: 'Negative', unit: '' },
            { name: 'Urine Protein', value: '', range: 'Negative', unit: '' }
          ];
        } else {
          params = [{ name: 'Specimen Evaluation', value: '', range: 'Normal', unit: '' }];
        }

        const resolvedLabPrice = resolveItemTariffPrice(test.price, test.name, provider).price;

        newOrders.push({
          id: nextId,
          patientId,
          testName: test.name,
          status: 'ordered',
          orderedAt: timestamp,
          parameters: params,
          orderedBy: 'Dr. Joseph',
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

      const extraPrice = newOrders.reduce((sum, o) => sum + o.price, 0);
      setInvoices(prevInvoices => 
        prevInvoices.map(inv => {
          if (inv.patientId === patientId && inv.status !== 'paid') {
            const existingIds = new Set(inv.items.map(i => i.id));
            const filteredNewItems = newLabFeeItems.filter(i => !existingIds.has(i.id));
            if (filteredNewItems.length === 0) return inv;
            const updatedTotal = inv.totalAmount + extraPrice;
            const split = calculateCopayAndClaim(updatedTotal, provider);
            return {
              ...inv,
              items: [...inv.items, ...filteredNewItems],
              totalAmount: updatedTotal,
              insuranceClaimAmount: split.claimAmount,
              patientCopayAmount: split.copayAmount
            };
          }
          return inv;
        })
      );
    }

    // 3. Set patient's status to 'waiting_lab'
    setPatients(prev => 
      prev.map(p => p.id === patientId ? { ...p, status: 'waiting_lab' } : p)
    );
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
    setTransactions([]);
    setStaffMembers([]);
    setRecurringExpenses([]);
    setVendors([]);
    setVendorQuotes([]);
    setLpos([]);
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
        status: 'waiting_billing',
        dob: newClient.dateOfBirth,
        nextOfKinName: newClient.nextOfKinName,
        nextOfKinPhone: newClient.nextOfKinPhone,
        insuranceProviderId: 'INS-CASH'
      };
      setPatients(prev => [...prev, newPat]);
    } else {
      setPatients(prev => prev.map(p => p.id === existingPatient.id ? { ...p, status: 'waiting_billing' } : p));
    }

    // Automatically generate an invoice for ART Enrollment & Registration (only if a fee is configured)
    const regFee = clinicSettings.defaultRegistrationFee !== undefined ? clinicSettings.defaultRegistrationFee : 0;
    if (regFee > 0) {
      const invoiceId = `INV-ART-${nowMs.toString().slice(-4)}`;
      const artRegInvoice: Invoice = {
        id: invoiceId,
        patientId: existingPatient ? existingPatient.id : patId,
        patientName: newClient.patientName,
        items: [
          {
            id: `ITEM-ART-${nowMs}`,
            description: `ART Clinic Enrollment & Antiretroviral Initiation (${newClient.regimenCode || 'Regimen Initiation'})`,
            type: 'consultation',
            price: regFee,
            qty: 1,
            basePrice: regFee
          }
        ],
        totalAmount: regFee,
        paidAmount: 0,
        status: 'unpaid',
        createdAt: new Date().toISOString(),
        insuranceProviderId: 'INS-CASH',
        claimStatus: 'not_applicable'
      };
      setInvoices(prev => [artRegInvoice, ...prev]);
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
      prescribedBy: 'Nurse Emily (ART Clinic)',
      price: regFee,
      instructions: 'Take 1 tablet every evening at bedtime. Ensure uninterrupted adherence and report any adverse drug reactions.'
    };
    setPrescriptions(prev => [artPrescription, ...prev]);
  };

  const handleUpdateArtClient = (updatedClient: ArtClient) => {
    setArtClients(prev => prev.map(c => c.id === updatedClient.id ? updatedClient : c));
  };

  const handleAddArtVisit = (newVisit: Omit<ArtVisit, 'id'>) => {
    const nextNum = artVisits.length + 1;
    const nowMs = Date.now();
    const timestamp = newVisit.visitDate || new Date().toISOString();
    const visit: ArtVisit = {
      ...newVisit,
      id: `ART-V-${String(nextNum).padStart(3, '0')}`
    };
    setArtVisits(prev => [visit, ...prev]);

    // Also update client's lastRegimen, adherenceRate, currentViralLoad if provided, and nextAppointmentDate
    setArtClients(prev => prev.map(c => {
      if (c.id === newVisit.artClientId) {
        return {
          ...c,
          currentRegimen: newVisit.regimenDispensed || c.currentRegimen,
          adherenceRate: newVisit.adherencePercent ?? c.adherenceRate,
          adherenceStatus: newVisit.adherenceCategory ?? c.adherenceStatus,
          latestViralLoad: newVisit.viralLoadResult ?? c.latestViralLoad,
          lastRefillDate: newVisit.visitDate,
          nextAppointmentDate: newVisit.nextAppointmentDate || c.nextAppointmentDate,
          status: 'active'
        };
      }
      return c;
    }));

    // Ensure patient is in master patient list
    const patId = newVisit.patientId || `P-${nowMs.toString().slice(-4)}`;
    const existingPatient = patients.find(p => p.id === patId || p.name.toLowerCase() === newVisit.patientName.toLowerCase());

    const isPaid = newVisit.paymentStatus === 'paid';
    const isExempted = newVisit.paymentStatus === 'exempted';
    const isInsurance = newVisit.paymentStatus === 'insurance';
    const defaultRevisitFee = clinicSettings.defaultConsultationFee !== undefined ? clinicSettings.defaultConsultationFee : 1500;
    const fee = isExempted ? 0 : (newVisit.billingAmount ?? newVisit.feeCharged ?? defaultRevisitFee);

    if (!existingPatient) {
      const newPat: Patient = {
        id: patId,
        name: newVisit.patientName,
        age: 30,
        gender: 'Male',
        phone: '',
        address: '',
        registeredAt: timestamp,
        status: isPaid ? 'waiting_pharmacy' : 'waiting_billing',
        insuranceProviderId: isInsurance ? 'INS-001' : 'INS-CASH'
      };
      setPatients(prev => [...prev, newPat]);
    } else if (!isPaid) {
      setPatients(prev => prev.map(p => p.id === existingPatient.id ? { ...p, status: 'waiting_billing' } : p));
    } else {
      setPatients(prev => prev.map(p => p.id === existingPatient.id ? { ...p, status: 'waiting_pharmacy' } : p));
    }

    // Automatically generate an invoice for the ART Visit
    const invoiceId = `INV-ART-${nowMs.toString().slice(-4)}`;
    const artInvoice: Invoice = {
      id: invoiceId,
      patientId: existingPatient ? existingPatient.id : patId,
      patientName: newVisit.patientName,
      items: [
        {
          id: `ITEM-ART-${nowMs}`,
          description: `ART Clinic Refill & Viral Monitoring (${newVisit.regimenCode || 'Refill'} - ${newVisit.tabletsSupplied || 90} Tabs)`,
          type: 'pharmacy',
          price: fee,
          qty: 1,
          basePrice: fee
        }
      ],
      totalAmount: fee,
      paidAmount: isPaid ? fee : 0,
      status: isPaid || isExempted ? 'paid' : 'unpaid',
      createdAt: timestamp,
      paidAt: isPaid ? timestamp : undefined,
      paymentMethod: newVisit.paymentMethod || 'Cash',
      insuranceProviderId: isInsurance ? 'INS-001' : 'INS-CASH',
      claimStatus: isInsurance ? 'pending' : 'not_applicable'
    };

    setInvoices(prev => [artInvoice, ...prev]);

    // Create the ART Prescription for Pharmacy Dispensation
    const artRxId = `RX-ART-${nowMs.toString().slice(-4)}`;
    const rCode = (newVisit.regimenCode || '15A').toUpperCase();
    const tabs = newVisit.tabletsSupplied || 90;
    const cptQty = newVisit.cotrimoxazoleQty || (newVisit.cptDispensed ? 90 : 0);

    const artMedications: PrescriptionItem[] = [];
    if (rCode.includes('5A') || rCode.includes('EFV')) {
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
        drugName: 'TLD (Tenofovir + Lamivudine + Dolutegravir 300/300/50mg)',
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

    const artPrescription: Prescription = {
      id: artRxId,
      patientId: existingPatient ? existingPatient.id : patId,
      patientName: newVisit.patientName,
      department: 'art',
      sourceEncounterId: visit.id,
      regimenCode: newVisit.regimenCode || '15A',
      medications: artMedications,
      prescribedAt: timestamp,
      status: 'pending',
      prescribedBy: newVisit.recordedBy || 'Nurse Emily (ART Clinic)',
      price: fee,
      instructions: `Adherence: ${newVisit.adherencePercent || 98}%. Refill for ${tabs} tablets. Take once daily at bedtime.`
    };
    setPrescriptions(prev => [artPrescription, ...prev]);

    // If paid upfront, log the financial transaction
    if (isPaid && fee > 0) {
      const trx: FinancialTransaction = {
        id: `T-ART-${nowMs}`,
        type: 'income',
        category: 'pharmacy',
        amount: fee,
        description: `ART Refill Visit Fee - ${newVisit.patientName} (${newVisit.regimenCode || 'ART Refill'}) via ${newVisit.paymentMethod || 'Cash'}`,
        date: timestamp.slice(0, 10),
        paymentMethod: newVisit.paymentMethod || 'Cash',
        referenceId: invoiceId
      };
      setTransactions(prev => [trx, ...prev]);
    }
  };

  const handleAddFpClient = (newClient: Omit<FamilyPlanningClient, 'id'>) => {
    const nextNum = fpClients.length + 1;
    const nowMs = Date.now();
    const client: FamilyPlanningClient = {
      ...newClient,
      id: `FP-C-${String(nextNum).padStart(3, '0')}`
    };
    setFpClients(prev => [client, ...prev]);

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
        status: 'waiting_billing',
        insuranceProviderId: 'INS-CASH'
      };
      setPatients(prev => [...prev, newPat]);
    } else {
      setPatients(prev => prev.map(p => p.id === existingPatient.id ? { ...p, status: 'waiting_billing' } : p));
    }

    // Automatically generate an invoice for Family Planning Enrollment & Consultation
    const invoiceId = `INV-FP-${nowMs.toString().slice(-4)}`;
    const fpRegFee = 1000;
    const fpRegInvoice: Invoice = {
      id: invoiceId,
      patientId: existingPatient ? existingPatient.id : patId,
      patientName: newClient.patientName,
      items: [
        {
          id: `ITEM-FP-${nowMs}`,
          description: `Family Planning Enrollment & Reproductive Health Consultation (${newClient.currentMethod})`,
          type: 'consultation',
          price: fpRegFee,
          qty: 1,
          basePrice: fpRegFee
        }
      ],
      totalAmount: fpRegFee,
      paidAmount: 0,
      status: 'unpaid',
      createdAt: new Date().toISOString(),
      insuranceProviderId: 'INS-CASH',
      claimStatus: 'not_applicable'
    };
    setInvoices(prev => [fpRegInvoice, ...prev]);

    // Automatically create FP Prescription for pharmacy dispensing (if not a removal)
    const isRemovalReg = newClient.larcAction === 'Removal (RV)' || (newClient.currentMethod || '').toLowerCase().includes('removed');
    if (!isRemovalReg) {
      const fpRxId = `RX-FP-${nowMs.toString().slice(-4)}`;
      const mLower = (newClient.currentMethod || '').toLowerCase();

      // Look up matching Contraceptive item in inventory
      const matchedContra = inventory.find(i => 
        i.category === 'Contraceptive' && (
          i.id === newClient.currentMethod ||
          i.name.toLowerCase() === (newClient.currentMethod || '').toLowerCase() ||
          (newClient.currentMethod || '').toLowerCase().includes(i.name.toLowerCase()) ||
          i.name.toLowerCase().includes((newClient.currentMethod || '').toLowerCase())
        )
      );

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

      const fpPrescription: Prescription = {
        id: fpRxId,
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
        prescribedBy: 'Nurse Grace (Family Planning)',
        price: fpRegFee,
        instructions: `Family Planning enrollment. Method: ${newClient.currentMethod}. Client advised on proper use and follow-up schedule.`
      };
      setPrescriptions(prev => [fpPrescription, ...prev]);
    }
  };

  const handleUpdateFpClient = (updatedClient: FamilyPlanningClient) => {
    setFpClients(prev => prev.map(c => c.id === updatedClient.id ? updatedClient : c));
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

    const isRemovalVisit = newVisit.larcAction === 'Removal (RV)' || newVisit.visitType === 'removal';

    // Update client current method & next appointment
    setFpClients(prev => prev.map(c => {
      if (c.id === newVisit.fpClientId) {
        return {
          ...c,
          currentMethod: isRemovalVisit ? `Removed: ${newVisit.methodGiven}` : (newVisit.methodGiven || c.currentMethod),
          lastVisitDate: newVisit.visitDate,
          nextVisitDate: isRemovalVisit ? 'As needed' : (newVisit.nextVisitDate || c.nextVisitDate),
          status: isRemovalVisit ? 'discontinued' : 'active',
          lotNumber: newVisit.lotNumber || c.lotNumber
        };
      }
      return c;
    }));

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
        status: 'waiting_billing',
        insuranceProviderId: 'INS-CASH'
      };
      setPatients(prev => [...prev, newPat]);
    } else {
      setPatients(prev => prev.map(p => p.id === existingPatient.id ? { ...p, status: 'waiting_billing' } : p));
    }

    // Determine method fee based on procedure type
    let fpFee = 1000;
    const mLower = (newVisit.methodGiven || '').toLowerCase();
    if (isRemovalVisit) {
      fpFee = 2500; // Minor procedure tariff for removals
    } else if (mLower.includes('implant') || mLower.includes('jadelle') || mLower.includes('implanon') || mLower.includes('levoplant')) {
      fpFee = 3000;
    } else if (mLower.includes('iud') || mLower.includes('copper') || mLower.includes('mirena') || mLower.includes('liletta') || mLower.includes('avibela')) {
      fpFee = 2500;
    } else if (mLower.includes('depo') || mLower.includes('sayana') || mLower.includes('inject')) {
      fpFee = 1200;
    } else if (mLower.includes('pill') || mLower.includes('microgynon') || mLower.includes('oral') || mLower.includes('microlut')) {
      fpFee = 800;
    } else if (mLower.includes('emergency') || mLower.includes('postinor')) {
      fpFee = 600;
    } else if (mLower.includes('condom')) {
      fpFee = 300;
    }

    // Automatically generate an invoice for Family Planning Visit
    const invoiceId = `INV-FP-${nowMs.toString().slice(-4)}`;
    const invoiceDesc = isRemovalVisit
      ? `Family Planning Procedure: LARC Removal (${newVisit.methodGiven})`
      : `Family Planning Service: ${newVisit.methodGiven} (${newVisit.quantityDispensed || 1} ${newVisit.unit || 'unit'})`;

    const fpVisitInvoice: Invoice = {
      id: invoiceId,
      patientId: existingPatient ? existingPatient.id : patId,
      patientName: newVisit.patientName,
      items: [
        {
          id: `ITEM-FP-${nowMs}`,
          description: invoiceDesc,
          type: 'procedures',
          price: fpFee,
          qty: 1,
          basePrice: fpFee
        }
      ],
      totalAmount: fpFee,
      paidAmount: 0,
      status: 'unpaid',
      createdAt: timestamp,
      insuranceProviderId: 'INS-CASH',
      claimStatus: 'not_applicable'
    };

    setInvoices(prev => [fpVisitInvoice, ...prev]);

    // Create the Family Planning Prescription for Pharmacy Dispensation ONLY if not a removal procedure
    if (!isRemovalVisit && (newVisit.quantityDispensed > 0 || !mLower.includes('removed'))) {
      const fpRxId = `RX-FP-${nowMs.toString().slice(-4)}`;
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

      const fpPrescription: Prescription = {
        id: fpRxId,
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
        prescribedBy: newVisit.recordedBy || 'Nurse Grace (Family Planning)',
        price: fpFee,
        instructions: `Family Planning visit: ${newVisit.methodGiven}. Quantity: ${qty}. Next visit: ${newVisit.nextVisitDate || 'As scheduled'}.`
      };
      setPrescriptions(prev => [fpPrescription, ...prev]);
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
  const handleRegisterPatient = (
    newPatient: Omit<Patient, 'id' | 'registeredAt' | 'status'> & { status?: Patient['status'] }
  ): Patient => {
    const nextNum = getNextRunningNumber();
    const nextId = `${patientIdPrefix}-${String(nextNum).padStart(3, '0')}`;
    const timestamp = new Date().toISOString();
    const isQueued = newPatient.status !== 'registered';
    const destinationQueue: DestinationQueue = newPatient.destinationQueue || 'consultation';
    const queueNumber = isQueued ? (newPatient.queueNumber || getNextQueueNumber(destinationQueue)) : undefined;
    const finalStatus: Patient['status'] = newPatient.status || (isQueued ? destinationToStatus(destinationQueue) : 'registered');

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

    setPatients(prev => [...prev, registered]);

    apiFetch('/api/entity/patients', {
      method: 'POST',
      body: JSON.stringify(registered)
    }).catch(err => console.warn('Failed syncing registered patient:', err));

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
        queueNumber
      };
      setEncounters(prev => [...prev, encounter]);
      apiFetch('/api/entity/encounters', {
        method: 'POST',
        body: JSON.stringify(encounter)
      }).catch(err => console.warn('Failed syncing initial encounter:', err));
    }

    // Only create a registration invoice if the clinic has configured a non-zero fee
    const provider = insuranceProviders.find(p => p.id === newPatient.insuranceProviderId);
    const baseRegFee = clinicSettings.defaultRegistrationFee !== undefined ? clinicSettings.defaultRegistrationFee : 0;
    const finalRegFee = baseRegFee > 0 ? resolveItemTariffPrice(baseRegFee, 'REG-FEE', provider).price : 0;

    if (finalRegFee > 0) {
      const split = calculateCopayAndClaim(finalRegFee, provider);
      const invoiceId = `INV-${String(invoices.length + 1).padStart(3, '0')}`;
      const initialInvoiceItem: InvoiceItem = {
        id: `ITEM-${Date.now()}`,
        description: `OPD Registration & Vitals Record Fee${provider && provider.type !== 'cash' ? ` (${provider.code})` : ''}`,
        type: 'registration',
        price: finalRegFee,
        qty: 1
      };
      const registrationInvoice: Invoice = {
        id: invoiceId,
        patientId: nextId,
        patientName: newPatient.name,
        items: [initialInvoiceItem],
        totalAmount: finalRegFee,
        paidAmount: 0,
        status: 'unpaid',
        createdAt: timestamp,
        insuranceProviderId: newPatient.insuranceProviderId,
        insuranceProviderName: provider?.name,
        insurancePolicyNumber: newPatient.insurancePolicyNumber,
        insuranceClaimAmount: split.claimAmount,
        patientCopayAmount: split.copayAmount,
        claimStatus: split.isCovered ? 'pending' : 'not_applicable',
        isPreAuthorized: !!newPatient.insurancePolicyNumber
      };
      setInvoices(prev => [...prev, registrationInvoice]);
      apiFetch('/api/entity/invoices', {
        method: 'POST',
        body: JSON.stringify(registrationInvoice)
      }).catch(err => console.warn('Failed syncing registration invoice:', err));
    }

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
    const nextStatus = destinationToStatus(destinationQueue);
    const queueNumber = getNextQueueNumber(destinationQueue);
    const timestamp = new Date().toISOString();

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

    apiFetch('/api/entity/patients', {
      method: 'POST',
      body: JSON.stringify(updatedPatient)
    }).catch(err => console.warn('Failed syncing queued returning patient:', err));

    const encounter: Encounter = {
      id: `ENC-${Date.now()}`,
      patientId,
      type: destinationQueue === 'labs' ? 'Laboratory' : destinationQueue === 'art' ? 'ART' : destinationQueue === 'family_planning' ? 'Family Planning' : destinationQueue === 'pharmacy' ? 'Pharmacy' : 'OPD',
      checkInTime: timestamp,
      status: 'in_progress',
      destinationQueue,
      visitType,
      priority,
      queueNumber
    };
    setEncounters(prev => [...prev, encounter]);
    apiFetch('/api/entity/encounters', {
      method: 'POST',
      body: JSON.stringify(encounter)
    }).catch(err => console.warn('Failed syncing returning encounter:', err));

    // Only create a registration invoice if the clinic has configured a non-zero fee
    const provider = insuranceProviders.find(p => p.id === patient.insuranceProviderId);
    const baseRegFee = clinicSettings.defaultRegistrationFee !== undefined ? clinicSettings.defaultRegistrationFee : 0;
    const finalRegFee = baseRegFee > 0 ? resolveItemTariffPrice(baseRegFee, 'REG-FEE', provider).price : 0;

    if (finalRegFee > 0) {
      const split = calculateCopayAndClaim(finalRegFee, provider);
      const invoiceId = `INV-${String(invoices.length + 1).padStart(3, '0')}`;
      const initialInvoiceItem: InvoiceItem = {
        id: `ITEM-${Date.now()}`,
        description: `OPD Registration & Vitals Record Fee (Repeat Visit)${provider && provider.type !== 'cash' ? ` (${provider.code})` : ''}`,
        type: 'registration',
        price: finalRegFee,
        qty: 1
      };
      const registrationInvoice: Invoice = {
        id: invoiceId,
        patientId: patientId,
        patientName: patient.name,
        items: [initialInvoiceItem],
        totalAmount: finalRegFee,
        paidAmount: 0,
        status: 'unpaid',
        createdAt: timestamp,
        insuranceProviderId: patient.insuranceProviderId,
        insuranceProviderName: provider?.name,
        insurancePolicyNumber: patient.insurancePolicyNumber,
        insuranceClaimAmount: split.claimAmount,
        patientCopayAmount: split.copayAmount,
        claimStatus: split.isCovered ? 'pending' : 'not_applicable',
        isPreAuthorized: !!patient.insurancePolicyNumber
      };
      setInvoices(prev => [...prev, registrationInvoice]);
      apiFetch('/api/entity/invoices', {
        method: 'POST',
        body: JSON.stringify(registrationInvoice)
      }).catch(err => console.warn('Failed syncing returning invoice:', err));
    }

    return updatedPatient;
  };

  // 2. Nurse: Record Vitals
  const handleRecordVitals = (recordedVitals: Omit<Vitals, 'id' | 'recordedAt'>) => {
    const nextId = `V-${String(vitals.length + 1).padStart(3, '0')}`;
    const timestamp = new Date().toISOString();

    const newVitalsRecord: Vitals = {
      ...recordedVitals,
      id: nextId,
      recordedAt: timestamp
    };

    setVitals(prev => [...prev, newVitalsRecord]);
    apiFetch('/api/entity/vitals', {
      method: 'POST',
      body: JSON.stringify(newVitalsRecord)
    }).catch(err => console.warn('Failed syncing vitals:', err));
    
    // Progress patient's outpatient status to waiting consultation
    const existingPatient = patients.find(p => p.id === recordedVitals.patientId);
    setPatients(prev => 
      prev.map(p => p.id === recordedVitals.patientId ? { ...p, status: 'waiting_consult' } : p)
    );
    if (existingPatient) {
      apiFetch('/api/entity/patients', {
        method: 'POST',
        body: JSON.stringify({ ...existingPatient, status: 'waiting_consult' })
      }).catch(err => console.warn('Failed syncing patient triage status:', err));
    }
  };

  // 3. Doctor: Conduct Consultation
  const handleAddConsultation = (consult: Omit<Consultation, 'id' | 'consultedAt'>) => {
    const nextId = `C-${String(consultations.length + 1).padStart(3, '0')}`;
    const timestamp = new Date().toISOString();

    const newConsultRecord: Consultation = {
      ...consult,
      id: nextId,
      consultedAt: timestamp
    };

    setConsultations(prev => [...prev, newConsultRecord]);

    // Update patient's active invoice with Consultation Fee
    setInvoices(prev => 
      prev.map(inv => {
        if (inv.patientId === consult.patientId && inv.status !== 'paid') {
          const itemExists = inv.items.some(i => i.type === 'consultation');
          if (itemExists) return inv; // Don't double charge consultation fee if reviewing lab results

          const patient = patients.find(p => p.id === consult.patientId);
          const provider = insuranceProviders.find(p => p.id === (inv.insuranceProviderId || patient?.insuranceProviderId));
          const baseConsultFee = clinicSettings.defaultConsultationFee !== undefined 
            ? clinicSettings.defaultConsultationFee 
            : (consult.price !== undefined ? consult.price : 1500);
          const finalConsultFee = resolveItemTariffPrice(baseConsultFee, 'C-FEE', provider).price;

          const consultFeeItem: InvoiceItem = {
            id: `ITEM-${Date.now()}`,
            description: `General Practitioner Clinical Consultation Fee${provider && provider.type !== 'cash' ? ` (${provider.code})` : ''}`,
            type: 'consultation',
            price: finalConsultFee,
            qty: 1
          };
          const updatedItems = [...inv.items, consultFeeItem];
          const updatedTotal = inv.totalAmount + finalConsultFee;
          const split = calculateCopayAndClaim(updatedTotal, provider);

          return {
            ...inv,
            items: updatedItems,
            totalAmount: updatedTotal,
            insuranceProviderId: inv.insuranceProviderId || patient?.insuranceProviderId,
            insuranceProviderName: inv.insuranceProviderName || provider?.name,
            insurancePolicyNumber: inv.insurancePolicyNumber || patient?.insurancePolicyNumber,
            insuranceClaimAmount: split.claimAmount,
            patientCopayAmount: split.copayAmount,
            claimStatus: split.isCovered ? (inv.claimStatus && inv.claimStatus !== 'not_applicable' ? inv.claimStatus : 'pending') : 'not_applicable'
          };
        }
        return inv;
      })
    );

    // Determine target patient status
    // 1. If Doctor ordered labs, status becomes 'waiting_lab'
    // 2. Otherwise, in the new flow (reception -> consultation -> labs -> billing & payment -> dispensary),
    //    they go to 'waiting_billing' to pay their invoice first before receiving medications.
    setPatients(prev => 
      prev.map(p => {
        if (p.id === consult.patientId) {
          // Check if there are labs ordered today for this patient that are still pending
          const activeLabs = labTests.some(l => l.patientId === p.id && l.status === 'ordered');
          if (activeLabs) {
            return { ...p, status: 'waiting_lab' };
          }

          return { ...p, status: 'waiting_billing' };
        }
        return p;
      })
    );
  };

  // 4. Doctor: Order Lab Test
  const handleAddLabOrder = (patientId: string, testName: string, price: number) => {
    const nextId = `L-${String(labTests.length + 1).padStart(3, '0')}`;
    const timestamp = new Date().toISOString();
    const patient = patients.find(p => p.id === patientId);
    const provider = insuranceProviders.find(p => p.id === patient?.insuranceProviderId);
    const resolvedPrice = resolveItemTariffPrice(price, testName, provider).price;

    // Determine parameter structures for standard templates
    let params: { name: string; value: string; range: string; unit: string }[] = [];
    if (testName.includes('Malaria')) {
      params = [{ name: 'P. falciparum Antigen', value: '', range: 'Negative', unit: '' }];
    } else if (testName.includes('Count') || testName.includes('CBC')) {
      params = [
        { name: 'White Blood Cells (WBC)', value: '', range: '4.0 - 11.0', unit: '10^3/uL' },
        { name: 'Red Blood Cells (RBC)', value: '', range: '4.5 - 5.9', unit: '10^6/uL' },
        { name: 'Hemoglobin (Hb)', value: '', range: '13.5 - 17.5', unit: 'g/dL' },
        { name: 'Platelets', value: '', range: '150 - 450', unit: '10^3/uL' }
      ];
    } else if (testName.includes('Sugar') || testName.includes('RBS')) {
      params = [{ name: 'Random Blood Glucose', value: '', range: '70 - 140', unit: 'mg/dL' }];
    } else if (testName.includes('Urinalysis')) {
      params = [
        { name: 'Urine Leukocytes', value: '', range: 'Negative', unit: '' },
        { name: 'Urine Glucose', value: '', range: 'Negative', unit: '' },
        { name: 'Urine Protein', value: '', range: 'Negative', unit: '' }
      ];
    } else {
      params = [{ name: 'Specimen Evaluation', value: '', range: 'Normal', unit: '' }];
    }

    const newLabOrder: LabTest = {
      id: nextId,
      patientId,
      testName,
      status: 'ordered',
      orderedAt: timestamp,
      parameters: params,
      orderedBy: 'Dr. Joseph',
      price: resolvedPrice
    };

    setLabTests(prev => [...prev, newLabOrder]);

    // Append to active invoice
    setInvoices(prev => 
      prev.map(inv => {
        if (inv.patientId === patientId && inv.status !== 'paid') {
          const newLabFeeItem: InvoiceItem = {
            id: `ITEM-${Date.now()}-${nextId}`,
            description: `${testName} Laboratory Test Fee`,
            type: 'lab',
            price: resolvedPrice,
            qty: 1
          };
          const updatedItems = [...inv.items, newLabFeeItem];
          const updatedTotal = inv.totalAmount + resolvedPrice;
          const split = calculateCopayAndClaim(updatedTotal, provider);
          return {
            ...inv,
            items: updatedItems,
            totalAmount: updatedTotal,
            insuranceClaimAmount: split.claimAmount,
            patientCopayAmount: split.copayAmount
          };
        }
        return inv;
      })
    );
  };

  // 5. Doctor: Prescribe Medications
  const handleAddPrescription = (patientId: string, medications: PrescriptionItem[], price: number): string => {
    const nextId = `RX-${String(prescriptions.length + 1).padStart(3, '0')}`;
    const timestamp = new Date().toISOString();
    const patient = patients.find(p => p.id === patientId);
    const provider = insuranceProviders.find(p => p.id === patient?.insuranceProviderId);

    const newRxRecord: Prescription = {
      id: nextId,
      patientId,
      medications,
      prescribedAt: timestamp,
      status: 'pending',
      prescribedBy: 'Dr. Joseph',
      price
    };

    setPrescriptions(prev => [...prev, newRxRecord]);

    // Append medications to active invoice
    setInvoices(prev => 
      prev.map(inv => {
        if (inv.patientId === patientId && inv.status !== 'paid') {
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
              qty: med.qtyPrescribed
            };
          });

          const updatedItems = [...inv.items, ...rxInvoiceItems];
          const updatedTotal = inv.totalAmount + rxTotal;
          const split = calculateCopayAndClaim(updatedTotal, provider);

          return {
            ...inv,
            items: updatedItems,
            totalAmount: updatedTotal,
            insuranceClaimAmount: split.claimAmount,
            patientCopayAmount: split.copayAmount
          };
        }
        return inv;
      })
    );

    return nextId;
  };

  // 6. Lab: Complete Lab Test
  const handleCompleteLabTest = (
    testId: string, 
    parameters: { name: string; value: string; range: string; unit: string }[], 
    resultNotes: string
  ) => {
    const timestamp = new Date().toISOString();
    
    setLabTests(prev => 
      prev.map(t => t.id === testId 
        ? { ...t, status: 'completed', parameters, resultNotes, completedAt: timestamp, conductedBy: 'Lab Tech Patrick' } 
        : t
      )
    );

    // After updating tests, evaluate if this patient has any remaining ordered tests.
    // If all tests are completed, progress the patient to waiting consultation review.
    setLabTests(latestTests => {
      const activeTest = latestTests.find(t => t.id === testId);
      if (activeTest) {
        const patientId = activeTest.patientId;
        const patientPendingTests = latestTests.filter(t => t.patientId === patientId && t.status === 'ordered');
        
        if (patientPendingTests.length === 0) {
          // No pending tests left, send back to waiting_consult
          setPatients(prevPatients => 
            prevPatients.map(p => p.id === patientId ? { ...p, status: 'waiting_consult' } : p)
          );
        }
      }
      return latestTests;
    });
  };

  // 7. Pharmacist: Dispense Prescription or Individual Item
  const handleDispensePrescription = (prescriptionId: string, drugId?: string) => {
    const timestamp = new Date().toISOString();
    
    // Find the prescription
    const rx = prescriptions.find(p => p.id === prescriptionId);
    if (!rx) return;

    const itemsToDispense = drugId
      ? rx.medications.filter(m => m.drugId === drugId && (m.qtyDispensed || 0) < m.qtyPrescribed)
      : rx.medications.filter(m => (m.qtyDispensed || 0) < m.qtyPrescribed);

    if (itemsToDispense.length === 0) return;

    // 1. Deduct stock from Dispensary Inventory for items being dispensed
    setInventory(prevInv => 
      prevInv.map(item => {
        const targetItem = itemsToDispense.find(m => m.drugId === item.id);
        if (targetItem) {
          const qtyToDeduct = targetItem.qtyPrescribed - (targetItem.qtyDispensed || 0);
          return {
            ...item,
            dispensaryStock: Math.max(0, item.dispensaryStock - qtyToDeduct)
          };
        }
        return item;
      })
    );

    // 2. Mark specified medication(s) as dispensed
    let isFullyDispensed = false;
    setPrescriptions(prevRx => 
      prevRx.map(p => {
        if (p.id !== prescriptionId) return p;

        const updatedMeds = p.medications.map(m => {
          if (!drugId || m.drugId === drugId) {
            return {
              ...m,
              qtyDispensed: m.qtyPrescribed
            };
          }
          return m;
        });

        isFullyDispensed = updatedMeds.every(m => (m.qtyDispensed || 0) >= m.qtyPrescribed);

        return {
          ...p,
          medications: updatedMeds,
          status: isFullyDispensed ? 'dispensed' : 'pending',
          dispensedAt: isFullyDispensed ? timestamp : p.dispensedAt
        };
      })
    );

    // 3. Set patient state to discharged if ALL items in prescription are dispensed
    const testUpdatedMeds = rx.medications.map(m => (!drugId || m.drugId === drugId) ? { ...m, qtyDispensed: m.qtyPrescribed } : m);
    if (testUpdatedMeds.every(m => (m.qtyDispensed || 0) >= m.qtyPrescribed)) {
      setPatients(prevPat => 
        prevPat.map(p => p.id === rx.patientId ? { ...p, status: 'discharged' } : p)
      );
    }
  };

  // 8. Pharmacist: Request Inventory Stock Transfer (Dispensary Replenishment)
  const handleRequestTransfer = (itemId: string, qty: number) => {
    const lastIdNum = transfers.length > 0 
      ? parseInt(transfers[transfers.length - 1].id.split('-')[1]) 
      : 0;
    const nextId = `TRF-${String(lastIdNum + 1).padStart(3, '0')}`;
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
      transferredBy: 'Pharmacist John',
      status: 'pending'
    };

    setTransfers(prev => [...prev, newTransfer]);
  };

  // 9. Admin: Approve stock translocation transfer
  const handleApproveTransfer = (transferId: string) => {
    const transfer = transfers.find(t => t.id === transferId);
    if (!transfer) return;

    // 1. Deduct from Bulk Room, Add to Dispensary Stock
    setInventory(prevInv => 
      prevInv.map(item => {
        if (item.id === transfer.itemId) {
          return {
            ...item,
            bulkStock: Math.max(0, item.bulkStock - transfer.qty),
            dispensaryStock: item.dispensaryStock + transfer.qty
          };
        }
        return item;
      })
    );

    // 2. Complete transfer log
    setTransfers(prevTrf => 
      prevTrf.map(t => t.id === transferId ? { ...t, status: 'completed' } : t)
    );
  };

  const handleCancelTransfer = (transferId: string) => {
    setTransfers(prev => prev.filter(t => t.id !== transferId));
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
    apiFetch('/api/entity/inventory_items', {
      method: 'POST',
      body: JSON.stringify({
        ...registeredItem,
        strengthValue: registeredItem.strengthValue !== undefined ? String(registeredItem.strengthValue) : undefined,
        concentration: registeredItem.concentration !== undefined ? String(registeredItem.concentration) : undefined
      })
    }).catch(err => console.warn('Failed syncing new inventory item:', err));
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
        apiFetch('/api/entity/inventory_items', {
          method: 'POST',
          body: JSON.stringify({
            ...registeredItem,
            strengthValue: registeredItem.strengthValue !== undefined ? String(registeredItem.strengthValue) : undefined,
            concentration: registeredItem.concentration !== undefined ? String(registeredItem.concentration) : undefined
          })
        }).catch(err => console.warn('Failed syncing bulk inventory item:', err));
      });
      return [...prev, ...itemsWithIds];
    });
  };

  const syncInventoryItemToDb = (item: InventoryItem) => {
    apiFetch('/api/entity/inventory_items', {
      method: 'POST',
      body: JSON.stringify({
        ...item,
        strengthValue: item.strengthValue !== undefined ? String(item.strengthValue) : undefined,
        concentration: item.concentration !== undefined ? String(item.concentration) : undefined
      })
    }).catch(err => console.warn('Failed syncing inventory item:', err));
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
  const handlePayInvoice = (invoiceId: string, amountPaid: number, discountAmount?: number, paymentMethod?: string) => {
    const timestamp = new Date().toISOString();

    setInvoices(prevInv => 
      prevInv.map(inv => {
        if (inv.id === invoiceId) {
          const discount = discountAmount || 0;
          const updatedPaid = inv.paidAmount + amountPaid;
          const adjustedTotal = Math.max(0, inv.totalAmount - discount);
          const isFullyPaid = updatedPaid >= adjustedTotal;
          
          // If invoice is fully paid, let's progress patient to pharmacy if they have a pending prescription, or discharge them!
          if (isFullyPaid) {
            setPrescriptions(latestRx => {
              const hasPendingRx = latestRx.some(r => r.patientId === inv.patientId && r.status === 'pending');
              setPatients(prevPat => 
                prevPat.map(p => {
                  if (p.id === inv.patientId) {
                    if (hasPendingRx) {
                      return { ...p, status: 'waiting_pharmacy' };
                    }
                    return { ...p, status: 'discharged' };
                  }
                  return p;
                })
              );
              return latestRx;
            });
          }

          const newInstallment = {
            id: `INST-${Date.now()}`,
            amount: amountPaid,
            date: timestamp,
            method: paymentMethod || 'Cash',
            notes: isFullyPaid ? 'Final Settlement' : 'Partial Payment Installment'
          };

          const existingHistory = inv.paymentHistory || [];

          return {
            ...inv,
            totalAmount: adjustedTotal, // adjust total amount down by discount
            paidAmount: updatedPaid,
            discountAmount: (inv.discountAmount || 0) + discount,
            paymentMethod: paymentMethod || inv.paymentMethod,
            status: isFullyPaid ? 'paid' : 'partial',
            paidAt: isFullyPaid ? timestamp : undefined,
            paymentHistory: [...existingHistory, newInstallment]
          };
        }
        return inv;
      })
    );
  };

  // 11b. Billing: Convert Invoice to Deferred / Pay Later Credit Account
  const handleDeferInvoice = (
    invoiceId: string, 
    dueDate: string, 
    guarantorName: string, 
    guarantorPhone: string, 
    deferredNotes: string
  ) => {
    setInvoices(prevInv => 
      prevInv.map(inv => {
        if (inv.id === invoiceId) {
          return {
            ...inv,
            status: 'deferred',
            dueDate,
            guarantorName,
            guarantorPhone,
            deferredNotes
          };
        }
        return inv;
      })
    );
  };

  // 11c. Billing: Void Invoice
  const handleVoidInvoice = (invoiceId: string, voidReason: string) => {
    const timestamp = new Date().toISOString();
    setInvoices(prevInv => 
      prevInv.map(inv => {
        if (inv.id === invoiceId) {
          return {
            ...inv,
            status: 'voided',
            voidedAt: timestamp,
            voidReason
          };
        }
        return inv;
      })
    );
  };

  // 11d. Billing: Void Financial Transaction
  const handleVoidTransaction = (transactionId: string, voidReason: string) => {
    const timestamp = new Date().toISOString();
    setTransactions(prevTrx => 
      prevTrx.map(t => {
        if (t.id === transactionId) {
          return {
            ...t,
            isVoided: true,
            voidedAt: timestamp,
            voidReason
          };
        }
        return t;
      })
    );
  };

  // 11e. Billing: Update Invoice Items & Quantities (for pay later / quantity adjustments)
  const handleUpdateInvoiceItems = (invoiceId: string, updatedItems: InvoiceItem[]) => {
    const targetInvoice = invoices.find(i => i.id === invoiceId);
    if (!targetInvoice) return;

    const newTotal = updatedItems.reduce((sum, item) => sum + (item.price * item.qty), 0);

    setInvoices(prev => 
      prev.map(inv => {
        if (inv.id === invoiceId) {
          let newStatus = inv.status;
          if (inv.paidAmount >= newTotal && newTotal > 0) {
            newStatus = 'paid';
          } else if (inv.paidAmount > 0 && inv.paidAmount < newTotal) {
            newStatus = 'partial';
          } else if (inv.paidAmount === 0 && inv.status === 'paid') {
            newStatus = 'unpaid';
          }
          return {
            ...inv,
            items: updatedItems,
            totalAmount: newTotal,
            status: newStatus
          };
        }
        return inv;
      })
    );

    // Sync associated pending prescription for this patient if pharmacy items changed
    if (targetInvoice.patientId) {
      setPrescriptions(prevRx =>
        prevRx.map(rx => {
          if (rx.patientId === targetInvoice.patientId && rx.status === 'pending') {
            const pharmacyItems = updatedItems.filter(i => i.type === 'pharmacy');
            const updatedMeds = rx.medications.map(med => {
              const matchedItem = pharmacyItems.find(pItem => 
                pItem.description.toLowerCase().includes(med.drugName.toLowerCase()) ||
                med.drugName.toLowerCase().includes(pItem.description.toLowerCase())
              );
              if (matchedItem) {
                return {
                  ...med,
                  qtyPrescribed: matchedItem.qty
                };
              }
              return med;
            });

            const newRxPrice = updatedMeds.reduce((sum, m) => {
              const invMatch = inventory.find(i => i.id === m.drugId);
              return sum + (m.qtyPrescribed * (invMatch?.unitPrice || 10));
            }, 0);

            return {
              ...rx,
              medications: updatedMeds,
              price: newRxPrice
            };
          }
          return rx;
        })
      );
    }
  };

  // 11e-2. Billing: Assign or Switch Insurance Provider for an Invoice
  const handleUpdateInvoiceInsurance = (
    invoiceId: string, 
    providerId: string, 
    policyNumber?: string
  ) => {
    const provider = insuranceProviders.find(p => p.id === providerId);
    setInvoices(prev => prev.map(inv => {
      if (inv.id === invoiceId) {
        const split = calculateCopayAndClaim(inv.totalAmount, provider);
        return {
          ...inv,
          insuranceProviderId: providerId,
          insuranceProviderName: provider && provider.type !== 'cash' ? provider.name : undefined,
          insurancePolicyNumber: policyNumber ?? inv.insurancePolicyNumber,
          insuranceClaimAmount: split.claimAmount,
          patientCopayAmount: split.copayAmount,
          claimStatus: split.isCovered ? (inv.claimStatus && inv.claimStatus !== 'not_applicable' ? inv.claimStatus : 'pending') : 'not_applicable'
        };
      }
      return inv;
    }));
  };

  // 11f. Billing: Direct OTC Medicine Sale (without prior doctor consultation)
  const handleCreateDirectMedicineSale = (
    patientId: string,
    patientName: string,
    items: { drugId: string; drugName: string; qty: number; unitPrice: number }[],
    isInstantPayment: boolean,
    paymentMethod: string = 'Cash'
  ) => {
    const timestamp = new Date().toISOString();
    const nowMs = Date.now();
    const totalAmount = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);

    const finalPatientId = patientId || `P-OTC-${String(patients.length + 1).padStart(3, '0')}`;
    const finalPatientName = patientName || 'Walk-in OTC Customer';

    const existingPatient = patients.find(p => p.id === finalPatientId);
    if (!existingPatient) {
      const newWalkInPatient: Patient = {
        id: finalPatientId,
        name: finalPatientName,
        age: 30,
        gender: 'Male',
        phone: 'N/A',
        address: 'OTC Walk-in',
        registeredAt: timestamp,
        status: 'waiting_pharmacy'
      };
      setPatients(prev => [newWalkInPatient, ...prev]);
    } else {
      setPatients(prev => prev.map(p => p.id === finalPatientId ? { ...p, status: 'waiting_pharmacy' } : p));
    }

    const invoiceItems: InvoiceItem[] = items.map((i, idx) => ({
      id: `ITEM-OTC-${nowMs}-${idx}`,
      description: `${i.drugName} (OTC Direct)`,
      type: 'pharmacy',
      price: i.unitPrice,
      qty: i.qty
    }));

    const invoiceId = `INV-OTC-${nowMs.toString().slice(-6)}`;
    const newInvoice: Invoice = {
      id: invoiceId,
      patientId: finalPatientId,
      patientName: finalPatientName,
      items: invoiceItems,
      totalAmount,
      paidAmount: isInstantPayment ? totalAmount : 0,
      status: isInstantPayment ? 'paid' : 'unpaid',
      createdAt: timestamp,
      paidAt: isInstantPayment ? timestamp : undefined,
      paymentMethod: isInstantPayment ? paymentMethod : undefined,
      paymentHistory: isInstantPayment ? [{
        id: `INST-${nowMs}`,
        amount: totalAmount,
        date: timestamp,
        method: paymentMethod,
        notes: 'OTC Walk-in Instant Settlement'
      }] : []
    };

    setInvoices(prev => [newInvoice, ...prev]);

    // Send prescription to Pharmacy queue as PENDING dispensation
    const prescriptionMeds: PrescriptionItem[] = items.map(i => ({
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
      medications: prescriptionMeds,
      prescribedAt: timestamp,
      status: 'pending',
      prescribedBy: `OTC Sale (${isInstantPayment ? 'Paid at Cashier' : 'Pay Later'})`,
      price: totalAmount
    };

    setPrescriptions(prev => [newPrescription, ...prev]);

    if (isInstantPayment) {
      const transaction: FinancialTransaction = {
        id: `TRX-${nowMs}`,
        type: 'income',
        category: 'pharmacy',
        amount: totalAmount,
        description: `OTC Direct Sale Settlement (${finalPatientName}) via ${paymentMethod}`,
        date: timestamp
      };

      setTransactions(prev => [transaction, ...prev]);
    }
  };

  // 12. Billing: Record generic clinical income/expense transactions
  const handleAddTransaction = (transaction: Omit<FinancialTransaction, 'id' | 'date'>) => {
    const lastIdNum = transactions.length > 0 
      ? parseInt(transactions[transactions.length - 1].id.split('-')[1]) 
      : 0;
    const nextId = `T-${String(lastIdNum + 1).padStart(3, '0')}`;
    const todayDate = new Date().toISOString().slice(0, 10);

    const loggedTrf: FinancialTransaction = {
      ...transaction,
      id: nextId,
      date: todayDate
    };

    setTransactions(prev => [...prev, loggedTrf]);
  };

  // --- Summary Counts ---
  const counts = {
    triage: patients.filter(p => p.status === 'waiting_triage').length,
    consult: patients.filter(p => {
      if (p.status === 'waiting_consult') return true;
      if (p.status === 'waiting_lab') {
        const patientLabs = labTests.filter(l => l.patientId === p.id);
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

  if (!isClinicConfigured) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading setup wizard...</div>}>
        <ClinicOnboardingWizard
          onComplete={handleCompleteOnboarding}
        />
      </Suspense>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        staffUsers={staffUsers}
        clinicSettings={clinicSettings}
        onLogin={handleLogin}
        onUpdateStaffPassword={handleResetStaffPassword}
        logoutNotice={logoutNotice}
      />
    );
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans antialiased selection:bg-blue-600 selection:text-white">
      {/* Sidebar and Mobile navigation switcher */}
      <RoleHeader 
        currentRole={currentRole} 
        onRoleChange={(role) => {
          if (role === 'admin') setAdminTab('dashboard');
          if (role === 'nurse') setNurseTab('register');
          handleNavigateRole(role);
        }} 
        counts={counts}
        clinicSettings={clinicSettings}
        onOpenSettings={handleOpenSettings}
        onOpenMessaging={() => setIsMessagingOpen(true)}
        onOpenPatientsDirectory={() => {
          if (!currentUser || currentUser.role === 'admin') {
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
        onLogout={handleLogout}
      />

      {/* Main Content Workspace Pane */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Sleek Top Header */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-8 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            {/* Browser-style Back & Forward Navigation Buttons */}
            <div className="hidden sm:flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0">
              <button
                type="button"
                onClick={handleGoBack}
                disabled={!canGoBack}
                className="p-1.5 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 disabled:opacity-30 disabled:hover:bg-white dark:disabled:hover:bg-slate-700 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
                title={previousRoleLabel ? `Back to ${previousRoleLabel} (Alt + Left)` : "Navigate Back"}
              >
                <ChevronLeft className="w-4 h-4 text-slate-700 dark:text-slate-200" />
              </button>

              <button
                type="button"
                onClick={handleGoForward}
                disabled={!canGoForward}
                className="p-1.5 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 disabled:opacity-30 disabled:hover:bg-white dark:disabled:hover:bg-slate-700 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
                title={nextRoleLabel ? `Forward to ${nextRoleLabel} (Alt + Right)` : "Navigate Forward"}
              >
                <ChevronRight className="w-4 h-4 text-slate-700 dark:text-slate-200" />
              </button>
            </div>

            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 hidden sm:block shrink-0"></div>

            {/* Clean Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm truncate">
              <span className="text-muted-foreground font-medium truncate">
                {ROLE_LABELS[currentRole]}
              </span>
              <span aria-hidden="true" className="text-muted-foreground">›</span>
              <span className="font-bold text-foreground truncate">
                {currentRole === 'admin'
                  ? ADMIN_SUBTAB_LABELS[adminTab] || 'Dashboard'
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
          </div>

          {/* Center Ctrl+K Global Search Bar */}
          <button
            type="button"
            onClick={() => setIsQuickSearchOpen(true)}
            className="hidden md:flex flex-1 max-w-md items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700 text-xs text-muted-foreground transition-colors cursor-pointer"
            title="Search patients, drugs, or purchase orders (Ctrl+K)"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">Search patients, drugs, LPOs</span>
            </span>
            <kbd className="font-code text-[11px] font-bold px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-muted-foreground shrink-0">
              Ctrl K
            </kbd>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsQuickSearchOpen(true)}
              className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              aria-label="Search patients, drugs, LPOs"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsMessagingOpen(true)}
              className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-950/60 text-[#6F2DBD] dark:text-purple-200 font-bold text-xs rounded-xl border border-[#8D4BD5]/50 dark:border-purple-700 transition-all flex items-center gap-1.5 cursor-pointer relative"
              title="Open Staff Messaging"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#8D4BD5]" />
              <span className="hidden sm:inline">Team chat</span>
              {unreadMessageCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#8D4BD5] px-1 text-[9px] font-bold text-white shadow-xs">
                  {unreadMessageCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {/* Dynamic Workplace Screen Rendering */}
          <div className="min-h-[500px]">
            <Suspense
              fallback={
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-8 text-center text-xs font-semibold text-muted-foreground">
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
                onInitiateTriage={handleInitiateTriage}
                insuranceProviders={insuranceProviders}
                artClients={artClients}
                artVisits={artVisits}
                onAddArtClient={handleAddArtClient}
                onUpdateArtClient={handleUpdateArtClient}
                onAddArtVisit={handleAddArtVisit}
                fpClients={fpClients}
                fpVisits={fpVisits}
                onAddFpClient={handleAddFpClient}
                onUpdateFpClient={handleUpdateFpClient}
                onAddFpVisit={handleAddFpVisit}
                inventory={inventory}
                currency={clinicSettings.currency}
                clinicName={clinicSettings.clinicName}
                clinicSettings={clinicSettings}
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
              />
            )}

            {currentRole === 'lab_tech' && (
              <LabModule 
                labTests={labTests}
                patients={patients}
                clinicSettings={clinicSettings}
                onCompleteLabTest={handleCompleteLabTest}
              />
            )}

            {currentRole === 'pharmacist' && (
              <PharmacyModule 
                prescriptions={prescriptions}
                patients={patients}
                inventory={inventory}
                clinicSettings={clinicSettings}
                onDispensePrescription={handleDispensePrescription}
                onRequestTransfer={handleRequestTransfer}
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

            {currentRole === 'admin' && (
              <InventoryManager 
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
                onToggleStaffStatus={handleToggleStaffStatus}
                onResetStaffPassword={handleResetStaffPassword}
                onResetClinic={handleResetClinic}
                onRecordBackup={handleRecordBackup}
                initialSearchQuery={quickSearchFilter}
                activeTabProp={adminTab}
                onActiveTabChange={(tab) => setAdminTab(tab as any)}
              />
            )}
            </Suspense>
          </div>
        </main>
      </div>

      {/* Inter-Department Messaging Dispatch Modal */}
      {isMessagingOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 z-50">
          <Suspense fallback={<div className="bg-white dark:bg-slate-800 rounded-2xl p-6 text-xs text-muted-foreground">Loading team chat...</div>}>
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

      <GlobalQuickSearchModal
        isOpen={isQuickSearchOpen}
        onClose={() => setIsQuickSearchOpen(false)}
        patients={patients}
        inventory={inventory}
        lpos={lpos}
        currentRole={currentRole}
        allowedRoles={
          !currentUser || currentUser.role === 'admin'
            ? ['nurse', 'doctor', 'lab_tech', 'billing', 'pharmacist', 'admin']
            : currentUser.role === 'doctor'
            ? ['nurse', 'doctor', 'lab_tech']
            : [currentUser.role]
        }
        currency={clinicSettings.currency}
        onSelect={handleQuickSearchSelect}
      />
    </div>
  );
}
