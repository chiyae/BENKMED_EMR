import React, { useState } from 'react';
import { UserRole, ClinicSettings, StaffUser } from '../types';
import { ClinicLogo } from './ClinicLogo';
import { ThemeToggle } from './theme-toggle';
import { canUserAccessModule } from '../utils/accessControl';
import { 
  Stethoscope, 
  Activity, 
  FlaskConical, 
  Pill, 
  DollarSign, 
  PackageCheck,
  ShieldCheck,
  Menu,
  X,
  Settings,
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  MessageSquare,
  LogOut,
  Lock
} from 'lucide-react';

interface RoleHeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  counts: {
    triage: number;
    consult: number;
    lab: number;
    pharmacy: number;
    billing: number;
    lowStock: number;
  };
  clinicSettings?: ClinicSettings;
  onOpenSettings?: () => void;
  onOpenMessaging?: () => void;
  onOpenPatientsDirectory?: () => void;
  isPatientsDirectoryActive?: boolean;
  totalPatientsCount?: number;
  unreadMessageCount?: number;
  canGoBack?: boolean;
  canGoForward?: boolean;
  onGoBack?: () => void;
  onGoForward?: () => void;
  previousRoleLabel?: string;
  nextRoleLabel?: string;
  currentUser?: StaffUser | null;
  onLogout?: () => void;
}

const ROLES_CONFIG: { role: UserRole; abbr: string; label: string; unitNote: string; icon: React.ComponentType<any>; color: string; hoverColor: string; description: string }[] = [
  { 
    role: 'nurse', 
    abbr: 'Re',
    label: 'Reception', 
    unitNote: 'waiting',
    icon: Activity, 
    color: 'bg-blue-600 text-white', 
    hoverColor: 'hover:bg-slate-50 text-slate-700',
    description: 'Patient Registration & Vitals Triage'
  },
  { 
    role: 'doctor', 
    abbr: 'Co',
    label: 'Consultation', 
    unitNote: 'waiting',
    icon: Stethoscope, 
    color: 'bg-blue-600 text-white', 
    hoverColor: 'hover:bg-slate-50 text-slate-700',
    description: 'Clinical Diagnoses, Lab Orders & Prescriptions'
  },
  { 
    role: 'lab_tech', 
    abbr: 'La',
    label: 'Labs', 
    unitNote: 'pending',
    icon: FlaskConical, 
    color: 'bg-blue-600 text-white', 
    hoverColor: 'hover:bg-slate-50 text-slate-700',
    description: 'Conduct Diagnostic Tests & Log Results'
  },
  { 
    role: 'billing', 
    abbr: 'Bi',
    label: 'Billing', 
    unitNote: 'open',
    icon: DollarSign, 
    color: 'bg-blue-600 text-white', 
    hoverColor: 'hover:bg-slate-50 text-slate-700',
    description: 'Invoice Creation, Payments & Cash Flow'
  },
  { 
    role: 'pharmacist', 
    abbr: 'Di',
    label: 'Dispensary', 
    unitNote: 'waiting',
    icon: Pill, 
    color: 'bg-blue-600 text-white', 
    hoverColor: 'hover:bg-slate-50 text-slate-700',
    description: 'Dispense Prescriptions & Stock Care'
  },
  {
    role: 'stock_manager',
    abbr: 'St',
    label: 'Stock',
    unitNote: 'low',
    icon: PackageCheck,
    color: 'bg-blue-600 text-white',
    hoverColor: 'hover:bg-slate-50 text-slate-700',
    description: 'Bulk Inventory, Transfers, Procurement & Stocktakes'
  },
  {
    role: 'admin', 
    abbr: 'Ad',
    label: 'Clinic Admin', 
    unitNote: 'to action',
    icon: ShieldCheck,
    color: 'bg-blue-600 text-white', 
    hoverColor: 'hover:bg-slate-50 text-slate-700',
    description: 'Settings, Staff & Payroll, Users & Reports'
  }
];

