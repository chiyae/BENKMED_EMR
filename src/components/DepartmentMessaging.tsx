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
  Shield,
  Users,
  Lock,
  CheckCheck,
  Circle,
  AlertCircle
} from 'lucide-react';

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
    case 'admin':
      return { label: 'Administrator', icon: Shield, badgeColor: 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300 border-purple-200 dark:border-purple-800', avatarBg: 'bg-purple-600' };
    default:
      return { label: 'Staff', icon: User, badgeColor: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700', avatarBg: 'bg-slate-600' };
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

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentUser = currentStaffUser || null;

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
    <div className={`flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden ${isModal ? 'h-[85vh] max-h-[720px] w-full max-w-5xl mx-auto' : 'h-[620px] w-full'}`}>
      
      {/* HEADER */}
      <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-5 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#8D4BD5] rounded-xl flex items-center justify-center text-white shadow-xs">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Staff Inter-Department Messaging
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                Registered Users Only
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Clinic-wide broadcasts and private direct messages between verified staff
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:text-slate-300 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            title="Close Chat"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT CONTACTS SIDEBAR */}
        <div className="w-72 bg-slate-50 dark:bg-slate-900/60 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0">
          
          {/* Search Box */}
          <div className="p-3 border-b border-slate-200 dark:border-slate-800">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Search staff, role or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 dark:text-slate-100 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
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
              <div className="px-2.5 py-1 text-[10px] font-bold font-mono tracking-wider uppercase text-slate-400 dark:text-slate-500">
                Clinic Channels
              </div>
              <button
                type="button"
                onClick={() => setSelectedChannelId('all')}
                className={`w-full px-3 py-2 rounded-xl text-left transition-all cursor-pointer flex items-center justify-between mt-0.5 ${
                  selectedChannelId === 'all'
                    ? 'bg-[#8D4BD5] text-white shadow-xs font-bold'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    selectedChannelId === 'all' ? 'bg-white/20 text-white' : 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                  }`}>
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-bold truncate">All Staff Hub</div>
                    <div className={`text-[10px] truncate ${selectedChannelId === 'all' ? 'text-purple-100' : 'text-slate-400'}`}>
                      Clinic-wide broadcast
                    </div>
                  </div>
                </div>

                {allStaffUnreadCount > 0 && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    selectedChannelId === 'all' ? 'bg-white text-purple-800' : 'bg-[#8D4BD5] text-white'
                  }`}>
                    {allStaffUnreadCount}
                  </span>
                )}
              </button>
            </div>

            {/* Section 2: Registered Staff (1-on-1 Direct Messaging) */}
            <div>
              <div className="px-2.5 py-1 text-[10px] font-bold font-mono tracking-wider uppercase text-slate-400 dark:text-slate-500 flex items-center justify-between">
                <span>Registered Staff</span>
                <span className="text-[9px] bg-slate-200 dark:bg-slate-800 px-1.5 py-0.2 rounded-full">
                  {otherStaff.length}
                </span>
              </div>

              <div className="mt-1 space-y-1">
                {filteredStaff.length === 0 ? (
                  <div className="px-3 py-4 text-center text-slate-400 dark:text-slate-500 text-xs">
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
                        className={`w-full px-3 py-2 rounded-xl text-left transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-[#8D4BD5] text-white shadow-xs font-bold'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/80'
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
                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                          </div>

                          <div className="truncate min-w-0">
                            <div className="text-xs font-bold truncate flex items-center gap-1.5">
                              <span>{staff.name}</span>
                            </div>
                            <div className={`text-[10px] truncate flex items-center gap-1 ${
                              isSelected ? 'text-purple-100' : 'text-slate-400 dark:text-slate-400'
                            }`}>
                              <RoleIcon className="w-3 h-3 shrink-0" />
                              <span className="truncate">{staff.department || roleInfo.label}</span>
                            </div>
                          </div>
                        </div>

                        {unreadCount > 0 && (
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ml-1.5 ${
                            isSelected ? 'bg-white text-purple-800' : 'bg-rose-500 text-white'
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
          <div className="p-3 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
            {currentUser ? (
              <>
                <div className="relative shrink-0">
                  <div className="w-8 h-8 rounded-full bg-[#8D4BD5] text-white font-bold flex items-center justify-center text-xs">
                    {currentUser.name.charAt(0)}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-800" />
                </div>
                <div className="overflow-hidden min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate dark:text-slate-400 flex items-center gap-1">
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
        <div className="flex-1 flex flex-col bg-white dark:bg-slate-900">
          
          {/* Active Contact Header */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 bg-white dark:bg-slate-800">
            {selectedChannelId === 'all' ? (
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                    All Staff Hub
                  </h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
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
                  <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-800" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                      {selectedStaff.name}
                    </h3>
                    <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${getRoleDetails(selectedStaff.role).badgeColor}`}>
                      {selectedStaff.role.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                    <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Private 1-on-1 Direct Message • Only visible to you and {selectedStaff.name}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500">Select a conversation</div>
            )}

            <div className="text-[11px] text-slate-400 font-mono">
              {channelMessages.length} message{channelMessages.length === 1 ? '' : 's'}
            </div>
          </div>

          {/* Chat Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-slate-900/60">
            {channelMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-12 dark:text-slate-500">
                <div className="w-12 h-12 rounded-full bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center mb-3">
                  <MessageSquare className="w-6 h-6 text-[#8D4BD5]" />
                </div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {selectedChannelId === 'all' 
                    ? 'No clinic-wide broadcast messages yet'
                    : `No direct messages yet with ${selectedStaff?.name || 'this staff member'}`}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 max-w-sm mt-1">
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
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {isMe ? 'You' : msg.senderName}
                      </span>
                      {selectedChannelId === 'all' && !isMe && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-semibold uppercase">
                          {msg.senderDepartment || msg.senderRole}
                        </span>
                      )}
                      <span className="text-slate-400 dark:text-slate-500">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {/* Speech Bubble */}
                    <div
                      className={`p-3 rounded-xl text-xs leading-relaxed shadow-2xs ${
                        isMe
                          ? 'bg-[#8D4BD5] text-white rounded-tr-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-tl-xs'
                      }`}
                    >
                      {/* Linked patient badge if present */}
                      {msg.patientName && (
                        <div className={`mb-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          isMe 
                            ? 'bg-purple-900/60 text-purple-100 border border-purple-400/30' 
                            : 'bg-purple-50 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                        }`}>
                          <Tag className="w-3 h-3" />
                          <span>Patient: {msg.patientName}</span>
                        </div>
                      )}
                      
                      <p className="whitespace-pre-wrap">{msg.text}</p>

                      {/* Delivery / Read indicator for current user's messages */}
                      {isMe && (
                        <div className="flex items-center justify-end gap-1 mt-1 text-[9px] text-purple-200/80">
                          <CheckCheck className={`w-3.5 h-3.5 ${isRead ? 'text-emerald-300' : 'text-purple-200/70'}`} />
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
          <div className="p-3 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-800">
            {!currentUser ? (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>Only registered and logged-in staff members can send messages. Please log in to participate.</span>
              </div>
            ) : (
              <form onSubmit={handleSend} className="space-y-2">
                {/* Optional Patient Case Tagging */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold flex items-center gap-1">
                    <Tag className="w-3 h-3 text-purple-600 dark:text-purple-400" /> Link Patient Case (Optional):
                  </span>
                  <select
                    value={linkedPatientId}
                    onChange={(e) => setLinkedPatientId(e.target.value)}
                    className="text-[11px] bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-purple-500"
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
                    className="flex-1 px-3.5 py-2 text-xs bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 dark:text-slate-100 placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={!inputText.trim()}
                    className="px-4 py-2 bg-[#8D4BD5] hover:bg-purple-700 text-white font-bold text-xs rounded-lg shadow-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer shrink-0"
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
