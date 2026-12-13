import React, { useState } from 'react';
import { UserRole, ClinicSettings, StaffUser } from '../types';
import { ClinicLogo } from './ClinicLogo';
import { ThemeToggle } from './theme-toggle';
import { 
  Stethoscope, 
  Activity, 
  FlaskConical, 
  Pill, 
  DollarSign, 
  PackageCheck,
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
    role: 'admin', 
    abbr: 'Ad',
    label: 'Clinic Admin', 
    unitNote: 'to action',
    icon: PackageCheck, 
    color: 'bg-blue-600 text-white', 
    hoverColor: 'hover:bg-slate-50 text-slate-700',
    description: 'Bulk Inventory, Transfers & Reports'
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
    if (!currentUser) return true;
    if (currentUser.role === 'admin') return true;
    if (currentUser.role === targetRole) return true;
    if (currentUser.role === 'doctor' && (targetRole === 'doctor' || targetRole === 'nurse' || targetRole === 'lab_tech')) {
      return true;
    }
    return false;
  };

  const userInitials = (currentUser?.name || 'AD')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() || '')
    .join('') || 'AD';

  const renderNavItems = (isMobile: boolean) => {
    const collapsed = isCollapsed && !isMobile;
    const canViewDirectory = !currentUser || currentUser.role === 'admin' || currentUser.role === 'nurse' || currentUser.role === 'doctor';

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
          if (config.role === 'admin') badgeCount = counts.lowStock;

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
                className={`w-full h-11 relative group rounded-xl font-bold text-xs flex items-center justify-center transition-all duration-150 border ${
                  !isAllowed
                    ? 'opacity-35 cursor-not-allowed border-transparent text-slate-400 dark:text-slate-600'
                    : isActive
                    ? 'bg-purple-50 dark:bg-purple-950/60 text-[#6F2DBD] dark:text-purple-200 border-[#8D4BD5] shadow-xs cursor-pointer'
                    : 'border-slate-200/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-purple-50 dark:hover:bg-slate-800 hover:text-[#6F2DBD] dark:hover:text-purple-300 cursor-pointer'
                }`}
              >
                <span className="font-code text-xs font-bold">{config.abbr}</span>

                {!isAllowed && (
                  <span className="absolute bottom-1 right-1 p-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    <Lock className="w-2.5 h-2.5" />
                  </span>
                )}

                {isAllowed && badgeCount > 0 && (
                  <span className={`absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[9px] font-bold shadow-xs ${
                    isActive
                      ? 'bg-rose-500 text-white ring-2 ring-white dark:ring-slate-900'
                      : 'bg-[#6F2DBD] text-white ring-2 ring-white dark:ring-slate-900'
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
              className={`w-full group px-2.5 py-2 rounded-xl font-semibold text-xs flex items-center justify-between gap-2 transition-all duration-150 ${
                !isAllowed
                  ? 'opacity-40 cursor-not-allowed text-slate-400 dark:text-slate-600'
                  : isActive
                  ? 'bg-purple-50 dark:bg-purple-950/60 text-[#3b1fa8] dark:text-purple-100 font-bold shadow-2xs cursor-pointer'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-code text-[11px] font-bold shrink-0 border ${
                  isActive
                    ? 'border-[#8D4BD5]/50 bg-white/80 dark:bg-purple-900/40 text-[#6F2DBD] dark:text-purple-200'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}>
                  {config.abbr}
                </span>
                <span className="truncate">{config.label}</span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!isAllowed && (
                  <Lock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                )}
                {isAllowed && badgeCount > 0 && (
                  <span className={`text-[11px] whitespace-nowrap font-medium ${
                    isActive
                      ? 'text-[#6F2DBD] dark:text-purple-300 font-bold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}>
                    {badgeCount} {config.unitNote}
                  </span>
                )}
              </div>
            </button>
          );
        })}

        {onOpenPatientsDirectory && canViewDirectory && (
          <div className="pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-800">
            {collapsed ? (
              <button
                type="button"
                onClick={onOpenPatientsDirectory}
                title={`All Patients${typeof totalPatientsCount === 'number' ? ` (${totalPatientsCount})` : ''}`}
                className={`w-full h-11 rounded-xl font-code text-xs font-bold flex items-center justify-center transition-all border cursor-pointer ${
                  isPatientsDirectoryActive
                    ? 'bg-purple-50 dark:bg-purple-950/60 text-[#6F2DBD] dark:text-purple-200 border-[#8D4BD5]'
                    : 'border-slate-200/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-purple-50 dark:hover:bg-slate-800'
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
                className={`w-full px-2.5 py-2 rounded-xl font-semibold text-xs flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  isPatientsDirectoryActive
                    ? 'bg-purple-50 dark:bg-purple-950/60 text-[#3b1fa8] dark:text-purple-100 font-bold shadow-2xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-code text-[11px] font-bold shrink-0 border ${
                    isPatientsDirectoryActive
                      ? 'border-[#8D4BD5]/50 bg-white/80 dark:bg-purple-900/40 text-[#6F2DBD] dark:text-purple-200'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}>
                    Pa
                  </span>
                  <span className="truncate">All Patients</span>
                </div>
                {typeof totalPatientsCount === 'number' && (
                  <span className="text-[11px] font-code text-slate-500 dark:text-slate-400">
                    {totalPatientsCount}
                  </span>
                )}
              </button>
            )}
          </div>
        )}
      </>
    );
  };

  return (
    <>
      {/* 1. Mobile & Tablet Navigation Header */}
      <div className="lg:hidden h-16 bg-[#6F2DBD] text-white border-b border-purple-800 px-4 flex items-center justify-between sticky top-0 z-30 w-full shrink-0 shadow-xs">
        <div className="flex items-center gap-2 overflow-hidden">
          {/* Back & Forward Arrows */}
          <div className="flex items-center gap-1 shrink-0 bg-white/10 p-1 rounded-xl border border-white/20">
            <button
              type="button"
              onClick={onGoBack}
              disabled={!canGoBack}
              className="p-1 rounded-lg bg-white/20 hover:bg-white/30 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
              title={previousRoleLabel ? `Back to ${previousRoleLabel}` : "Navigate Back"}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onGoForward}
              disabled={!canGoForward}
              className="p-1 rounded-lg bg-white/20 hover:bg-white/30 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
              title={nextRoleLabel ? `Forward to ${nextRoleLabel}` : "Navigate Forward"}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <ClinicLogo settings={clinicSettings} size="sm" showText className="max-w-[200px] text-white" />
        </div>
        <div className="flex items-center gap-1">
          {onOpenMessaging && (
            <button
              type="button"
              onClick={onOpenMessaging}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer relative"
              title="Chat"
            >
              <MessageSquare className="w-5 h-5 text-white" />
              {unreadMessageCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white shadow-xs">
                  {unreadMessageCount}
                </span>
              )}
            </button>
          )}
          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              title="Clinic Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            aria-label="Toggle Navigation Menu"
          >
            {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Overlay Back Drop */}
      {isMobileOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-30 transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Mobile Menu Drawer Container */}
      <div className={`lg:hidden fixed top-16 bottom-0 left-0 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-40 transition-transform duration-300 transform ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="px-4 py-3 bg-[#6F2DBD] text-white text-[10px] font-mono font-bold uppercase tracking-wider">
            Workspaces Selector
          </div>
          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {renderNavItems(true)}
          </nav>
          
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <ThemeToggle />
            {onOpenSettings && (
              <button
                onClick={() => {
                  setIsMobileOpen(false);
                  onOpenSettings();
                }}
                className="w-full py-2 px-3 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer transition-all border border-slate-200 dark:border-slate-700"
              >
                <Settings className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                Clinic Settings ({clinicSettings?.currency || 'MWK'})
              </button>
            )}
            <div className="bg-slate-50 dark:bg-slate-800/80 p-3 rounded-xl flex items-center gap-3 border border-slate-200 dark:border-slate-700">
              <div className="w-8 h-8 bg-[#6F2DBD] rounded-full flex items-center justify-center text-white font-bold text-xs uppercase shadow-xs shrink-0">
                {(currentUser?.name || 'AD').slice(0, 2).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{currentUser?.name || 'Dr. Sarah Chen'}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{currentUser?.department || 'Administrator (OPD)'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Desktop Persistent & Collapsible Sidebar */}
      <aside className={`hidden lg:flex ${isCollapsed ? 'w-20' : 'w-64'} bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-col shrink-0 h-screen sticky top-0 z-20 transition-all duration-300 ease-in-out`}>
        {/* Brand Container - Grape Side Header */}
        <div className={`bg-[#6F2DBD] text-white border-b border-purple-800 shrink-0 ${isCollapsed ? 'p-3.5 flex flex-col items-center gap-3' : 'p-4'}`}>
          {isCollapsed ? (
            <>
              <ClinicLogo settings={clinicSettings} size="sm" />
              <button
                type="button"
                onClick={toggleCollapse}
                className="p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-xl transition-colors cursor-pointer border border-white/20 shadow-2xs"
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
                    className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer shrink-0"
                    title="Open Clinic Settings"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleCollapse}
                  className="p-1.5 text-white/80 hover:text-white hover:bg-white/20 bg-white/10 rounded-lg transition-colors cursor-pointer shrink-0 border border-white/20"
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
          <div className="px-4 pt-4 text-[10px] font-mono font-bold text-slate-400 tracking-wider uppercase shrink-0 flex items-center justify-between">
            <span>Workstations</span>
          </div>
        ) : (
          <div className="pt-2 text-center text-[10px] font-mono font-bold text-slate-300 shrink-0">
            •••
          </div>
        )}
        
        <nav className={`flex-1 overflow-y-auto ${isCollapsed ? 'p-2 space-y-2' : 'p-3 space-y-1'}`}>
          {renderNavItems(false)}
        </nav>

        {/* User Block & Quick Settings Footer */}
        <div className={`border-t border-slate-200 dark:border-slate-800 shrink-0 ${isCollapsed ? 'p-2 space-y-2 flex flex-col items-center' : 'p-3.5 space-y-2'}`}>

          {/* Theme Toggle Component */}
          <ThemeToggle collapsed={isCollapsed} />

          {isCollapsed ? (
            <>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="p-2 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer w-full flex justify-center"
                  title="Sign Out of MediTrack Pro"
                >
                  <LogOut className="w-4.5 h-4.5" />
                </button>
              )}
              <div 
                className="w-9 h-9 bg-[#8D4BD5] rounded-full flex items-center justify-center text-white font-bold text-xs uppercase shadow-xs shrink-0 cursor-pointer"
                title={`${currentUser?.name || 'Staff User'} · ${currentUser?.department || currentUser?.role || 'OPD'}`}
              >
                {userInitials}
              </div>
            </>
          ) : (
            <div className="bg-slate-50 dark:bg-slate-800/90 p-2.5 rounded-xl flex items-center justify-between border border-slate-200 dark:border-slate-700 gap-2">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-8 h-8 bg-[#8D4BD5] rounded-full flex items-center justify-center text-white font-bold text-xs uppercase shadow-xs shrink-0">
                  {userInitials}
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                    {currentUser?.name || 'Staff User'}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    Named login · {currentUser?.department || currentUser?.role || 'OPD'}
                  </p>
                </div>
              </div>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer shrink-0"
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
