import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  DepartmentMessage, 
  BroadcastAnnouncement, 
  UserRole, 
  StaffUser, 
  Patient 
} from '../types';
import { 
  MessageSquare, 
  Send, 
  Search, 
  X, 
  User, 
  Building2, 
  Tag,
  Stethoscope,
  Activity,
  FlaskConical,
  Pill,
  DollarSign,
  Package,
  Shield,
  Users,
  Lock,
  CheckCheck,
  Circle,
  AlertCircle
} from 'lucide-react';
import { apiFetch } from '../lib/api';

interface DepartmentMessagingProps {
  currentRole: UserRole;
  currentStaffUser?: StaffUser | null;
  staffUsers?: StaffUser[];
  patients: Patient[];
  messages: DepartmentMessage[];
  announcements?: BroadcastAnnouncement[];
  onSendMessage: (msg: Omit<DepartmentMessage, 'id' | 'timestamp' | 'readBy'>) => void;
  onPostAnnouncement?: (announcement: Omit<BroadcastAnnouncement, 'id' | 'timestamp'>) => void;
  onMarkMessagesRead?: (messageIds: string[]) => void;
  onClose?: () => void;
  isModal?: boolean;
}

export const INITIAL_ANNOUNCEMENTS: BroadcastAnnouncement[] = [];

export const INITIAL_MESSAGES: DepartmentMessage[] = [];

