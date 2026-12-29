import React, { useEffect, useState } from 'react';
import { Moon, Phone, Plus, Search, SquarePen, Sun, Users, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Contact, FilterTab, StatusItem, UserProfile } from '../types';

interface SidebarProps {
  contacts: Contact[];
  statuses: StatusItem[];
  userProfile: UserProfile;
  currentUserId: string | null;
  activeContactId: string | null;
  searchQuery: string;
  activeTab: FilterTab;
  onSelectContact: (id: string) => void;
  onSearchChange: (q: string) => void;
  onTabChange: (tab: FilterTab) => void;
  onOpenProfile: () => void;
  onViewStatus: (status: StatusItem) => void;
  onCreateStatus: () => void;
  onStartChatByPhone: (phone: string) => Promise<string | null>;
  onOpenCreateRoom: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  contacts,
  statuses,
  userProfile,
  currentUserId,
  activeContactId,
  searchQuery,
  activeTab,
  onSelectContact,
  onSearchChange,
  onTabChange,
  onOpenProfile,
  onViewStatus,
  onCreateStatus,
  onStartChatByPhone,
  onOpenCreateRoom,
  theme,
  onToggleTheme,
}) => {
  const [showNewChat, setShowNewChat] = useState(false);
  const [phoneSearch, setPhoneSearch] = useState('');
  const [phoneSearchError, setPhoneSearchError] = useState('');
  const [searchingPhone, setSearchingPhone] = useState(false);
  const [remoteMatches, setRemoteMatches] = useState<Contact[]>([]);//mostly meant for the contact purpose

  useEffect(() => {
    if (!showNewChat || !isSupabaseConfigured || !supabase) {
      setRemoteMatches([]);
      return;
    }
    const q = phoneSearch.trim().replace(/^@/, '');//phone search for users
    const timer = setTimeout(async () => {
      setSearchingPhone(true);
      let query = supabase!.from('profiles').select('*').limit(15);
      if (q) {
        query = query.or(
          `username.ilike.%${q}%,display_name.ilike.%${q}%,phone.ilike.%${q}%`
        );
      }
      let { data, error } = await query;

      if (error && q) {
        const fallback = await supabase!
          .from('profiles')
          .select('*')
          .or(`display_name.ilike.%${q}%,phone.ilike.%${q}%`)
          .limit(15);
        data = fallback.data;
        error = fallback.error;
      }
      if (error) {//for phone search  errors
        setPhoneSearchError(error.message);
      } else {
        setPhoneSearchError('');
      }
      setSearchingPhone(false);
      if (data) {
        setRemoteMatches(//for matches
          data.map((p) => ({
            id: p.id,
            name: p.display_name || p.username || p.phone,
            username: p.username ?? undefined,
            initials: (p.display_name || p.username || p.phone || 'U')
              .slice(0, 2)
              .toUpperCase(),
            avatarColor: p.avatar_color || '#3B82F6',//constains avatar
            avatarUrl: p.avatar_url ?? undefined,
            online: Boolean(p.online),
            statusText: p.online ? 'online' : 'last seen recently',
            lastMessage: p.username ? `@${p.username}` : p.phone,
            lastMessageTime: '',
            unreadCount: 0,
            messages: [],
          }))
        );
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [phoneSearch, showNewChat]);

  const handleNewChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = phoneSearch.trim();
    if (!trimmed) return;
    setSearchingPhone(true);//sesrch for phone
    setPhoneSearchError('');
    const err = await onStartChatByPhone(trimmed);
    setSearchingPhone(false);//for searching phone errors
    if (err) {
      setPhoneSearchError(err);
    } else {
      setPhoneSearch('');
      setShowNewChat(false);
    }
  };
  const userInitials =
    userProfile.name//takes the profile setting
      .trim()
      .split(/\s+/)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .slice(0, 2)
      .join('') || 'ME';
  const filteredContacts = contacts.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.lastMessage.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (activeTab === 'unread') return c.unreadCount > 0;
    if (activeTab === 'calls') return Boolean(c.hasCallHistory);
    return true;
  });

  const tabs: { id: FilterTab; label: string }[] = [//forr tabs on the left side
    { id: 'all', label: 'All' },
    { id: 'unread', label: 'Unread' },
    { id: 'calls', label: 'Calls' },
  ];

  return (
    <aside className="w-full md:w-[340px] shrink-0 h-full bg-[#0F0F10] border-r border-[#222225] flex flex-col">
      {/* Top Bar - this the top bar of the nav bar */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#222225]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenProfile}
            title="Edit Profile"
            className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold text-white border border-[#222225] hover:opacity-90 transition-opacity cursor-pointer overflow-hidden shrink-0"
            style={{
              backgroundColor: userProfile.avatarUrl
                ? 'transparent'
                : userProfile.avatarColor,
            }}
          >
            {userProfile.avatarUrl ? (
              <img
                src={userProfile.avatarUrl}//for profile avatar 
                alt={userProfile.name}
                className="w-full h-full object-cover"
              />
            ) : (
              userInitials
            )}
          </button>
          <div className="min-w-0">
            <span className="text-base font-semibold tracking-tight text-white block leading-tight">
              {userProfile.name}
            </span>
            <span className="text-[11px] text-[#8E8E93] block truncate max-w-[160px]">
              {userProfile.bio || 'Pulse'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="w-9 h-9 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />// this for the classsname purposes
            )}
          </button>
          <button
            type="button"
            onClick={onOpenCreateRoom}
            title="New Group or Channel"
            className="w-9 h-9 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowNewChat(true)}
            title="Start Chat"
            className="w-9 h-9 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white transition-colors cursor-pointer"
          >
            <SquarePen className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search - this component where the converstion happens */}
      <div className="px-3.5 pt-3 pb-2">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search chats or contacts..."
            className="w-full h-10 pl-10 pr-4 rounded-full bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#3B82F6] transition-colors"
          />
        </div>
      </div>

      {/* Statuses Strip   - this feature is for status purpose to view */}
      <div className="px-3.5 py-2 flex items-center gap-3 overflow-x-auto border-b border-[#222225]">
        <button
          type="button"
          onClick={onCreateStatus}
          className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
        >
          <div className="relative w-11 h-11 rounded-full bg-[#18181B] border border-dashed border-[#3B82F6]/60 flex items-center justify-center text-[#3B82F6] group-hover:bg-[#3B82F6]/10 transition-colors">
            <Plus className="w-4 h-4" />
          </div>
          <span className="text-[11px] text-[#8E8E93] group-hover:text-white">
            My Status
          </span>
        </button>

        {statuses.map((st) => (//map used for statuses
          <button
            key={st.id}
            type="button"
            onClick={() => onViewStatus(st)}
            className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
          >
            <div
              className={`p-[2px] rounded-full ${st.viewed ? 'bg-[#222225]' : 'bg-[#3B82F6]'
                }`}//this makes sure the the status changes clours depending on whether viewed or not
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-semibold text-white border-2 border-[#0F0F10]"
                style={{ backgroundColor: st.avatarColor }}
              >
                {st.initials}
              </div>
            </div>
            <span className="text-[11px] text-[#8E8E93] group-hover:text-white max-w-[52px] truncate">
              {st.contactName}
            </span>
          </button>
        ))}
      </div>

      {/* Filter Tabs - this tab  for contant list   */}
      <div className="px-3.5 pb-2 flex items-center gap-1.5 border-b border-[#222225]">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}//this  makes the active tab to hightlightes
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${isActive
                ? 'bg-[#3B82F6] text-white'
                : 'text-[#8E8E93] hover:text-white hover:bg-[#18181B]'
                }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Conversation List - where  most of the conversations take place */}
      <div className="flex-1 overflow-y-auto py-1.5 px-2 space-y-0.5">
        {filteredContacts.length === 0 ? (
          <div className="text-center py-12 px-4 text-sm text-[#8E8E93]">
            No conversations found.
          </div>
        ) : (
          filteredContacts.map((contact) => {
            const isSelected = contact.id === activeContactId;
            return (
              <button
                key={contact.id}
                type="button"
                onClick={() => onSelectContact(contact.id)}// this enables when users click on new contacts
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-colors cursor-pointer ${isSelected
                  ? 'bg-[#18181B] border border-[#222225]'
                  : 'hover:bg-[#18181B]/60 border border-transparent'
                  }`}
              >
                {/* Avatar - this is for  individual compents */}
                <div className="relative shrink-0">
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-semibold text-white"
                    style={{ backgroundColor: contact.avatarColor }}
                  >
                    {contact.initials}
                  </div>
                  {contact.online && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#0F0F10]" />
                  )}
                </div>

                {/* Details -this detailsare for the message purposes */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white truncate">
                      {contact.name}
                      {currentUserId && contact.id === currentUserId ? ' (You)' : ''}
                    </span>
                    <span className="text-[11px] text-[#8E8E93] shrink-0">
                      {contact.lastMessageTime}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-xs text-[#8E8E93] truncate flex items-center gap-1">
                      {activeTab === 'calls' && (
                        <Phone className="w-3 h-3 text-[#3B82F6] shrink-0" />
                      )}
                      {contact.statusText === 'typing...' ? (
                        <span className="text-[#3B82F6] font-medium">typing...</span>
                      ) : (
                        contact.lastMessage// this for status purposes
                      )}
                    </span>
                    {contact.unreadCount > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#3B82F6] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                        {contact.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>//this shows that status are online and offline
            );
          })
        )}
      </div>

      {/* Start Chat by Phone Number Modal */}
      {showNewChat && (
        <div className="fixed inset-0 z-50 bg-[#050505]/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleNewChatSubmit}
            className="w-full max-w-sm rounded-3xl bg-[#0F0F10] border border-[#222225] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">//
                Find User
              </h3>
              <button
                type="button"
                onClick={() => setShowNewChat(false)}
                className="w-8 h-8 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={phoneSearch}
              onChange={(e) => setPhoneSearch(e.target.value)}
              placeholder="Type name, @username, or email..."
              className="w-full h-11 px-4 rounded-2xl bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#3B82F6]"
            />
            {phoneSearchError && (//used for searcha and chart error searches
              <p className="text-xs text-red-400">{phoneSearchError}</p>
            )}

            {/* Live Suggestions / Frequent Contacts List - this for contact list live chat */}
            <div className="max-h-56 overflow-y-auto space-y-1">
              {(() => {
                const q = phoneSearch.trim().toLowerCase().replace(/^@/, '');
                const localMatches = contacts.filter(
                  (c) =>
                    !q ||
                    c.name.toLowerCase().includes(q) ||
                    (c.username && c.username.toLowerCase().includes(q))
                );
                const merged = [...localMatches];
                remoteMatches.forEach((rm) => {
                  if (!merged.some((m) => m.id === rm.id)) merged.push(rm);
                });

                if (merged.length === 0) {//checked for merged length 
                  return (
                    <p className="text-xs text-[#8E8E93] text-center py-4">
                      {searchingPhone ? 'Searching...' : 'No matching users found.'}
                    </p>
                  );
                }

                return merged.map((user) => (//this is used to returned merged map
                  <button
                    key={user.id}
                    type="button"
                    onClick={async () => {
                      await onStartChatByPhone(user.id);
                      setPhoneSearch('');// this is meant for phone search purpose
                      setShowNewChat(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-2xl hover:bg-[#18181B] text-left transition-colors cursor-pointer"
                  >
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold text-white shrink-0"
                      style={{ backgroundColor: user.avatarColor }}
                    >
                      {user.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">
                        {user.name}
                      </p>
                      {user.username && (//this user get username
                        <p className="text-xs text-[#8E8E93] truncate">
                          @{user.username}
                        </p>
                      )}
                    </div>
                  </button>//this is for the username   purpose
                ));
              })()}
            </div>
          </form>
        </div>
      )}
    </aside>
  );
};