export default function RoleHeader({ 
  currentRole, 
  onRoleChange, 
  counts, 
  clinicSettings, 
  onOpenSettings,
  onOpenMessaging,
  onOpenPatientsDirectory,
  isPatientsDirectoryActive = false,
  totalPatientsCount,
  unreadMessageCount = 0,
  canGoBack = false,
  canGoForward = false,
  onGoBack,
  onGoForward,
  previousRoleLabel,
  nextRoleLabel,
  currentUser,
  onLogout
}: RoleHeaderProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });

  const toggleCollapse = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };

  const isRoleAllowed = (targetRole: UserRole): boolean => {
    return canUserAccessModule(currentUser, targetRole);
  };

  const userInitials = (currentUser?.name || 'Staff')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() || '')
    .join('') || 'AD';

  const renderNavItems = (isMobile: boolean) => {
    const collapsed = isCollapsed && !isMobile;
    const canViewDirectory =
      !currentUser ||
      canUserAccessModule(currentUser, 'admin') ||
      canUserAccessModule(currentUser, 'nurse') ||
      canUserAccessModule(currentUser, 'doctor');

    return (
      <>
        {ROLES_CONFIG.map((config) => {
          const isActive = currentRole === config.role && !(config.role === 'admin' && isPatientsDirectoryActive);
          const isAllowed = isRoleAllowed(config.role);

          let badgeCount = 0;
          if (config.role === 'nurse') badgeCount = counts.triage;
          if (config.role === 'doctor') badgeCount = counts.consult;
          if (config.role === 'lab_tech') badgeCount = counts.lab;
          if (config.role === 'pharmacist') badgeCount = counts.pharmacy;
          if (config.role === 'billing') badgeCount = counts.billing;
          if (config.role === 'stock_manager') badgeCount = counts.lowStock;

          if (collapsed) {
            return (
              <button
                key={config.role}
                disabled={!isAllowed}
                onClick={() => isAllowed && onRoleChange(config.role)}
                title={
                  !isAllowed
                    ? `${config.label} (Access Restricted: Requires ${config.role} or Admin credentials)`
                    : `${config.label} ${badgeCount > 0 ? `(${badgeCount} ${config.unitNote})` : ''} - ${config.description}`
                }
                className={`w-full h-11 relative group rounded-[10px] font-bold text-xs flex items-center justify-center transition-all duration-150 border ${
                  !isAllowed
                    ? 'opacity-35 cursor-not-allowed border-transparent text-[#4a5072] dark:text-[#b4bad6]'
                    : isActive
                    ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border-[#7c5cf0] shadow-xs cursor-pointer'
                    : 'border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] hover:bg-[#ede9fe]/60 dark:hover:bg-[#1b2141] hover:text-[#5b3fd0] dark:hover:text-[#c4b5fd] cursor-pointer'
                }`}
              >
                <span className="font-code text-xs font-bold">{config.abbr}</span>

                {!isAllowed && (
                  <span className="absolute bottom-1 right-1 p-0.5 rounded-[6px] bg-[#f0f2fa] dark:bg-[#1b2141] text-[#4a5072] dark:text-[#b4bad6]">
                    <Lock className="w-2.5 h-2.5" />
                  </span>
                )}

                {isAllowed && badgeCount > 0 && (
                  <span className={`absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-[6px] px-1 text-[9px] font-bold tabular-nums shadow-xs ${
                    isActive
                      ? 'bg-rose-600 text-white ring-2 ring-white dark:ring-[#151a33]'
                      : 'bg-[#7c5cf0] text-white ring-2 ring-white dark:ring-[#151a33]'
                  }`}>
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          }

          return (
            <button
              key={config.role}
              disabled={!isAllowed}
              onClick={() => {
                if (!isAllowed) return;
                onRoleChange(config.role);
                if (isMobile) {
                  setIsMobileOpen(false);
                }
              }}
              title={!isAllowed ? `Access Restricted: Requires ${config.role} or Admin credentials` : undefined}
              className={`w-full group px-2.5 py-2 rounded-[10px] font-semibold text-xs flex items-center justify-between gap-2 transition-all duration-150 ${
                !isAllowed
                  ? 'opacity-40 cursor-not-allowed text-[#4a5072] dark:text-[#b4bad6]'
                  : isActive
                  ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] font-bold shadow-2xs cursor-pointer'
                  : 'text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] hover:text-[#1a1d33] dark:hover:text-white cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`w-7 h-7 rounded-[8px] flex items-center justify-center font-code text-[11px] font-bold shrink-0 border ${
                  isActive
                    ? 'border-[#7c5cf0]/40 bg-white dark:bg-[#151a33] text-[#5b3fd0] dark:text-[#c4b5fd]'
                    : 'border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6]'
                }`}>
                  {config.abbr}
                </span>
                <span className="truncate">{config.label}</span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!isAllowed && (
                  <Lock className="w-3.5 h-3.5 text-[#4a5072] dark:text-[#b4bad6]" />
                )}
                {isAllowed && badgeCount > 0 && (
                  <span className={`text-[11px] whitespace-nowrap font-medium tabular-nums ${
                    isActive
                      ? 'text-[#5b3fd0] dark:text-[#c4b5fd] font-bold'
                      : 'text-[#4a5072] dark:text-[#b4bad6]'
                  }`}>
                    {badgeCount} {config.unitNote}
                  </span>
                )}
              </div>
            </button>
          );
        })}

        {((onOpenPatientsDirectory && canViewDirectory) || onOpenMessaging) && (
          <div className="pt-2.5 mt-2 border-t border-[#d9dcee] dark:border-[#2c3262] space-y-1">
            {onOpenPatientsDirectory && canViewDirectory && (
              collapsed ? (
                <button
                  type="button"
                  onClick={onOpenPatientsDirectory}
                  title={`All Patients${typeof totalPatientsCount === 'number' ? ` (${totalPatientsCount})` : ''}`}
                  className={`w-full h-11 rounded-[10px] font-code text-xs font-bold flex items-center justify-center transition-all border cursor-pointer ${
                    isPatientsDirectoryActive
                      ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border-[#7c5cf0]'
                      : 'border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6] hover:bg-[#ede9fe]/60 dark:hover:bg-[#1b2141]'
                  }`}
                >
                  Pa
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onOpenPatientsDirectory();
                    if (isMobile) setIsMobileOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-[10px] font-semibold text-xs flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    isPatientsDirectoryActive
                      ? 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] font-bold shadow-2xs'
                      : 'text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-7 h-7 rounded-[8px] flex items-center justify-center font-code text-[11px] font-bold shrink-0 border ${
                      isPatientsDirectoryActive
                        ? 'border-[#7c5cf0]/40 bg-white dark:bg-[#151a33] text-[#5b3fd0] dark:text-[#c4b5fd]'
                        : 'border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#4a5072] dark:text-[#b4bad6]'
                    }`}>
                      Pa
                    </span>
                    <span className="truncate">All Patients</span>
                  </div>
                  {typeof totalPatientsCount === 'number' && (
                    <span className="text-[11px] font-code tabular-nums text-[#4a5072] dark:text-[#b4bad6]">
                      {totalPatientsCount}
                    </span>
                  )}
                </button>
              )
            )}

            {onOpenMessaging && (
              collapsed ? (
                <button
                  type="button"
                  onClick={onOpenMessaging}
                  title={`Team chat${unreadMessageCount > 0 ? ` (${unreadMessageCount} unread)` : ''}`}
                  className="w-full h-11 relative rounded-[10px] font-bold text-xs flex items-center justify-center transition-all border border-[#d9dcee] dark:border-[#2c3262] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#5b3fd0] dark:text-[#c4b5fd] hover:bg-[#ede9fe]/60 dark:hover:bg-[#1b2141] cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  {unreadMessageCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-[6px] bg-[#7c5cf0] px-1 text-[9px] font-bold tabular-nums text-white ring-2 ring-white dark:ring-[#151a33] shadow-xs">
                      {unreadMessageCount}
                    </span>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onOpenMessaging();
                    if (isMobile) setIsMobileOpen(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-[10px] font-semibold text-xs flex items-center justify-between gap-2 transition-all cursor-pointer text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-[8px] flex items-center justify-center shrink-0 border border-[#7c5cf0]/30 dark:border-[#7c5cf0]/40 bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]">
                      <MessageSquare className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">Team chat</span>
                  </div>
                  {unreadMessageCount > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-[6px] bg-[#7c5cf0] px-1 text-[10px] font-bold tabular-nums text-white">
                      {unreadMessageCount}
                    </span>
                  )}
                </button>
              )
            )}
          </div>
        )}
      </>
    );
  };

  return (
    <>
      {/* 1. Mobile & Tablet Navigation Header */}
      <div className="lg:hidden h-16 bg-[#5b3fd0] dark:bg-[#151a33] text-white border-b border-[#4c32b8] dark:border-[#2c3262] px-4 flex items-center justify-between sticky top-0 z-30 w-full shrink-0 shadow-xs">
        <div className="flex items-center gap-2 overflow-hidden">
          {/* Back & Forward Arrows */}
          <div className="flex items-center gap-1 shrink-0 bg-white/10 p-1 rounded-[10px] border border-white/20">
            <button
              type="button"
              onClick={onGoBack}
              disabled={!canGoBack}
              className="p-1 rounded-[8px] bg-white/15 hover:bg-white/25 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
              title={previousRoleLabel ? `Back to ${previousRoleLabel}` : "Navigate Back"}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onGoForward}
              disabled={!canGoForward}
              className="p-1 rounded-[8px] bg-white/15 hover:bg-white/25 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
              title={nextRoleLabel ? `Forward to ${nextRoleLabel}` : "Navigate Forward"}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <ClinicLogo settings={clinicSettings} size="sm" showText className="max-w-[200px] text-white" />
        </div>
        <div className="flex items-center gap-1">
          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-[10px] transition-colors cursor-pointer"
              title="Clinic Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-[10px] transition-colors cursor-pointer relative"
            aria-label="Toggle Navigation Menu"
          >
            {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            {!isMobileOpen && unreadMessageCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#5b3fd0] dark:ring-[#151a33]" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Overlay Back Drop */}
      {isMobileOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-[#0b0e1f]/60 backdrop-blur-xs z-30 transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Mobile Menu Drawer Container */}
      <div className={`lg:hidden fixed top-16 bottom-0 left-0 w-64 bg-white dark:bg-[#151a33] border-r border-[#d9dcee] dark:border-[#2c3262] z-40 transition-transform duration-300 transform ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="px-4 py-3 bg-[#5b3fd0] dark:bg-[#1b2141] text-white text-[10px] font-mono font-bold uppercase tracking-wider">
            Workspaces Selector
          </div>
          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {renderNavItems(true)}
          </nav>
          
          <div className="p-4 border-t border-[#d9dcee] dark:border-[#2c3262] space-y-2.5">
            <ThemeToggle />
            {onOpenSettings && (
              <button
                onClick={() => {
                  setIsMobileOpen(false);
                  onOpenSettings();
                }}
                className="w-full py-2 px-3 bg-[#f4f5fb] dark:bg-[#0b0e1f] hover:bg-[#ede9fe] dark:hover:bg-[#1b2141] text-[#1a1d33] dark:text-[#e8eaf6] text-xs font-semibold rounded-[10px] flex items-center gap-2 cursor-pointer transition-all border border-[#b9bfdc] dark:border-[#3a4180]"
              >
                <Settings className="w-4 h-4 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                Clinic Settings ({clinicSettings?.currency || 'MWK'})
              </button>
            )}
            <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] p-3 rounded-[10px] flex items-center gap-3 border border-[#d9dcee] dark:border-[#2c3262]">
              <div className="w-8 h-8 bg-[#7c5cf0] rounded-full flex items-center justify-center text-white font-bold text-xs uppercase shadow-xs shrink-0">
                {(currentUser?.name || 'Staff').slice(0, 2).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-[#1a1d33] dark:text-white truncate">{currentUser?.name || 'Staff user'}</p>
                <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] truncate">{currentUser?.department || 'Department not set'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Desktop Persistent & Collapsible Sidebar */}
      <aside className={`hidden lg:flex ${isCollapsed ? 'w-20' : 'w-64'} bg-white dark:bg-[#151a33] border-r border-[#d9dcee] dark:border-[#2c3262] flex-col shrink-0 h-screen sticky top-0 z-20 transition-all duration-300 ease-in-out`}>
        {/* Brand Container - Indigo/Violet Header */}
        <div className={`bg-[#5b3fd0] dark:bg-[#1b2141] text-white border-b border-[#4c32b8] dark:border-[#2c3262] shrink-0 ${isCollapsed ? 'p-3.5 flex flex-col items-center gap-3' : 'p-4'}`}>
          {isCollapsed ? (
            <>
              <ClinicLogo settings={clinicSettings} size="sm" />
              <button
                type="button"
                onClick={toggleCollapse}
                className="p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-[10px] transition-colors cursor-pointer border border-white/20 shadow-2xs"
                title="Expand Sidebar (Click to expand navigation)"
              >
                <PanelLeftOpen className="w-5 h-5 text-white" />
              </button>
            </>
          ) : (
            <div className="flex items-center justify-between">
              <ClinicLogo settings={clinicSettings} size="md" showText className="max-w-[150px] text-white" />
              <div className="flex items-center gap-1">
                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="p-1.5 text-white/75 hover:text-white hover:bg-white/15 rounded-[8px] transition-colors cursor-pointer shrink-0"
                    title="Open Clinic Settings"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleCollapse}
                  className="p-1.5 text-white/85 hover:text-white hover:bg-white/20 bg-white/10 rounded-[8px] transition-colors cursor-pointer shrink-0 border border-white/20"
                  title="Collapse Sidebar"
                >
                  <PanelLeftClose className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Dashboard Workstations Navigation */}
        {!isCollapsed ? (
          <div className="px-4 pt-4 text-[10px] font-mono font-bold text-[#4a5072] dark:text-[#b4bad6] tracking-wider uppercase shrink-0 flex items-center justify-between">
            <span>Workstations</span>
          </div>
        ) : (
          <div className="pt-2 text-center text-[10px] font-mono font-bold text-[#b9bfdc] dark:text-[#3a4180] shrink-0">
            •••
          </div>
        )}
        
        <nav className={`flex-1 overflow-y-auto ${isCollapsed ? 'p-2 space-y-2' : 'p-3 space-y-1'}`}>
          {renderNavItems(false)}
        </nav>

        {/* User Block & Quick Settings Footer */}
        <div className={`border-t border-[#d9dcee] dark:border-[#2c3262] shrink-0 ${isCollapsed ? 'p-2 space-y-2 flex flex-col items-center' : 'p-3.5 space-y-2'}`}>

          {/* Theme Toggle Component */}
          <ThemeToggle collapsed={isCollapsed} />

          {isCollapsed ? (
            <>
              {onLogout && (
                <button
                  type="button"
                  onClick={() => onLogout()}
                  className="p-2 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-[10px] transition-colors cursor-pointer w-full flex justify-center"
                  title="Sign Out of MediTrack Pro"
                >
                  <LogOut className="w-4.5 h-4.5" />
                </button>
              )}
              <div 
                className="w-9 h-9 bg-[#7c5cf0] rounded-full flex items-center justify-center text-white font-bold text-xs uppercase shadow-xs shrink-0 cursor-pointer"
                title={`${currentUser?.name || 'Staff User'} · ${currentUser?.department || currentUser?.role || 'OPD'}`}
              >
                {userInitials}
              </div>
            </>
          ) : (
            <div className="bg-[#f4f5fb] dark:bg-[#0b0e1f] p-2.5 rounded-[10px] flex items-center justify-between border border-[#d9dcee] dark:border-[#2c3262] gap-2">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-8 h-8 bg-[#7c5cf0] rounded-full flex items-center justify-center text-white font-bold text-xs uppercase shadow-xs shrink-0">
                  {userInitials}
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-bold text-[#1a1d33] dark:text-white truncate">
                    {currentUser?.name || 'Staff User'}
                  </p>
                  <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] truncate">
                    Named login · {currentUser?.department || currentUser?.role || 'OPD'}
                  </p>
                </div>
              </div>

              {onLogout && (
                <button
                  type="button"
                  onClick={() => onLogout()}
                  className="p-1.5 text-[#4a5072] dark:text-[#b4bad6] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-[8px] transition-colors cursor-pointer shrink-0"
                  title="Sign Out / Switch Staff Account"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
