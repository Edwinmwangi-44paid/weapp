import { useEffect, useState } from 'react';
import { AuthFlow } from './components/AuthFlow';
import { CallOverlay } from './components/CallOverlay';
import { ChatWindow, type MediaPayload } from './components/ChatWindow';
import { ProfileModal } from './components/ProfileModal';
import { Sidebar } from './components/Sidebar';
import { CreateStatusModal, StatusViewerModal } from './components/StatusModal';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import type {
  CallType,
  Contact,
  FilterTab,
  Message,
  StatusItem,
  UserProfile,
} from './types';

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .slice(0, 2)
      .join('') || 'U'
  );
}

function formatTime(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('pulse_user_profile');
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;
    }
  });
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [statuses, setStatuses] = useState<StatusItem[]>([]);
  const [activeContactId, setActiveContactId] = useState<string | null>(null);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [activeCall, setActiveCall] = useState<CallType | null>(null);
  const [viewingStatus, setViewingStatus] = useState<StatusItem | null>(null);
  const [showCreateStatus, setShowCreateStatus] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Restore Supabase session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data.session?.user;
      if (sessionUser) {
        setUserId(sessionUser.id);
        setUserProfile((prev) => {
          const next = prev ?? {
            name: 'You',
            phone: sessionUser.phone ?? 'Connected',
            bio: 'Available',
            avatarColor: '#3B82F6',
          };
          localStorage.setItem('pulse_user_profile', JSON.stringify(next));
          return next;
        });
      }
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUserId(session.user.id);
      } else if (event === 'SIGNED_OUT') {
        setUserId(null);
        setUserProfile(null);
        localStorage.removeItem('pulse_user_profile');
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // Load live profiles, messages, and statuses + subscribe to Realtime
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !userId) return;

    const loadLiveData = async () => {
      const [profilesRes, messagesRes, statusesRes] = await Promise.all([
        supabase!.from('profiles').select('*').neq('id', userId),
        supabase!
          .from('messages')
          .select('*')
          .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
          .order('created_at', { ascending: true }),
        supabase!
          .from('statuses')
          .select('*, profiles(display_name, avatar_color)')
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false }),
      ]);

      const rawMessages = messagesRes.data ?? [];

      if (profilesRes.data) {
        const mappedContacts: Contact[] = profilesRes.data.map((p) => {
          const thread = rawMessages
            .filter(
              (m) =>
                (m.sender_id === userId && m.recipient_id === p.id) ||
                (m.sender_id === p.id && m.recipient_id === userId)
            )
            .map((m) => ({
              id: m.id,
              sender: m.is_system
                ? ('system' as const)
                : m.sender_id === userId
                  ? ('me' as const)
                  : ('them' as const),
              text: m.body,
              timestamp: formatTime(m.created_at),
              read: m.read,
              callType: m.call_type ?? undefined,
              mediaUrl: m.media_url ?? undefined,
              mediaType: m.media_type ?? undefined,
              fileName: m.file_name ?? undefined,
            }));

          const last = thread[thread.length - 1];
          return {
            id: p.id,
            name: p.display_name || p.phone,
            initials: getInitials(p.display_name || p.phone),
            avatarColor: p.avatar_color || '#3B82F6',
            online: Boolean(p.online),
            statusText: p.online ? 'online' : 'last seen recently',
            lastMessage: last ? last.text : 'No messages yet',
            lastMessageTime: last ? last.timestamp : '',
            unreadCount: 0,
            hasCallHistory: thread.some((m) => m.sender === 'system'),
            messages: thread,
          };
        });

        setContacts(mappedContacts);
        setActiveContactId((prev) => prev ?? mappedContacts[0]?.id ?? null);
      }

      if (statusesRes.data) {
        const nowMs = Date.now();
        const mappedStatuses: StatusItem[] = statusesRes.data
          .map((s) => {
            const prof = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
            const name = prof?.display_name || 'User';
            const createdAt = new Date(s.created_at).getTime();
            return {
              id: s.id,
              contactId: s.user_id,
              contactName: name,
              initials: getInitials(name),
              avatarColor: prof?.avatar_color || '#3B82F6',
              text: s.text,
              bgColor: s.bg_color || '#1E3A8A',
              createdAt,
              timestamp: formatTime(s.created_at),
              viewed: false,
            };
          })
          .filter((s) => nowMs - s.createdAt < 24 * 60 * 60 * 1000);
        setStatuses(mappedStatuses);
      }
    };

    loadLiveData();

    const channel = supabase
      .channel('pulse-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const m = payload.new as {
            id: string;
            sender_id: string;
            recipient_id: string;
            body: string;
            is_system: boolean;
            call_type?: CallType;
            read: boolean;
            created_at: string;
          };
          if (m.sender_id !== userId && m.recipient_id !== userId) return;

          const peerId = m.sender_id === userId ? m.recipient_id : m.sender_id;
          const newMsg: Message = {
            id: m.id,
            sender: m.is_system ? 'system' : m.sender_id === userId ? 'me' : 'them',
            text: m.body,
            timestamp: formatTime(m.created_at),
            read: m.read,
            callType: m.call_type,
          };

          setContacts((prev) =>
            prev.map((c) => {
              if (c.id !== peerId) return c;
              if (c.messages.some((existing) => existing.id === newMsg.id)) return c;
              return {
                ...c,
                lastMessage: newMsg.text,
                lastMessageTime: newMsg.timestamp,
                messages: [...c.messages, newMsg],
              };
            })
          );
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [userId]);

  // Prune statuses older than 24 hours every minute
  useEffect(() => {
    const timer = setInterval(() => {
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      setStatuses((prev) => prev.filter((s) => s.createdAt > cutoff));
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  if (authLoading) {
    return (
      <div className="h-screen w-screen bg-[#050505] text-white flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#222225] border-t-[#3B82F6] animate-spin" />
      </div>
    );
  }

  if (!userProfile) {
    return (
      <AuthFlow
        onAuthenticated={(phone) => {
          const profile: UserProfile = {
            name: 'You',
            phone,
            bio: 'Available',
            avatarColor: '#3B82F6',
          };
          localStorage.setItem('pulse_user_profile', JSON.stringify(profile));
          setUserProfile(profile);
        }}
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

  const handleSendMessage = async (text: string, media?: MediaPayload) => {
    if (!activeContactId) return;
    const now = formatTime();
    const tempId = `msg-${Date.now()}`;
    const previewText =
      text ||
      (media?.mediaType === 'image'
        ? '📷 Photo'
        : media?.mediaType === 'video'
          ? '🎥 Video'
          : `📎 ${media?.fileName || 'Attachment'}`);

    const newMsg: Message = {
      id: tempId,
      sender: 'me',
      text,
      timestamp: now,
      read: true,
      mediaUrl: media?.mediaUrl,
      mediaType: media?.mediaType,
      fileName: media?.fileName,
    };

    setContacts((prev) =>
      prev.map((c) =>
        c.id === activeContactId
          ? {
              ...c,
              lastMessage: previewText,
              lastMessageTime: now,
              messages: [...c.messages, newMsg],
            }
          : c
      )
    );

    if (isSupabaseConfigured && supabase && userId) {
      await supabase.from('messages').insert({
        sender_id: userId,
        recipient_id: activeContactId,
        body: previewText,
        is_system: false,
        media_url: media?.mediaUrl ?? null,
        media_type: media?.mediaType ?? null,
        file_name: media?.fileName ?? null,
      });
    }
  };

  const handleEndCall = async (durationSeconds: number) => {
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
    const now = formatTime();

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

    if (isSupabaseConfigured && supabase && userId) {
      await supabase.from('messages').insert({
        sender_id: userId,
        recipient_id: activeContactId,
        body: summary,
        is_system: true,
        call_type: activeCall,
      });
    }

    setActiveCall(null);
  };

  const handleViewStatus = (status: StatusItem) => {
    setViewingStatus(status);
    setStatuses((prev) =>
      prev.map((s) => (s.id === status.id ? { ...s, viewed: true } : s))
    );
  };

  const handlePostStatus = async (
    text: string,
    bgColor: string,
    media?: { mediaUrl: string; mediaType: 'image' | 'video' }
  ) => {
    const initials = getInitials(userProfile.name);
    const createdAt = Date.now();
    const newStatus: StatusItem = {
      id: `st-${createdAt}`,
      contactId: userId ?? 'me',
      contactName: userProfile.name,
      initials,
      avatarColor: userProfile.avatarColor,
      text,
      bgColor,
      mediaUrl: media?.mediaUrl,
      mediaType: media?.mediaType,
      createdAt,
      timestamp: 'Just now',
      viewed: false,
    };

    setStatuses((prev) => [newStatus, ...prev]);
    setShowCreateStatus(false);

    if (isSupabaseConfigured && supabase && userId) {
      await supabase.from('statuses').insert({
        user_id: userId,
        text: text || (media?.mediaType === 'video' ? '🎥 Video' : '📷 Photo'),
        bg_color: bgColor,
        media_url: media?.mediaUrl ?? null,
        media_type: media?.mediaType ?? null,
      });
    }
  };

  return (
    <div className="h-screen w-screen bg-[#050505] text-white flex overflow-hidden">
      {/* Sidebar */}
      <div
        className={`${
          mobileShowChat ? 'hidden md:flex' : 'flex'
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
        className={`${
          mobileShowChat ? 'flex' : 'hidden md:flex'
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
            localStorage.setItem('pulse_user_profile', JSON.stringify(updated));
            setShowProfileModal(false);
            if (isSupabaseConfigured && supabase && userId) {
              await supabase.from('profiles').upsert({
                id: userId,
                phone: updated.phone,
                display_name: updated.name,
                bio: updated.bio,
                avatar_color: updated.avatarColor,
                avatar_url: updated.avatarUrl ?? null,
              });
            }
          }}
        />
      )}
    </div>
  );
}

export default App;