export const getRoleDetails = (role: UserRole) => {
  switch (role) {
    case 'doctor':
      return { label: 'Doctor', icon: Stethoscope, badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200 dark:border-blue-800', avatarBg: 'bg-blue-600' };
    case 'nurse':
      return { label: 'Nurse', icon: Activity, badgeColor: 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 border-teal-200 dark:border-teal-800', avatarBg: 'bg-teal-600' };
    case 'lab_tech':
      return { label: 'Lab Tech', icon: FlaskConical, badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800', avatarBg: 'bg-amber-600' };
    case 'pharmacist':
      return { label: 'Pharmacist', icon: Pill, badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800', avatarBg: 'bg-emerald-600' };
    case 'billing':
      return { label: 'Billing Desk', icon: DollarSign, badgeColor: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800', avatarBg: 'bg-indigo-600' };
    case 'stock_manager':
      return { label: 'Stock Manager', icon: Package, badgeColor: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/70 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800', avatarBg: 'bg-cyan-600' };
    case 'admin':
      return { label: 'Administrator', icon: Shield, badgeColor: 'bg-[#ede9fe] text-[#5b3fd0] dark:bg-[#2a1f5c] dark:text-[#c4b5fd] border-[#7c5cf0]/30 dark:border-[#7c5cf0]/40', avatarBg: 'bg-[#7c5cf0]' };
    default:
      return { label: 'Staff', icon: User, badgeColor: 'bg-[#f4f5fb] text-[#1a1d33] dark:bg-[#1b2141] dark:text-[#e8eaf6] border-[#d9dcee] dark:border-[#2c3262]', avatarBg: 'bg-[#4a5072]' };
  }
};

export default function DepartmentMessaging({
  currentRole,
  currentStaffUser,
  staffUsers = [],
  patients,
  messages,
  onSendMessage,
  onMarkMessagesRead,
  onClose,
  isModal = false
}: DepartmentMessagingProps) {
  const [selectedChannelId, setSelectedChannelId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inputText, setInputText] = useState('');
  const [linkedPatientId, setLinkedPatientId] = useState<string>('');
  const [onlineStaffIds, setOnlineStaffIds] = useState<Set<string>>(() => new Set());

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentUser = currentStaffUser || null;
  const currentUserId = currentUser?.id;

  useEffect(() => {
    if (!currentUserId) {
      setOnlineStaffIds(new Set());
      return;
    }

    let isMounted = true;
    let isFetching = false;
    const refreshOnlineStaff = async () => {
      if (isFetching) return;
      isFetching = true;
      try {
        const response = await apiFetch('/api/auth/online-users');
        if (!response.ok) {
          throw new Error(`Online staff request failed (${response.status})`);
        }
        const data: unknown = await response.json();
        if (
          typeof data !== 'object' ||
          data === null ||
          !('onlineStaffIds' in data) ||
          !Array.isArray(data.onlineStaffIds)
        ) {
          throw new Error('Online staff response was invalid');
        }
        const staffIds = data.onlineStaffIds.filter((id): id is string => typeof id === 'string');
        if (isMounted) setOnlineStaffIds(new Set(staffIds));
      } catch (error) {
        console.error('Unable to refresh online staff status:', error);
        if (isMounted) setOnlineStaffIds(new Set());
      } finally {
        isFetching = false;
      }
    };

    void refreshOnlineStaff();
    const intervalId = window.setInterval(() => void refreshOnlineStaff(), 15_000);
    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [currentUserId]);

  // Active registered staff accounts (excluding current user from direct messaging list)
  const activeStaff = useMemo(() => {
    return staffUsers.filter(u => u.status === 'active');
  }, [staffUsers]);

  const otherStaff = useMemo(() => {
    if (!currentUser) return activeStaff;
    return activeStaff.filter(u => u.id !== currentUser.id);
  }, [activeStaff, currentUser]);

  const selectedStaff = useMemo(() => {
    if (selectedChannelId === 'all') return null;
    return otherStaff.find(s => s.id === selectedChannelId) || null;
  }, [otherStaff, selectedChannelId]);

  // Filter staff by search query (name, role, department, username)
  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return otherStaff;
    return otherStaff.filter(s =>
      s.name.toLowerCase().includes(q) ||
      (s.department && s.department.toLowerCase().includes(q)) ||
      s.role.toLowerCase().includes(q) ||
      (s.username && s.username.toLowerCase().includes(q))
    );
  }, [otherStaff, searchQuery]);

  // Unread counts calculation
  const allStaffUnreadCount = useMemo(() => {
    if (!currentUser) return 0;
    return messages.filter(m => 
      (!m.recipientStaffId || m.recipientDepartment === 'all') &&
      m.senderId !== currentUser.id &&
      !m.readBy.includes(currentUser.id)
    ).length;
  }, [messages, currentUser]);

  const getStaffUnreadCount = (staffId: string) => {
    if (!currentUser) return 0;
    return messages.filter(m => 
      m.senderId === staffId &&
      m.recipientStaffId === currentUser.id &&
      !m.readBy.includes(currentUser.id)
    ).length;
  };

  // Filter messages for current selected view
  const channelMessages = useMemo(() => {
    if (!currentUser) return [];

    if (selectedChannelId === 'all') {
      // Clinic-wide messages visible to all staff
      return messages.filter(msg => !msg.recipientStaffId || msg.recipientDepartment === 'all');
    }

    if (selectedStaff) {
      // Private direct messages strictly between currentUser and selectedStaff
      return messages.filter(msg => 
        (msg.senderId === currentUser.id && msg.recipientStaffId === selectedStaff.id) ||
        (msg.senderId === selectedStaff.id && msg.recipientStaffId === currentUser.id)
      );
    }

    return [];
  }, [messages, selectedChannelId, selectedStaff, currentUser]);

  // Mark visible unread messages as read
  useEffect(() => {
    if (!currentUser || !onMarkMessagesRead) return;
    const unreadIds = channelMessages
      .filter(m => m.senderId !== currentUser.id && !m.readBy.includes(currentUser.id))
      .map(m => m.id);

    if (unreadIds.length > 0) {
      onMarkMessagesRead(unreadIds);
    }
  }, [channelMessages, currentUser, onMarkMessagesRead]);

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [channelMessages.length, selectedChannelId]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !currentUser) return;

    const linkedPatient = patients.find(p => p.id === linkedPatientId);

    if (selectedChannelId === 'all') {
      // Clinic-wide broadcast
      onSendMessage({
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        senderDepartment: currentUser.department || currentUser.role,
        recipientDepartment: 'all',
        recipientStaffId: undefined,
        patientId: linkedPatientId || undefined,
        patientName: linkedPatient ? linkedPatient.name : undefined,
        text: inputText.trim(),
        priority: 'normal'
      });
    } else if (selectedStaff) {
      // Direct message to registered staff user
      onSendMessage({
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        senderDepartment: currentUser.department || currentUser.role,
        recipientDepartment: selectedStaff.department || selectedStaff.role,
        recipientStaffId: selectedStaff.id,
        patientId: linkedPatientId || undefined,
        patientName: linkedPatient ? linkedPatient.name : undefined,
        text: inputText.trim(),
        priority: 'normal'
      });
    }

    setInputText('');
    setLinkedPatientId('');
  };

  return (
    <div className={`flex flex-col bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] rounded-[14px] shadow-xl overflow-hidden ${isModal ? 'h-[85vh] max-h-[720px] w-full max-w-5xl mx-auto' : 'h-[620px] w-full'}`}>
      
      {/* HEADER */}
      <div className="bg-white dark:bg-[#151a33] border-b border-[#d9dcee] dark:border-[#2c3262] px-5 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#7c5cf0] rounded-[10px] flex items-center justify-center text-white shadow-xs">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-[#1a1d33] dark:text-white">
                Staff Inter-Department Messaging
              </h2>
              <span className="px-2 py-0.5 rounded-[6px] text-[10px] font-bold bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] border border-[#7c5cf0]/30 dark:border-[#7c5cf0]/40">
                Registered Users Only
              </span>
            </div>
            <p className="text-xs text-[#4a5072] dark:text-[#b4bad6]">
              Clinic-wide broadcasts and private direct messages between verified staff
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white hover:bg-[#f4f5fb] dark:hover:bg-[#1b2141] rounded-[10px] transition-colors cursor-pointer"
            title="Close Chat"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT CONTACTS SIDEBAR */}
        <div className="w-72 bg-[#f4f5fb] dark:bg-[#0b0e1f] border-r border-[#d9dcee] dark:border-[#2c3262] flex flex-col shrink-0">
          
          {/* Search Box */}
          <div className="p-3 border-b border-[#d9dcee] dark:border-[#2c3262]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#4a5072] dark:text-[#b4bad6]" />
              <input
                type="text"
                placeholder="Search staff, role or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-[#151a33] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] text-[#1a1d33] dark:text-white placeholder:text-[#4a5072] dark:placeholder:text-[#b4bad6]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-[#4a5072] hover:text-[#1a1d33] dark:text-[#b4bad6] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Channels & Registered Staff List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-3">
            
            {/* Section 1: Community Channels */}
            <div>
              <div className="px-2.5 py-1 text-[10px] font-bold font-mono tracking-wider uppercase text-[#4a5072] dark:text-[#b4bad6]">
                Clinic Channels
              </div>
              <button
                type="button"
                onClick={() => setSelectedChannelId('all')}
                className={`w-full px-3 py-2 rounded-[10px] text-left transition-all cursor-pointer flex items-center justify-between mt-0.5 ${
                  selectedChannelId === 'all'
                    ? 'bg-[#7c5cf0] text-white shadow-xs font-bold'
                    : 'text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-white dark:hover:bg-[#1b2141]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-7 h-7 rounded-[8px] flex items-center justify-center shrink-0 ${
                    selectedChannelId === 'all' ? 'bg-white/20 text-white' : 'bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd]'
                  }`}>
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-bold truncate">All Staff Hub</div>
                    <div className={`text-[10px] truncate ${selectedChannelId === 'all' ? 'text-white/80' : 'text-[#4a5072] dark:text-[#b4bad6]'}`}>
                      Clinic-wide broadcast
                    </div>
                  </div>
                </div>

                {allStaffUnreadCount > 0 && (
                  <span className={`text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-[6px] ${
                    selectedChannelId === 'all' ? 'bg-white text-[#5b3fd0]' : 'bg-[#7c5cf0] text-white'
                  }`}>
                    {allStaffUnreadCount}
                  </span>
                )}
              </button>
            </div>

            {/* Section 2: Registered Staff (1-on-1 Direct Messaging) */}
            <div>
              <div className="px-2.5 py-1 text-[10px] font-bold font-mono tracking-wider uppercase text-[#4a5072] dark:text-[#b4bad6] flex items-center justify-between">
                <span>Registered Staff</span>
                <span className="text-[9px] tabular-nums bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] px-1.5 py-0.5 rounded-[6px]">
                  {otherStaff.length}
                </span>
              </div>

              <div className="mt-1 space-y-1">
                {filteredStaff.length === 0 ? (
                  <div className="px-3 py-4 text-center text-[#4a5072] dark:text-[#b4bad6] text-xs">
                    {searchQuery ? (
                      <p>No staff matching "{searchQuery}"</p>
                    ) : (
                      <p className="text-[11px] leading-relaxed">
                        No other registered staff accounts found. Register staff members in Admin &gt; Staff Management.
                      </p>
                    )}
                  </div>
                ) : (
                  filteredStaff.map((staff) => {
                    const isSelected = selectedChannelId === staff.id;
                    const roleInfo = getRoleDetails(staff.role);
                    const RoleIcon = roleInfo.icon;
                    const unreadCount = getStaffUnreadCount(staff.id);
                    const isOnline = onlineStaffIds.has(staff.id);
                    const initials = staff.name
                      .split(' ')
                      .map(p => p[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase();

                    return (
                      <button
                        key={staff.id}
                        type="button"
                        onClick={() => setSelectedChannelId(staff.id)}
                        className={`w-full px-3 py-2 rounded-[10px] text-left transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-[#7c5cf0] text-white shadow-xs font-bold'
                            : 'text-[#1a1d33] dark:text-[#e8eaf6] hover:bg-white dark:hover:bg-[#1b2141]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Avatar with role color & online dot */}
                          <div className="relative shrink-0">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-2xs ${
                              isSelected ? 'bg-white/20' : roleInfo.avatarBg
                            }`}>
                              {initials}
                            </div>
                            <span
                              role="img"
                              aria-label={isOnline ? 'Online' : 'Offline'}
                              title={isOnline ? 'Online' : 'Offline'}
                              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#151a33] ${
                                isOnline ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-600'
                              }`}
                            />
                          </div>

                          <div className="truncate min-w-0">
                            <div className="text-xs font-bold truncate flex items-center gap-1.5">
                              <span>{staff.name}</span>
                            </div>
                            <div className={`text-[10px] truncate flex items-center gap-1 ${
                              isSelected ? 'text-white/80' : 'text-[#4a5072] dark:text-[#b4bad6]'
                            }`}>
                              <RoleIcon className="w-3 h-3 shrink-0" />
                              <span className="truncate">{staff.department || roleInfo.label}</span>
                            </div>
                          </div>
                        </div>

                        {unreadCount > 0 && (
                          <span className={`text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-[6px] shrink-0 ml-1.5 ${
                            isSelected ? 'bg-white text-[#5b3fd0]' : 'bg-rose-600 text-white'
                          }`}>
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

          </div>

          {/* Current User Profile Footer */}
          <div className="p-3 bg-white dark:bg-[#151a33] border-t border-[#d9dcee] dark:border-[#2c3262] flex items-center gap-2.5">
            {currentUser ? (
              <>
                <div className="relative shrink-0">
                  <div className="w-8 h-8 rounded-full bg-[#7c5cf0] text-white font-bold flex items-center justify-center text-xs">
                    {currentUser.name.charAt(0)}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#151a33]" />
                </div>
                <div className="overflow-hidden min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#1a1d33] dark:text-white truncate">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-[#4a5072] dark:text-[#b4bad6] truncate flex items-center gap-1">
                    <span>{currentUser.department || currentUser.role}</span>
                    <span className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">• Active</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-[11px] text-rose-500 font-medium flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Not signed in</span>
              </div>
            )}
          </div>

        </div>

        {/* RIGHT CHAT PANEL */}
        <div className="flex-1 flex flex-col bg-white dark:bg-[#151a33]">
          
          {/* Active Contact Header */}
          <div className="px-4 py-3 border-b border-[#d9dcee] dark:border-[#2c3262] flex items-center justify-between shrink-0 bg-white dark:bg-[#151a33]">
            {selectedChannelId === 'all' ? (
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[8px] bg-[#ede9fe] dark:bg-[#2a1f5c] text-[#5b3fd0] dark:text-[#c4b5fd] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-xs sm:text-sm text-[#1a1d33] dark:text-white">
                    All Staff Hub
                  </h3>
                  <p className="text-[10px] text-[#4a5072] dark:text-[#b4bad6]">
                    Clinic-wide public channel • Visible to all registered staff members
                  </p>
                </div>
              </div>
            ) : selectedStaff ? (
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-2xs ${
                    getRoleDetails(selectedStaff.role).avatarBg
                  }`}>
                    {selectedStaff.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#151a33]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-xs sm:text-sm text-[#1a1d33] dark:text-white">
                      {selectedStaff.name}
                    </h3>
                    <span className={`px-1.5 py-0.5 rounded-[6px] text-[9px] font-bold border ${getRoleDetails(selectedStaff.role).badgeColor}`}>
                      {selectedStaff.role.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-[#4a5072] dark:text-[#b4bad6]">
                    <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Private 1-on-1 Direct Message • Only visible to you and {selectedStaff.name}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#4a5072] dark:text-[#b4bad6]">Select a conversation</div>
            )}

            <div className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-mono tabular-nums">
              {channelMessages.length} message{channelMessages.length === 1 ? '' : 's'}
            </div>
          </div>

          {/* Chat Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f4f5fb] dark:bg-[#0b0e1f]">
            {channelMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-[#4a5072] dark:text-[#b4bad6] py-12">
                <div className="w-12 h-12 rounded-[12px] bg-[#ede9fe] dark:bg-[#2a1f5c] flex items-center justify-center mb-3">
                  <MessageSquare className="w-6 h-6 text-[#5b3fd0] dark:text-[#c4b5fd]" />
                </div>
                <p className="text-xs font-bold text-[#1a1d33] dark:text-white">
                  {selectedChannelId === 'all' 
                    ? 'No clinic-wide broadcast messages yet'
                    : `No direct messages yet with ${selectedStaff?.name || 'this staff member'}`}
                </p>
                <p className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] max-w-sm mt-1">
                  {selectedChannelId === 'all'
                    ? 'Send a message below to broadcast an update to all registered clinic team members.'
                    : 'Send a private message below. Only you and this staff member will be able to see the conversation.'}
                </p>
              </div>
            ) : (
              channelMessages.map((msg) => {
                const isMe = currentUser ? msg.senderId === currentUser.id : false;
                const isRead = selectedStaff ? msg.readBy.includes(selectedStaff.id) : msg.readBy.length > 1;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[80%] ${isMe ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                  >
                    {/* Sender Info Header */}
                    <div className="flex items-center gap-1.5 mb-1 px-1 text-[10px]">
                      <span className="font-bold text-[#1a1d33] dark:text-[#e8eaf6]">
                        {isMe ? 'You' : msg.senderName}
                      </span>
                      {selectedChannelId === 'all' && !isMe && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-[6px] bg-white dark:bg-[#151a33] border border-[#d9dcee] dark:border-[#2c3262] text-[#4a5072] dark:text-[#b4bad6] font-semibold uppercase">
                          {msg.senderDepartment || msg.senderRole}
                        </span>
                      )}
                      <span className="text-[#4a5072] dark:text-[#b4bad6] tabular-nums">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {/* Speech Bubble */}
                    <div
                      className={`p-3 rounded-[12px] text-xs leading-relaxed shadow-2xs ${
                        isMe
                          ? 'bg-[#7c5cf0] text-white rounded-tr-[4px]'
                          : 'bg-white dark:bg-[#151a33] text-[#1a1d33] dark:text-[#e8eaf6] border border-[#d9dcee] dark:border-[#2c3262] rounded-tl-[4px]'
                      }`}
                    >
                      {/* Linked patient badge if present */}
                      {msg.patientName && (
                        <div className={`mb-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] text-[10px] font-bold ${
                          isMe 
                            ? 'bg-white/20 text-white border border-white/25' 
                            : 'bg-[#ede9fe] text-[#5b3fd0] dark:bg-[#2a1f5c] dark:text-[#c4b5fd] border border-[#7c5cf0]/30 dark:border-[#7c5cf0]/40'
                        }`}>
                          <Tag className="w-3 h-3" />
                          <span>Patient: {msg.patientName}</span>
                        </div>
                      )}
                      
                      <p className="whitespace-pre-wrap">{msg.text}</p>

                      {/* Delivery / Read indicator for current user's messages */}
                      {isMe && (
                        <div className="flex items-center justify-end gap-1 mt-1 text-[9px] text-white/80">
                          <CheckCheck className={`w-3.5 h-3.5 ${isRead ? 'text-emerald-300' : 'text-white/70'}`} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <div className="p-3 bg-white dark:bg-[#151a33] border-t border-[#d9dcee] dark:border-[#2c3262]">
            {!currentUser ? (
              <div className="p-2.5 rounded-[10px] bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>Only registered and logged-in staff members can send messages. Please log in to participate.</span>
              </div>
            ) : (
              <form onSubmit={handleSend} className="space-y-2">
                {/* Optional Patient Case Tagging */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#4a5072] dark:text-[#b4bad6] font-semibold flex items-center gap-1">
                    <Tag className="w-3 h-3 text-[#5b3fd0] dark:text-[#c4b5fd]" /> Link Patient Case (Optional):
                  </span>
                  <select
                    value={linkedPatientId}
                    onChange={(e) => setLinkedPatientId(e.target.value)}
                    className="text-[11px] bg-[#f4f5fb] dark:bg-[#0b0e1f] text-[#1a1d33] dark:text-white border border-[#b9bfdc] dark:border-[#3a4180] rounded-[8px] px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-[#7c5cf0]"
                  >
                    <option value="">None (General Message)</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.id})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Input + Send Button */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={
                      selectedChannelId === 'all'
                        ? 'Broadcast a message to All Staff...'
                        : selectedStaff
                        ? `Message ${selectedStaff.name}...`
                        : 'Type your message...'
                    }
                    className="flex-1 px-3.5 py-2 text-xs bg-[#f4f5fb] dark:bg-[#0b0e1f] border border-[#b9bfdc] dark:border-[#3a4180] rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#7c5cf0] text-[#1a1d33] dark:text-white placeholder:text-[#4a5072] dark:placeholder:text-[#b4bad6]"
                  />
                  <button
                    type="submit"
                    disabled={!inputText.trim()}
                    className="px-4 py-2 bg-[#7c5cf0] hover:bg-[#6a48e0] text-white font-semibold text-xs rounded-[10px] shadow-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <span>Send</span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
