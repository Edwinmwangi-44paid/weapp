import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import Peer, { type MediaConnection } from 'peerjs';
import { AuthFlow } from './components/AuthFlow';
import { ChatWindow, type MediaPayload } from './components/ChatWindow';
const CallOverlay = lazy(() =>
  import('./components/CallOverlay').then((m) => ({ default: m.CallOverlay }))
);
import { GroupChannelModal } from './components/GroupChannelModal';
import { ProfileModal } from './components/ProfileModal';
import { Sidebar } from './components/Sidebar';
import { CreateStatusModal, StatusViewerModal } from './components/StatusModal';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import type {//this call type with contact and filter tab
  CallType,
  Contact,
  FilterTab,
  Message,
  StatusItem,
  UserProfile,
} from './types';

function getInitials(name: string): string {//this string intial init
  return (
    name
      .trim()
      .split(/\s+/)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .slice(0, 2)
      .join('') || 'U'
  );
}

function formatTime(iso?: string): string {//function used to format time
  const date = iso ? new Date(iso) : new Date();
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateLabel(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function App() {//this for the maaain app
  const [authLoading, setAuthLoading] = useState(true);//check use and auth function loading for our app
  const [userId, setUserId] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('pulse_user_profile');
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;//this returns try and catch methode
    }
  });
  const [contacts, setContacts] = useState<Contact[]>(() => {//set up for contacts
    try {
      const saved = localStorage.getItem('pulse_contacts');
      return saved ? (JSON.parse(saved) as Contact[]) : [];//we  load contact from local storage
    } catch {
      return [];
    }
  });
  const [statuses, setStatuses] = useState<StatusItem[]>([]);
  const [activeContactId, setActiveContactId] = useState<string | null>(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#chat=')) {
      return hash.slice(6) || null;
    }
    return localStorage.getItem('pulse_active_contact');
  });
  const [mobileShowChat, setMobileShowChat] = useState<boolean>(() => {
    const hash = window.location.hash;
    return hash.startsWith('#chat=') && hash.length > 6;
  });
  const [searchQuery, setSearchQuery] = useState('');// used for usestate to store thingd changes
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [activeCall, setActiveCall] = useState<{
    peerId: string;
    peerName: string;
    peerInitials: string;
    peerColor: string;
    callType: CallType;
    direction: 'outgoing' | 'incoming';
    isConnected: boolean;
  } | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const mediaConnRef = useRef<MediaConnection | null>(null);
  const signalingChannelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const [viewingStatus, setViewingStatus] = useState<StatusItem | null>(null);
  const [showCreateStatus, setShowCreateStatus] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('pulse_theme') as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {//this effects rerenders and updates local storage and themes
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pulse_theme', theme);
  }, [theme]);

  // Persist contacts & active chat locally (WhatsApp Web-style instant cache)
  useEffect(() => {
    if (contacts.length > 0) {
      localStorage.setItem('pulse_contacts', JSON.stringify(contacts));
    }
  }, [contacts]);

  useEffect(() => {
    if (activeContactId) {
      localStorage.setItem('pulse_active_contact', activeContactId);
    }
  }, [activeContactId]);

  useEffect(() => {//use effect for any hashanges
    const onHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#chat=') && hash.length > 6) {
        const id = hash.slice(6);
        setActiveContactId(id);
        setMobileShowChat(true);//this mobilesshow chats
      } else {
        setMobileShowChat(false);
      }
    };
    window.addEventListener('hashchange', onHashChange);//this add event listener checks for hashchange and on hashchnage   elements
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Restore Supabase session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);//this checks authloading and checks if configured or supABASE
      return;
    }

    supabase.auth.getSession().then(({ data }) => {//used to get session for user app
      const sessionUser = data.session?.user;
      if (sessionUser) {
        setUserId(sessionUser.id);//when user logs in it gives user a valid session id for that partwicular time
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
      if (session?.user) {//this is user set user id and sesseion user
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

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => { });
    }

    const loadLiveData = async () => {//loadlive chat data
      const [myProfileRes, profilesRes, messagesRes, statusesRes, roomsRes] = await Promise.all([
        supabase!.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase!.from('profiles').select('*'),
        supabase!
          .from('messages')
          .select('*')
          .order('created_at', { ascending: true }),
        supabase!
          .from('statuses')
          .select('*, profiles(display_name, avatar_color), status_views(viewer_id, profiles(display_name))')
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false }),
        supabase!.from('rooms').select('*').order('created_at', { ascending: false }),
      ]);

      if (myProfileRes.data) {//this is for my profile data
        const mp = myProfileRes.data;//this for profile purposes
        const loadedProfile: UserProfile = {
          name: mp.display_name || mp.username || mp.phone || 'You',
          username: mp.username ?? undefined,
          phone: mp.phone,//this for phone purposes
          bio: mp.bio || 'Available',
          avatarColor: mp.avatar_color || '#3B82F6',
          avatarUrl: mp.avatar_url ?? undefined,
        };
        setUserProfile(loadedProfile);//this sets the user profile 
        localStorage.setItem('pulse_user_profile', JSON.stringify(loadedProfile));//this checks the local storage   and user profile
      }

      if (profilesRes.error) console.error('Profiles load error:', profilesRes.error.message);
      if (messagesRes.error) console.error('Messages load error:', messagesRes.error.message);

      const rawMessages = messagesRes.data ?? [];//this variable containsraw message and messageresult data

      if (profilesRes.data) {//this for profileres data for messages
        const mappedContacts: Contact[] = profilesRes.data.map((p) => {
          const thread = rawMessages
            .filter(
              (m) =>
                (m.sender_id === userId && m.recipient_id === p.id) ||
                (m.sender_id === p.id && m.recipient_id === userId)
            )
            .map((m) => ({//maps the system
              id: m.id,
              sender: m.is_system
                ? ('system' as const)
                : m.sender_id === userId
                  ? ('me' as const)
                  : ('them' as const),
              text: m.body,//this for purpose of body
              timestamp: formatTime(m.created_at),
              dateLabel: formatDateLabel(m.created_at),
              read: m.read,
              callType: m.call_type ?? undefined,
              mediaUrl: m.media_url ?? undefined,
              mediaType: m.media_type ?? undefined,
              fileName: m.file_name ?? undefined,
            }));

          const last = thread[thread.length - 1];
          return {//this brings up the id and name username 
            id: p.id,
            name: p.display_name || p.username || p.phone,
            username: p.username ?? undefined,
            initials: getInitials(p.display_name || p.username || p.phone),
            avatarColor: p.avatar_color || '#3B82F6',
            online: Boolean(p.online),
            statusText: p.online ? 'online' : 'last seen recently',
            lastMessage: last ? last.text : 'No messages yet',
            lastMessageTime: last ? last.timestamp : '',
            unreadCount: 0,
            hasCallHistory: thread.some((m) => m.sender === 'system'),//this ch
            messages: thread,
          };
        });

        const roomContacts: Contact[] = (roomsRes.data ?? []).map((r) => {
          const thread = rawMessages
            .filter((m) => m.recipient_id === r.id)
            .map((m) => {
              const senderProf = profilesRes.data?.find((p) => p.id === m.sender_id);
              return {//this senderprof and profile data  
                id: m.id,
                sender: m.is_system
                  ? ('system' as const)
                  : m.sender_id === userId//this contains the user id and system id 
                    ? ('me' as const)
                    : ('them' as const),
                senderName: senderProf?.display_name || senderProf?.username || 'Member',
                text: m.body,
                timestamp: formatTime(m.created_at),//this  timestamp and text for  call tyoe
                read: m.read,
                callType: m.call_type ?? undefined,
                mediaUrl: m.media_url ?? undefined,
                mediaType: m.media_type ?? undefined,
                fileName: m.file_name ?? undefined,
              };
            });
          const last = thread[thread.length - 1];//this for last thread
          return {//this returns id and name and chattype
            id: r.id,
            name: r.name,
            chatType: r.type,
            isAdmin: r.created_by === userId,//this is admin created
            initials: getInitials(r.name),
            avatarColor: r.avatar_color || '#3B82F6',
            online: true,
            statusText: r.type === 'channel' ? 'Channel' : 'Group',
            lastMessage: last ? last.text : r.description || `${r.type} created`,
            lastMessageTime: last ? last.timestamp : '',
            unreadCount: 0,
            messages: thread,//thiwss checks for the messaged  thread  and  unreadcount
          };
        });

        const allContacts = [...roomContacts, ...mappedContacts];//this contacts and set contacts
        setContacts(allContacts);
        setActiveContactId((prev) => prev ?? allContacts[0]?.id ?? null);//this checks contact id with all the contact
      }

      if (statusesRes.data) {//this checks  if there are any new status  from other users
        const nowMs = Date.now();//this for new status
        const mappedStatuses: StatusItem[] = statusesRes.data
          .map((s) => {
            const prof = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
            const name = prof?.display_name || 'User';
            const createdAt = new Date(s.created_at).getTime();
            const rawViews = Array.isArray(s.status_views) ? s.status_views : [];
            const viewers = rawViews.map((v: { viewer_id: string; profiles?: { display_name?: string } | { display_name?: string }[] }) => {
              const vp = Array.isArray(v.profiles) ? v.profiles[0] : v.profiles;
              return {
                id: v.viewer_id,
                name: vp?.display_name || 'User',
              };
            });
            return {//this returns the us and contact session id and mdeio type and url
              id: s.id,
              contactId: s.user_id,
              contactName: name,
              initials: getInitials(name),
              avatarColor: prof?.avatar_color || '#3B82F6',
              text: s.text,
              bgColor: s.bg_color || '#1E3A8A',
              mediaUrl: s.media_url ?? undefined,
              mediaType: s.media_type ?? undefined,
              createdAt,
              timestamp: formatTime(s.created_at),
              viewed: viewers.some((v: { id: string }) => v.id === userId),
              viewers,
            };
          })
          .filter((s) => nowMs - s.createdAt < 24 * 60 * 60 * 1000);
        setStatuses(mappedStatuses);
      }
    };

    loadLiveData();//this is loadlivedata purpose

    const channel = supabase
      .channel('pulse-live')//pulse - live
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const m = payload.new as {//this checks  if pyaload is loadedor not
            id: string;
            sender_id: string;
            recipient_id: string;
            body: string;//they body and string 
            is_system: boolean;
            call_type?: CallType;//this for call type its is optional
            read: boolean;
            created_at: string;
          };
          if (m.sender_id !== userId && m.recipient_id !== userId) return;//this statement checks the user it with reccipient id
          // Ignore own inserts (already added optimistically)
          if (m.sender_id === userId) return;

          const peerId = m.sender_id === userId ? m.recipient_id : m.sender_id;
          const newMsg: Message = {
            id: m.id,
            sender: m.is_system ? 'system' : m.sender_id === userId ? 'me' : 'them',
            text: m.body,
            timestamp: formatTime(m.created_at),//this is timestamp format time   
            read: m.read,
            callType: m.call_type,
          };

          setContacts((prev) =>//here we make sure  the messages are  updated
            prev.map((c) => {
              if (c.id !== peerId) return c;
              if (c.messages.some((existing) => existing.id === newMsg.id)) return c;
              return {
                ...c,
                lastMessage: newMsg.text,
                lastMessageTime: newMsg.timestamp,
                unreadCount: c.id === activeContactId ? 0 : c.unreadCount + 1,
                messages: [...c.messages, newMsg],
              };
            })
          );

          // Play subtle notification chime & show browser notification
          try {
            const AudioCtx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext })
                .webkitAudioContext;
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 660;
            gain.gain.setValueAtTime(0.04, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.18);
          } catch {
            // Ignore audio autoplay restrictions
          }
          if (
            document.hidden &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification('New Message', {
              body: newMsg.text,
              icon: '/favicon.svg',
            });
          }
        }
      )
      .subscribe();//this checks for subscribe

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [userId]);

  // Initialize PeerJS & Supabase Realtime Broadcast signaling
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !userId) return;

    if ('Notification' in window && Notification.permission === 'default') {//this   notifification permisiion with requestpermission
      Notification.requestPermission().catch(() => { });
    }

    const iceServers: RTCIceServer[] = [
      { urls: 'stun:stun.l.google.com:19302' },
    ];
    const turnUrl = import.meta.env.VITE_TURN_URL as string | undefined;
    if (turnUrl) {//this if statement checks and push and urls
      iceServers.push({
        urls: turnUrl,
        username: import.meta.env.VITE_TURN_USERNAME as string | undefined,
        credential: import.meta.env.VITE_TURN_CREDENTIAL as string | undefined,
      });
    }

    const peer = new Peer(userId, { config: { iceServers } });//the peer  id wwhere its set up
    peerRef.current = peer;

    peer.on('call', (call) => {
      mediaConnRef.current = call;
      setLocalStream((currentLocal) => {
        call.answer(currentLocal ?? undefined);
        return currentLocal;//this for the local storage
      });
      call.on('stream', (remote) => {
        setRemoteStream(remote);
        setActiveCall((prev) => (prev ? { ...prev, isConnected: true } : prev));
      });
    });

    const channel = supabase.channel('calls-signaling');//call signalling chat
    signalingChannelRef.current = channel;//this for signaling chanel ref current

    channel
      .on('broadcast', { event: 'incoming-call' }, ({ payload }) => {
        if (payload.toUserId !== userId) return;
        const callerName = payload.fromName || 'Incoming Caller';
        const isVideo = payload.callType === 'video';
        setActiveCall({
          peerId: payload.fromUserId,
          peerName: callerName,
          peerInitials: getInitials(callerName),
          peerColor: '#3B82F6',
          callType: isVideo ? 'video' : 'voice',
          direction: 'incoming',
          isConnected: false,
        });

        // Vibrate & show system notification so call appears on top
        navigator.vibrate?.([300, 150, 300, 150, 300]);
        if ('Notification' in window && Notification.permission === 'granted') {
          const notif = new Notification(`Incoming ${isVideo ? 'Video' : 'Voice'} Call`, {
            body: `${callerName} is calling you...`,
            icon: '/favicon.svg',
            tag: 'incoming-call',
            requireInteraction: true,
          });
          notif.onclick = () => {
            window.focus();
            notif.close();
          };
        }
      })
      .on('broadcast', { event: 'call-accepted' }, async ({ payload }) => {
        if (payload.toUserId !== userId) return;
        try {
          const isVideo = payload.callType === 'video';
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: isVideo,
          });
          setLocalStream(stream);//this is local stream  call accepted incoming calle
          const call = peer.call(payload.fromUserId, stream);
          mediaConnRef.current = call;
          call.on('stream', (remote) => {//this calls with stream and remote 
            setRemoteStream(remote);
            setActiveCall((prev) => (prev ? { ...prev, isConnected: true } : prev));
          });
        } catch {
          alert('Camera or microphone permission was denied.');
        }
      })
      .on('broadcast', { event: 'call-ended' }, ({ payload }) => {
        if (payload.toUserId !== userId) return;
        cleanupCallMedia();//this is for cleanup call media
        setActiveCall(null);
      })
      .subscribe();

    return () => {//return all the  real time channels
      peer.destroy();
      peerRef.current = null;
      supabase?.removeChannel(channel);
      signalingChannelRef.current = null;
    };
  }, [userId]);

  const cleanupCallMedia = () => {//cleans up all media connection from other side
    mediaConnRef.current?.close();
    mediaConnRef.current = null;//this current reffererence and media conner
    setLocalStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return null;
    });
    setRemoteStream(null);
  };

  // Prune statuses older than 24 hours every minute
  useEffect(() => {
    const timer = setInterval(() => {
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      setStatuses((prev) => prev.filter((s) => s.createdAt > cutoff));
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = async () => {//this is handles logou
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem('pulse_user_profile');
    localStorage.removeItem('pulse_contacts');
    localStorage.removeItem('pulse_active_contact');
    setUserId(null);
    setUserProfile(null);//this  meant user profile
    setContacts([]);
    setStatuses([]);//this is set status which saves on the local storage
    setActiveContactId(null);
    setMobileShowChat(false);
    setShowProfileModal(false);
  };

  if (authLoading) {//this auth loading conditions and return html and csss properties
    return (
      <div className="h-screen w-screen bg-[#050505] text-white flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#222225] border-t-[#3B82F6] animate-spin" />
      </div>
    );
  }

  if (!userProfile) {//this  for user profile and returns the auth flow
    return (
      <AuthFlow
        onAuthenticated={(phone, username) => {
          const profile: UserProfile = {
            name: username || phone.split('@')[0] || 'You',
            username,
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

  const handleSelectContact = (id: string) => {//this handles the selecion of contant
    setActiveContactId(id);
    setMobileShowChat(true);
    window.location.hash = `#chat=${id}`;
    setContacts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
    );
    if (isSupabaseConfigured && supabase && userId) {//this is checks if the user supabase configured and user identification
      supabase
        .from('messages')
        .update({ read: true })
        .eq('sender_id', id)
        .eq('recipient_id', userId)//this for recipient id and user id
        .eq('read', false)
        .then(() => { });
    }
  };

  const handleSendMessage = async (
    text: string,
    media?: MediaPayload,
    replyTo?: { text: string; sender: string }
  ) => {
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

    const newMsg: Message = {//this variable store each and every new message that comes in
      id: tempId,//ths tempid contains the variable message
      sender: 'me',
      text,
      timestamp: now,
      read: false,
      mediaUrl: media?.mediaUrl,
      mediaType: media?.mediaType,
      fileName: media?.fileName,
      replyToText: replyTo?.text,
      replyToSender: replyTo?.sender,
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

    if (isSupabaseConfigured && supabase && userId) {//this is for supabse  configure and user id
      const { data: inserted, error } = await supabase
        .from('messages')//this for the messages and inserts and senders id
        .insert({
          sender_id: userId,
          recipient_id: activeContactId,
          body: previewText,
          is_system: false,
          media_url: media?.mediaUrl ?? null,
          media_type: media?.mediaType ?? null,
          file_name: media?.fileName ?? null,
        })
        .select('id')
        .single();
      if (inserted?.id) {//this inserted and id
        setContacts((prev) =>
          prev.map((c) =>
            c.id === activeContactId
              ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === tempId ? { ...m, id: inserted.id } : m
                ),
              }
              : c
          )
        );
      } else if (error) {//this checks if condition error is true or false
        console.error('Failed to save message:', error.message);//if there is an error  basically shows failed to save
      }
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!activeContactId) return;
    setContacts((prev) =>
      prev.map((c) =>
        c.id === activeContactId
          ? { ...c, messages: c.messages.filter((m) => m.id !== messageId) }
          : c
      )
    );
    if (isSupabaseConfigured && supabase && userId && !messageId.startsWith('msg-')) {
      await supabase.from('messages').delete().eq('id', messageId).eq('sender_id', userId);
    }
  };

  const handleEditMessage = async (messageId: string, newText: string) => {
    if (!activeContactId) return;
    setContacts((prev) =>
      prev.map((c) =>
        c.id === activeContactId
          ? {
            ...c,
            messages: c.messages.map((m) =>
              m.id === messageId ? { ...m, text: newText, edited: true } : m
            ),
          }
          : c
      )
    );
    if (isSupabaseConfigured && supabase && userId && !messageId.startsWith('msg-')) {
      await supabase
        .from('messages')
        .update({ body: newText })
        .eq('id', messageId)
        .eq('sender_id', userId);
    }
  };

  const handlePinMessage = (messageId: string, text: string) => {
    if (!activeContactId) return;
    setContacts((prev) =>
      prev.map((c) => {
        if (c.id !== activeContactId) return c;
        const isUnpin = !text || c.pinnedMessage?.id === messageId;
        return {
          ...c,
          pinnedMessage: isUnpin ? undefined : { id: messageId, text },
        };
      })
    );
  };

  const handleReactMessage = (messageId: string, emoji: string) => {
    if (!activeContactId) return;
    setContacts((prev) =>
      prev.map((c) =>
        c.id === activeContactId
          ? {
            ...c,
            messages: c.messages.map((m) => {
              if (m.id !== messageId) return m;
              const current = m.reactions ?? [];
              const next = current.includes(emoji)
                ? current.filter((e) => e !== emoji)
                : [...current, emoji];
              return { ...m, reactions: next };
            }),
          }
          : c
      )
    );
  };

  const handleTyping = (isTyping: boolean) => {
    if (!activeContactId || !userId) return;
    signalingChannelRef.current?.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        fromUserId: userId,
        toUserId: activeContactId,
        isTyping,
      },
    });
  };

  const handleStartCall = (type: CallType) => {
    if (!activeContact) return;
    setActiveCall({
      peerId: activeContact.id,
      peerName: activeContact.name,
      peerInitials: activeContact.initials,
      peerColor: activeContact.avatarColor,
      callType: type,
      direction: 'outgoing',
      isConnected: false,
    });

    signalingChannelRef.current?.send({
      type: 'broadcast',
      event: 'incoming-call',
      payload: {
        fromUserId: userId,
        fromName: userProfile.name,
        toUserId: activeContact.id,
        callType: type === 'video' ? 'video' : 'audio',
      },
    });
  };

  const handleAcceptCall = async () => {//this asynchronous function call
    if (!activeCall) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: activeCall.callType === 'video',
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      setActiveCall((prev) => (prev ? { ...prev, isConnected: true } : prev));
      signalingChannelRef.current?.send({
        type: 'broadcast',
        event: 'call-accepted',
        payload: {
          fromUserId: userId,
          toUserId: activeCall.peerId,
          callType: activeCall.callType,
        },
      });
    } catch {//this  try and catch error and shows the alert
      alert('Camera or microphone permission was denied.');
    }
  };

  const handleEndCall = async (durationSeconds: number) => {//this handlles api calls to the contact
    if (!activeCall) return;
    const targetPeerId = activeCall.peerId;
    const callType = activeCall.callType;

    signalingChannelRef.current?.send({//this for signalingchaannelref
      type: 'broadcast',
      event: 'call-ended',
      payload: { toUserId: targetPeerId },//this for targetid  of the user payload
    });

    cleanupCallMedia();

    const mins = Math.floor(durationSeconds / 60)
      .toString()
      .padStart(2, '0');
    const secs = (durationSeconds % 60).toString().padStart(2, '0');
    const label = callType === 'video' ? 'Video call' : 'Voice call';
    const summary =
      durationSeconds > 0
        ? `${label} · ${mins}:${secs}`
        : activeCall.direction === 'incoming'
          ? `Missed ${label.toLowerCase()}`
          : `${label} · Cancelled`;
    const now = formatTime();

    const sysMsg: Message = {
      id: `call-${Date.now()}`,//thus variable store synchronous message
      sender: 'system',
      text: summary,
      timestamp: now,
      callType,
    };

    setContacts((prev) =>
      prev.map((c) =>
        c.id === targetPeerId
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
        recipient_id: targetPeerId,
        body: summary,
        is_system: true,
        call_type: callType,
      });
    }

    setActiveCall(null);//this sets  active calls
  };

  const handleStartChatByPhone = async (query: string): Promise<string | null> => {
    if (!isSupabaseConfigured || !supabase) {//this check if supabase is configured or not
      return 'Supabase is not configured.';
    }
    const clean = query.trim().replace(/^@/, '').toLowerCase();//queries the trim and replces to lowercase
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        query.trim()
      );
    const { data, error } = await supabase//this data  and error  for profiles 
      .from('profiles')
      .select('*')
      .or(
        isUuid
          ? `id.eq.${query.trim()}`
          : `username.ilike.${clean},display_name.ilike.${clean},phone.ilike.${query.trim()}`
      )
      .maybeSingle();

    if (error || !data) {
      return 'No registered user found with that username or email.';
    }

    const exists = contacts.find((c) => c.id === data.id);
    if (!exists) {
      const newContact: Contact = {
        id: data.id,
        name: data.display_name || data.phone,
        initials: getInitials(data.display_name || data.phone),
        avatarColor: data.avatar_color || '#3B82F6',
        avatarUrl: data.avatar_url ?? undefined,
        online: Boolean(data.online),
        statusText: data.online ? 'online' : 'last seen recently',
        lastMessage: 'No messages yet',
        lastMessageTime: '',
        unreadCount: 0,
        messages: [],
      };
      setContacts((prev) => [newContact, ...prev]);
    }
    setActiveContactId(data.id);//this is for active contact id
    setMobileShowChat(true);
    return null;
  };

  const handleViewStatus = async (status: StatusItem) => {
    setViewingStatus(status);//this handleview status  and asynchronous and set viewing and previuos mapping
    setStatuses((prev) =>
      prev.map((s) => (s.id === status.id ? { ...s, viewed: true } : s))
    );
    if (
      isSupabaseConfigured &&//this is supabaseconfigures with supabse and user id.
      supabase &&
      userId &&
      status.contactId !== userId &&//this is for contact id
      !status.id.startsWith('st-')
    ) {
      await supabase.from('status_views').upsert(
        { status_id: status.id, viewer_id: userId },
        { onConflict: 'status_id,viewer_id' }
      );
    }
  };

  const handlePostStatus = async (//this asynchronous with handlesstatu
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

    setStatuses((prev) => [newStatus, ...prev]);//checks prevoius statuses and then creates a new one
    setShowCreateStatus(false);

    if (isSupabaseConfigured && supabase && userId) {//checks if supabase is configured and supabse and user id
      await supabase.from('statuses').insert({
        user_id: userId,
        text: text || '',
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
        className={`${mobileShowChat ? 'hidden md:flex' : 'flex'
          } w-full md:w-auto h-full`}
      >
        <Sidebar
          contacts={contacts}
          statuses={statuses}
          userProfile={userProfile}
          currentUserId={userId}
          activeContactId={activeContactId}
          searchQuery={searchQuery}
          activeTab={activeTab}
          onSelectContact={handleSelectContact}
          onSearchChange={setSearchQuery}
          onTabChange={setActiveTab}
          onOpenProfile={() => setShowProfileModal(true)}
          onViewStatus={handleViewStatus}
          onCreateStatus={() => setShowCreateStatus(true)}
          onStartChatByPhone={handleStartChatByPhone}
          onOpenCreateRoom={() => setShowCreateRoom(true)}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
      </div>

      {/* Chat Window */}
      <div
        className={`${mobileShowChat ? 'flex' : 'hidden md:flex'//this shows the mobilechat and chat window
          } flex-1 h-full min-w-0`}
      >
        <ChatWindow
          contact={activeContact}
          currentUserId={userId}
          statuses={statuses}
          onViewStatus={handleViewStatus}
          onBack={() => {
            setMobileShowChat(false);
            window.location.hash = '';
          }}
          onSendMessage={handleSendMessage}
          onDeleteMessage={handleDeleteMessage}
          onEditMessage={handleEditMessage}
          onPinMessage={handlePinMessage}
          onReactMessage={handleReactMessage}
          onTyping={handleTyping}
          onStartCall={handleStartCall}
        />
      </div>

      {/* Voice / Video Call Overlay */}
      {activeCall && (
        <Suspense fallback={null}>
          <CallOverlay
            peerName={activeCall.peerName}
            peerInitials={activeCall.peerInitials}
            peerColor={activeCall.peerColor}
            callType={activeCall.callType}
            direction={activeCall.direction}
            isConnected={activeCall.isConnected}
            localStream={localStream}
            remoteStream={remoteStream}
            onAccept={handleAcceptCall}
            onDecline={() => handleEndCall(0)}
            onEndCall={handleEndCall}
          />
        </Suspense>
      )}

      {/* Status Viewer */}
      {viewingStatus && (//this for viewing status purposes
        <StatusViewerModal
          status={viewingStatus}//this for chat  viewing purposes
          currentUserId={userId}
          onReply={async (contactId, text) => {
            setActiveContactId(contactId);
            setMobileShowChat(true);
            const now = formatTime();//this is for chat viewing purposes
            const newMsg: Message = {
              id: `msg-${Date.now()}`,
              sender: 'me',
              text,
              timestamp: now,
              read: false,
            };
            setContacts((prev) =>//this sets cotact from the previuos mapping 
              prev.map((c) =>
                c.id === contactId
                  ? {
                    ...c,
                    lastMessage: text,
                    lastMessageTime: now,
                    messages: [...c.messages, newMsg],
                  }
                  : c
              )
            );
            if (isSupabaseConfigured && supabase && userId) {
              await supabase.from('messages').insert({
                sender_id: userId,
                recipient_id: contactId,
                body: text,
                is_system: false,
              });
            }
          }}
          onClose={() => setViewingStatus(null)}//this is meant for viewing status
        />
      )}

      {/* Create Status */}
      {showCreateStatus && (
        <CreateStatusModal
          onClose={() => setShowCreateStatus(false)}
          onPost={handlePostStatus}
        />
      )}

      {/* Create Group / Channel */}
      {showCreateRoom && (
        <GroupChannelModal
          contacts={contacts}//all the contacts in the group
          onClose={() => setShowCreateRoom(false)}
          onCreate={async ({ name, type, description, avatarColor, memberIds }) => {
            const tempId = `room-${Date.now()}`;
            let roomId = tempId;
            if (isSupabaseConfigured && supabase && userId) {
              const { data: created } = await supabase
                .from('rooms')
                .insert({
                  name,
                  type,
                  description,
                  avatar_color: avatarColor,
                  created_by: userId,
                })
                .select('id')
                .single();
              if (created?.id) {//
                roomId = created.id;//admin users
                const members = [
                  { room_id: roomId, user_id: userId, role: 'admin' },
                  ...memberIds.map((uid) => ({
                    room_id: roomId,
                    user_id: uid,
                    role: 'member',//this shows all the room members
                  })),
                ];
                await supabase.from('room_members').insert(members);
              }
            }
            const newRoom: Contact = {// creates room chat
              id: roomId,
              name,
              chatType: type,
              isAdmin: true,
              memberCount: memberIds.length + 1,//this membercount   for  variable neww room
              initials: getInitials(name),
              avatarColor,
              online: true,
              statusText: type === 'channel' ? 'Channel' : 'Group',
              lastMessage: description || `${type} created`,
              lastMessageTime: formatTime(),
              unreadCount: 0,
              messages: [],
            };
            setContacts((prev) => [newRoom, ...prev]);
            setActiveContactId(roomId);
            setMobileShowChat(true);
            setShowCreateRoom(false);
          }}
        />
      )}

      {/* Profile Editor */}
      {showProfileModal && (
        <ProfileModal
          profile={userProfile}
          onClose={() => setShowProfileModal(false)}
          onLogout={handleLogout}
          onSave={async (updated) => {
            setUserProfile(updated);
            localStorage.setItem('pulse_user_profile', JSON.stringify(updated));
            setShowProfileModal(false);//shows the profile modal
            if (isSupabaseConfigured && supabase && userId) {
              const { error } = await supabase.from('profiles').upsert({
                id: userId,
                phone: updated.phone,
                username: updated.username ?? null,
                display_name: updated.name,
                bio: updated.bio,
                avatar_color: updated.avatarColor,
                avatar_url: updated.avatarUrl ?? null,
              });
              if (error) {
                alert(`Failed to save profile to Supabase: ${error.message}`);
              }
            }
          }}
        />
      )}
    </div>
  );
}

export default App;
