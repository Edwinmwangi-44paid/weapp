import { useEffect, useState } from 'react';
import { AuthFlow } from './components/AuthFlow';
import { CallOverlay } from './components/CallOverlay';
import { ChatWindow } from './components/ChatWindow';
import { ProfileModal } from './components/ProfileModal';
import { Sidebar } from './components/Sidebar';
import { CreateStatusModal, StatusViewerModal } from './components/StatusModal';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { INITIAL_CONTACTS, INITIAL_STATUSES } from './mockData';
import type {
  CallType,
  Contact,
  FilterTab,
  Message,
  StatusItem,
  UserProfile,
} from './types';

export function App() {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [contacts, setContacts] = useState<Contact[]>(INITIAL_CONTACTS);
  const [statuses, setStatuses] = useState<StatusItem[]>(INITIAL_STATUSES);
  const [activeContactId, setActiveContactId] = useState<string | null>(
    INITIAL_CONTACTS[0]?.id ?? null
  );
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [activeCall, setActiveCall] = useState<CallType | null>(null);
  const [viewingStatus, setViewingStatus] = useState<StatusItem | null>(null);
  const [showCreateStatus, setShowCreateStatus] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user;
      if (sessionUser) {
        setUserProfile({
          name: 'You',
          phone: sessionUser.phone ?? 'Connected',
          bio: 'Available',
          avatarColor: '#3B82F6',
        });
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setUserProfile(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  if (!userProfile) {
    return (
      <AuthFlow
        onAuthenticated={(phone) =>
          setUserProfile({
            name: 'You',
            phone,
            bio: 'Available',
            avatarColor: '#3B82F6',
          })
        }
      />
    );
  }

  const activeContact =
    contacts.find((c) => c.id === activeContactId) ?? null;

  const handleSelectContact = (id: string) => {
    setActiveContactId(id);
    setMobileShowChat(true);
    setContacts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
    );
  };

  const getCurrentTime = () =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const handleSendMessage = (text: string) => {
    if (!activeContactId) return;
    const now = getCurrentTime();
    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      sender: 'me',
      text,
      timestamp: now,
      read: true,
    };

    setContacts((prev) =>
      prev.map((c) =>
        c.id === activeContactId
          ? {
            ...c,
            lastMessage: text,
            lastMessageTime: now,
            messages: [...c.messages, newMsg],
          }
          : c
      )
    );
  };

  const handleEndCall = (durationSeconds: number) => {
    if (!activeContactId || !activeCall) {
      setActiveCall(null);
      return;
    }

    const mins = Math.floor(durationSeconds / 60)
      .toString()
      .padStart(2, '0');
    const secs = (durationSeconds % 60).toString().padStart(2, '0');
    const label = activeCall === 'video' ? 'Video call' : 'Voice call';
    const summary =
      durationSeconds > 0 ? `${label} · ${mins}:${secs}` : `${label} · Cancelled`;
    const now = getCurrentTime();

    const sysMsg: Message = {
      id: `call-${Date.now()}`,
      sender: 'system',
      text: summary,
      timestamp: now,
      callType: activeCall,
    };

    setContacts((prev) =>
      prev.map((c) =>
        c.id === activeContactId
          ? {
            ...c,
            hasCallHistory: true,
            lastMessage: summary,
            lastMessageTime: now,
            messages: [...c.messages, sysMsg],
          }
          : c
      )
    );
    setActiveCall(null);
  };

  const handleViewStatus = (status: StatusItem) => {
    setViewingStatus(status);
    setStatuses((prev) =>
      prev.map((s) => (s.id === status.id ? { ...s, viewed: true } : s))
    );
  };

  const handlePostStatus = (text: string, bgColor: string) => {
    const initials =
      userProfile.name
        .trim()
        .split(/\s+/)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .slice(0, 2)
        .join('') || 'ME';

    const newStatus: StatusItem = {
      id: `st-${Date.now()}`,
      contactId: 'me',
      contactName: userProfile.name,
      initials,
      avatarColor: userProfile.avatarColor,
      text,
      bgColor,
      timestamp: 'Just now',
      viewed: false,
    };

    setStatuses((prev) => [newStatus, ...prev]);
    setShowCreateStatus(false);
  };

  return (
    <div className="h-screen w-screen bg-[#050505] text-white flex overflow-hidden">
      {/* Sidebar */}
      <div
        className={`${mobileShowChat ? 'hidden md:flex' : 'flex'
          } w-full md:w-auto h-full`}
      >
        <Sidebar
          contacts={contacts}
          statuses={statuses}
          userProfile={userProfile}
          activeContactId={activeContactId}
          searchQuery={searchQuery}
          activeTab={activeTab}
          onSelectContact={handleSelectContact}
          onSearchChange={setSearchQuery}
          onTabChange={setActiveTab}
          onOpenProfile={() => setShowProfileModal(true)}
          onViewStatus={handleViewStatus}
          onCreateStatus={() => setShowCreateStatus(true)}
        />
      </div>

      {/* Chat Window */}
      <div
        className={`${mobileShowChat ? 'flex' : 'hidden md:flex'
          } flex-1 h-full min-w-0`}
      >
        <ChatWindow
          contact={activeContact}
          onBack={() => setMobileShowChat(false)}
          onSendMessage={handleSendMessage}
          onStartCall={(type) => setActiveCall(type)}
        />
      </div>

      {/* Voice / Video Call Overlay */}
      {activeCall && activeContact && (
        <CallOverlay
          contact={activeContact}
          callType={activeCall}
          onEndCall={handleEndCall}
        />
      )}

      {/* Status Viewer */}
      {viewingStatus && (
        <StatusViewerModal
          status={viewingStatus}
          onClose={() => setViewingStatus(null)}
        />
      )}

      {/* Create Status */}
      {showCreateStatus && (
        <CreateStatusModal
          onClose={() => setShowCreateStatus(false)}
          onPost={handlePostStatus}
        />
      )}

      {/* Profile Editor */}
      {showProfileModal && (
        <ProfileModal
          profile={userProfile}
          onClose={() => setShowProfileModal(false)}
          onSave={async (updated) => {
            setUserProfile(updated);
            setShowProfileModal(false);
            if (isSupabaseConfigured && supabase) {
              const { data } = await supabase.auth.getUser();
              if (data.user) {
                await supabase.from('profiles').upsert({
                  id: data.user.id,
                  phone: updated.phone,
                  display_name: updated.name,
                  bio: updated.bio,
                  avatar_color: updated.avatarColor,
                });
              }
            }
          }}
        />
      )}
    </div>
  );
}

export default App;
