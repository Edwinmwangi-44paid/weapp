import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  FileText,
  Mic,
  MoreVertical,
  Paperclip,
  Pause,
  Pencil,
  Phone,
  Pin,
  Play,
  Reply,
  Search,
  Send,
  Smile,
  Square,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { getMediaType, uploadMedia } from '../lib/media';
import type { CallType, Contact, StatusItem } from '../types';

export interface MediaPayload {//this type used to upload media upload
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'audio' | 'file';
  fileName: string;
}

const VoiceNotePlayer: React.FC<{ src: string; isMe?: boolean }> = ({//this is used to make voice note plays 
  src,
  isMe,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);//sets duration  
  const [currentTime, setCurrentTime] = useState(0);//for purpose of current time

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play().catch(() => { });
      setPlaying(true);
    }
  };

  const formatSec = (s: number) => {
    if (!Number.isFinite(s) || s < 0) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60)
      .toString()
      .padStart(2, '0');
    return `${m}:${sec}`;
  };

  const bars = [35, 65, 45, 85, 55, 95, 40, 75, 60, 90, 50, 70, 40, 80, 55, 65, 45, 60];

  return (
    <div className="flex items-center gap-2 w-44 sm:w-48 py-0.5">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => {
          const cur = e.currentTarget.currentTime;
          const dur = e.currentTarget.duration || 1;
          setCurrentTime(cur);
          setProgress((cur / dur) * 100);
        }}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
          setCurrentTime(0);
        }}
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}// this purpose is  to pause voice note
        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${isMe
          ? 'bg-white/20 hover:bg-white/30 text-white'
          : 'bg-[#3B82F6] hover:bg-[#2563EB] text-white'
          }`}
      >
        {playing ? (
          <Pause className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
        )}
      </button>
      <div className="flex-1 flex flex-col gap-0.5">
        <div className="flex items-center gap-[2px] h-4">
          {bars.map((h, i) => {
            const filled = (i / bars.length) * 100 <= progress;
            return (
              <span
                key={i}
                className={`flex-1 rounded-full transition-colors ${filled
                  ? 'bg-white'
                  : isMe
                    ? 'bg-white/35'
                    : 'bg-[#8E8E93]/40'
                  }`}
                style={{ height: `${h}%` }}
              />
            );
          })}
        </div>
        <span className="text-[10px] opacity-75 tabular-nums">
          {playing || currentTime > 0
            ? formatSec(currentTime)
            : formatSec(duration)}
        </span>
      </div>
    </div>
  );
};

const EMOJI_CATEGORIES: { label: string; emojis: string[] }[] = [// this keyboard  emojis that are available
  {
    label: 'Smileys',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊',
      '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '🥲', '😋', '😛', '😜',
      '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶',
      '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒',
      '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '🥸',
      '😎', '🤓', '🧐', '😕', '😟', '🙁', '☹️', '😮', '😯', '😲', '😳', '🥺',
      '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓',
    ],
  },
  {
    label: 'Gestures',
    emojis: [
      '👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘',
      '🤙', '👈', '👉', '👆', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜',
      '👏', '🙌', '👐', '🤲', '🤝', '🙏', '💪', '🦾', '🧠', '👀', '👁️', '🫶',
    ],
  },
  {
    label: 'Hearts & Fun',
    emojis: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕',
      '💞', '💓', '💗', '💖', '💘', '💝', '🔥', '✨', '⭐', '🌟', '💫', '💥',
      '💯', '🎉', '🎊', '🎈', '🎁', '🏆', '🥇', '🎯', '🚀', '⚡', '🌈', '☀️',
    ],
  },
  {
    label: 'Objects',
    emojis: [
      '☕', '🍵', '🍕', '🍔', '🍟', '🌮', '🍩', '🍪', '🎂', '🍾', '🥂', '🍻',
      '📱', '💻', '🎧', '🎤', '📷', '🎥', '🎵', '🎶', '📚', '✏️', '📌', '🔒',
      '🇰🇪', '🌍', '✈️', '🚗', '🏠', '💼', '⏰', '💡',
    ],
  },
];

const STICKER_LIST = [
  '🫶', '🔥', '🚀', '🥳', '😎', '🤩', '💯', '👑',
];

interface ChatWindowProps {
  contact: Contact | null;
  currentUserId: string | null;
  statuses?: StatusItem[];
  onViewStatus?: (status: StatusItem) => void;
  onBack: () => void;
  onSendMessage: (
    text: string,
    media?: MediaPayload,
    replyTo?: { text: string; sender: string }
  ) => void;
  onDeleteMessage?: (messageId: string) => void;
  onEditMessage?: (messageId: string, newText: string) => void;
  onPinMessage?: (messageId: string, text: string) => void;
  onReactMessage?: (messageId: string, emoji: string) => void;
  onTyping?: (isTyping: boolean) => void;
  onStartCall: (type: CallType) => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  contact,
  currentUserId,
  statuses = [],
  onViewStatus,
  onBack,
  onSendMessage,
  onDeleteMessage,
  onEditMessage,
  onPinMessage,
  onReactMessage,
  onTyping,
  onStartCall,
}) => {
  const [draft, setDraft] = useState('');
  const [showContactProfile, setShowContactProfile] = useState(false);
  const [showInChatSearch, setShowInChatSearch] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');
  const [replyTo, setReplyTo] = useState<{ text: string; sender: string } | null>(
    null
  );
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(50);

  useEffect(() => {
    setVisibleCount(50);
  }, [contact?.id]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerTab, setPickerTab] = useState<'emojis' | 'stickers'>('emojis');
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [pendingMedia, setPendingMedia] = useState<{
    file: File;
    previewUrl: string;
    mediaType: 'image' | 'video' | 'audio' | 'file';
  } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!recording || paused) return;
    const timer = setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [recording, paused]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (audioChunksRef.current.length === 0) return;
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], `voice-${Date.now()}.webm`, {
          type: 'audio/webm',
        });
        setPendingMedia({
          file,
          previewUrl: URL.createObjectURL(blob),
          mediaType: 'audio',
        });
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordSeconds(0);
      setPaused(false);
      setRecording(true);
    } catch {
      alert('Microphone permission was denied.');
    }
  };

  const togglePauseRecording = () => {//this  button is meant to pause recording for the voice note
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (paused) {
      rec.resume();
      setPaused(false);
    } else {
      rec.pause();
      setPaused(true);
    }
  };

  const stopRecordingToPreview = () => {//used to stop recordingss
    mediaRecorderRef.current?.stop();
    setRecording(false);
    setPaused(false);
  };

  const cancelRecording = () => {
    audioChunksRef.current = [];
    mediaRecorderRef.current?.stop();
    setRecording(false);
    setPaused(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingMedia({//checks for any pending  meddis
      file,
      previewUrl: URL.createObjectURL(file),
      mediaType: getMediaType(file),
    });
    e.target.value = '';
  };

  const handleSendPendingOrText = async () => {//used to handle sending text over  chat windows
    const trimmed = draft.trim();
    if (pendingMedia) {
      setUploadingMedia(true);
      const mediaUrl = await uploadMedia(pendingMedia.file, 'chat');
      onSendMessage(
        trimmed,
        {
          mediaUrl,
          mediaType: pendingMedia.mediaType,
          fileName: pendingMedia.file.name,
        },
        replyTo ?? undefined
      );
      setPendingMedia(null);
      setReplyTo(null);
      setDraft('');
      setUploadingMedia(false);
      return;
    }
    if (!trimmed) return;
    if (editingMsgId && onEditMessage) {
      onEditMessage(editingMsgId, trimmed);
      setEditingMsgId(null);
      setDraft('');
      return;
    }
    onSendMessage(trimmed, undefined, replyTo ?? undefined);
    setReplyTo(null);
    setDraft('');
  };

  useEffect(() => {//for reandering purposes
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [contact?.id, contact?.messages.length]);

  useEffect(() => {
    if (!textareaRef.current) return;//return text area minimun height effect
    textareaRef.current.style.height = 'auto';
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
  }, [draft]);

  if (!contact) {
    return (
      <main className="hidden md:flex flex-1 h-full bg-[#050505] items-center justify-center p-8">
        <div className="text-center max-w-xs">
          <div className="w-14 h-14 rounded-full bg-[#0F0F10] border border-[#222225] flex items-center justify-center mx-auto mb-4 text-[#8E8E93]">
            <Send className="w-6 h-6" />
          </div>
          <p className="text-sm text-[#8E8E93]">
            Select a conversation from the sidebar to start messaging or calling.
          </p>
        </div>
      </main>
    );
  }

  const handleSend = () => {// for handling sending sms and they should be trimmed
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraft('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {//this handles  key down layovers
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();//this handles send
    }
  };

  return (
    <main className="flex-1 h-full bg-[#050505] flex flex-col min-w-0">
      {/* Top Header */}
      <header className="h-16 px-4 bg-[#0F0F10]/85 backdrop-blur-md border-b border-[#222225] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to chats"
            className="md:hidden w-9 h-9 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-white hover:bg-[#222225] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowContactProfile(true)}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer hover:opacity-90 transition-opacity"
          >
            <div className="relative shrink-0">
              {contact.avatarUrl ? (
                <img
                  src={contact.avatarUrl}
                  alt={contact.name}
                  className="w-10 h-10 rounded-full object-cover border border-[#222225]"
                />
              ) : (
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold text-white"
                  style={{ backgroundColor: contact.avatarColor }}
                >
                  {contact.initials}
                </div>
              )}
              {contact.online && (
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#0F0F10]" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white truncate">
                {contact.name}
                {currentUserId && contact.id === currentUserId ? ' (You)' : ''}
              </h2>
              <p
                className={`text-xs truncate ${contact.statusText === 'online' || contact.statusText === 'typing...'
                  ? 'text-[#3B82F6]'
                  : 'text-[#8E8E93]'
                  }`}
              >
                {contact.statusText}
              </p>
            </div>
          </button>
        </div>

        {/* Action Buttons - actiona calls for all   the calls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onStartCall('voice')}
            aria-label="Voice Call"
            className="w-9 h-9 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-white hover:bg-[#3B82F6] hover:border-[#3B82F6] transition-colors cursor-pointer"
          >
            <Phone className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onStartCall('video')}// this meant to start video call purposes
            aria-label="Video Call"
            className="w-9 h-9 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-white hover:bg-[#3B82F6] hover:border-[#3B82F6] transition-colors cursor-pointer"
          >
            <Video className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setShowInChatSearch((s) => !s);
              setInChatQuery('');
            }}
            aria-label="Search in chat"
            className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${showInChatSearch
                ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                : 'bg-[#18181B] border-[#222225] text-[#8E8E93] hover:text-white'
              }`}
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="More options"
            className="w-9 h-9 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white transition-colors cursor-pointer"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </header>

      {showInChatSearch && (
        <div className="px-4 py-2 bg-[#0F0F10] border-b border-[#222225] flex items-center gap-2">
          <Search className="w-4 h-4 text-[#8E8E93] shrink-0" />
          <input
            type="text"
            value={inChatQuery}
            onChange={(e) => setInChatQuery(e.target.value)}
            placeholder="Search messages in this chat..."
            autoFocus
            className="flex-1 bg-transparent text-sm text-white placeholder-[#8E8E93] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              setShowInChatSearch(false);
              setInChatQuery('');
            }}
            className="text-xs text-[#8E8E93] hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      )}

      {contact.pinnedMessage && (
        <div className="px-4 py-2 bg-[#0F0F10] border-b border-[#222225] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Pin className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
            <span className="text-xs text-white truncate">
              {contact.pinnedMessage.text}
            </span>
          </div>
          {onPinMessage && (
            <button
              type="button"
              onClick={() => onPinMessage(contact.pinnedMessage!.id, '')}
              aria-label="Unpin message"
              className="text-[11px] text-[#8E8E93] hover:text-white cursor-pointer shrink-0"
            >
              Unpin
            </button>
          )}
        </div>
      )}

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-3 chat-wallpaper">
        {(() => {
          const filtered = contact.messages.filter(
            (msg) =>
              !inChatQuery.trim() ||
              msg.text.toLowerCase().includes(inChatQuery.trim().toLowerCase())
          );
          const hasMore = filtered.length > visibleCount;
          const visibleMessages = hasMore
            ? filtered.slice(filtered.length - visibleCount)
            : filtered;

          return (
            <>
              {hasMore && (
                <div className="flex justify-center my-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 50)}
                    className="px-3.5 py-1 rounded-full bg-[#0F0F10] border border-[#222225] text-[11px] font-medium text-[#3B82F6] hover:text-white transition-colors cursor-pointer"
                  >
                    Load older messages
                  </button>
                </div>
              )}
              {visibleMessages.map((msg, idx) => {
                const prevDate = idx > 0 ? visibleMessages[idx - 1].dateLabel || 'Today' : null;
                const currentDate = msg.dateLabel || 'Today';
                const showDatePill = idx === 0 || currentDate !== prevDate;

                if (msg.sender === 'system') {
                  return (
                    <React.Fragment key={msg.id}>
                      {showDatePill && (
                        <div className="flex justify-center my-2">
                          <span className="px-3 py-1 rounded-full bg-[#0F0F10] border border-[#222225] text-[11px] font-medium text-[#8E8E93]">
                            {currentDate}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-center my-2">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0F0F10] border border-[#222225] text-xs text-[#8E8E93]">
                          {msg.callType === 'video' ? (
                            <Video className="w-3.5 h-3.5 text-[#3B82F6]" />
                          ) : (
                            <Phone className="w-3.5 h-3.5 text-[#3B82F6]" />
                          )}
                          <span>{msg.text}</span>
                          <span className="text-[10px] opacity-70">{msg.timestamp}</span>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                }

                const isMe = msg.sender === 'me';
                return (
                  <React.Fragment key={msg.id}>
                    {showDatePill && (
                      <div className="flex justify-center my-2">
                        <span className="px-3 py-1 rounded-full bg-[#0F0F10] border border-[#222225] text-[11px] font-medium text-[#8E8E93]">
                          {currentDate}
                        </span>
                      </div>
                    )}
                    <div
                      className={`group flex items-center gap-1.5 ${isMe ? 'justify-end' : 'justify-start'}`}
                    >
                      {isMe && onEditMessage && msg.text && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMsgId(msg.id);
                            setDraft(msg.text);
                          }}
                          aria-label="Edit message"
                          className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white transition-opacity cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isMe && onDeleteMessage && (
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(msg.id)}
                          aria-label="Delete message"
                          className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-red-400 transition-opacity cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <div
                        className={`max-w-[78%] sm:max-w-[65%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${isMe
                          ? 'bg-emerald-600 text-white rounded-br-md'
                          : 'bg-[#18181B] text-white border border-[#222225] rounded-bl-md'
                          }`}
                      >
                        {msg.replyToText && (
                          <div className="mb-1.5 pl-2.5 border-l-2 border-white/60 text-xs opacity-80 truncate">
                            <span className="font-semibold block">
                              {msg.replyToSender || 'Reply'}
                            </span>
                            <span className="truncate block">{msg.replyToText}</span>
                          </div>
                        )}
                        {!isMe &&
                          (contact.chatType === 'group' ||// this is basically group chattype
                            contact.chatType === 'channel') &&
                          msg.senderName && (
                            <p className="text-[11px] font-semibold text-[#3B82F6] mb-0.5">
                              {msg.senderName}
                            </p>
                          )}
                        {msg.mediaUrl && msg.mediaType === 'image' && (
                          <img
                            src={msg.mediaUrl}
                            alt={msg.fileName || 'Image attachment'}
                            className="rounded-xl max-h-64 w-full object-cover mb-1.5"
                          />
                        )}
                        {msg.mediaUrl && msg.mediaType === 'video' && (// thiss stores media url
                          <video
                            src={msg.mediaUrl}
                            controls
                            className="rounded-xl max-h-64 w-full mb-1.5"
                          />
                        )}
                        {msg.mediaUrl && msg.mediaType === 'audio' && (
                          <VoiceNotePlayer src={msg.mediaUrl} isMe={isMe} />//this for bassically purpose for a voice note player
                        )}
                        {msg.mediaUrl && msg.mediaType === 'file' && (//this line of code is meant for msd media ulr or media url
                          <a
                            href={msg.mediaUrl}
                            download={msg.fileName || 'attachment'}
                            target={msg.mediaUrl.startsWith('http') ? '_blank' : undefined}
                            rel="noopener noreferrer"
                            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-black/25 hover:bg-black/35 mb-1 text-xs font-medium text-white no-underline transition-colors"
                          >
                            <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/20 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4 text-[#3B82F6]" />
                            </div>
                            <span className="truncate">{msg.fileName || 'Attachment'}</span>
                          </a>
                        )}
                        {msg.text &&
                          !(
                            msg.mediaUrl &&
                            (msg.text === '📷 Photo' ||
                              msg.text === '🎥 Video' ||
                              msg.text.startsWith('📎 '))
                          ) && (
                            <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                          )}
                        {msg.reactions && msg.reactions.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {msg.reactions.map((r, i) => (
                              <span
                                key={i}
                                className="px-1.5 py-0.5 rounded-full bg-black/25 text-xs"
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        )}
                        <div
                          className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${isMe ? 'text-white/75' : 'text-[#8E8E93]'
                            }`}
                        >
                          {msg.edited && <span className="italic mr-0.5">edited</span>}
                          <span>{msg.timestamp}</span>
                          {isMe &&
                            (msg.read ? (
                              <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                            ) : msg.id.startsWith('msg-') ? (
                              <Check className="w-3.5 h-3.5 text-white/60" />
                            ) : (
                              <CheckCheck className="w-3.5 h-3.5 text-white/70" />
                            ))}
                        </div>
                      </div>
                      {onReactMessage && (
                        <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 bg-[#18181B] border border-[#222225] rounded-full px-1.5 py-0.5 transition-opacity">
                          {['❤️', '👍', '😂', '🔥'].map((em) => (
                            <button
                              key={em}
                              type="button"
                              onClick={() => onReactMessage(msg.id, em)}
                              className="text-xs hover:scale-125 transition-transform cursor-pointer px-0.5"
                            >
                              {em}
                            </button>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setReplyTo({
                            text: msg.text || msg.fileName || 'Media',
                            sender: isMe ? 'You' : msg.senderName || contact.name,
                          })
                        }
                        aria-label="Reply to message"
                        className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white transition-opacity cursor-pointer"
                      >
                        <Reply className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </React.Fragment>
                );
              })}
            </>
          );
        })()}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Composer Bar -  Deal  with layovers */}
      <div className="relative px-3 sm:px-5 py-3 bg-[#0F0F10]/85 backdrop-blur-md border-t border-[#222225] shrink-0">
        {showPicker && (
          <div className="absolute bottom-full right-3 sm:right-5 mb-2 w-72 rounded-2xl bg-[#0F0F10] border border-[#222225] p-3 shadow-2xl z-30">
            <div className="flex items-center gap-1.5 mb-2.5 border-b border-[#222225] pb-2">
              <button
                type="button"
                onClick={() => setPickerTab('emojis')}
                className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${pickerTab === 'emojis'
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-[#8E8E93] hover:text-white'
                  }`}
              >
                Emojis
              </button>
              <button
                type="button"
                onClick={() => setPickerTab('stickers')}
                className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${pickerTab === 'stickers'
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-[#8E8E93] hover:text-white'
                  }`}
              >
                Stickers
              </button>
            </div>
            {pickerTab === 'emojis' ? (//deals with all the emojis
              <div className="max-h-60 overflow-y-auto space-y-2.5 pr-1">
                {EMOJI_CATEGORIES.map((cat) => (
                  <div key={cat.label}>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8E8E93] mb-1">
                      {cat.label}
                    </p>
                    <div className="grid grid-cols-7 gap-1">
                      {cat.emojis.map((em) => (
                        <button
                          key={em}
                          type="button"//this  button used to map emojis
                          onClick={() => setDraft((d) => d + em)}
                          className="h-8 rounded-lg hover:bg-[#18181B] text-lg flex items-center justify-center cursor-pointer"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>//for the purpose of draft
                ))}
              </div>
            ) : (//this make sure that messages are being sent
              <div className="grid grid-cols-4 gap-2">
                {STICKER_LIST.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      onSendMessage(st);
                      setShowPicker(false);
                    }}
                    className="h-14 rounded-2xl bg-[#18181B] hover:bg-[#222225] text-3xl flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Reply Preview Bar */}
        {replyTo && (
          <div className="max-w-4xl mx-auto mb-2 px-3 py-2 rounded-2xl bg-[#18181B] border border-[#222225] flex items-center justify-between gap-2">
            <div className="min-w-0 pl-2.5 border-l-2 border-[#3B82F6]">
              <p className="text-xs font-semibold text-[#3B82F6] truncate">
                Replying to {replyTo.sender}
              </p>
              <p className="text-xs text-[#8E8E93] truncate">{replyTo.text}</p>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              aria-label="Cancel reply"
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Pending Media / Voice Note Preview Tray */}
        {pendingMedia && (
          <div className="max-w-4xl mx-auto mb-2.5 p-2.5 rounded-2xl bg-[#18181B] border border-[#222225] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {pendingMedia.mediaType === 'image' && (
                <img
                  src={pendingMedia.previewUrl}
                  alt="Preview"
                  className="w-12 h-12 rounded-xl object-cover shrink-0"
                />
              )}
              {pendingMedia.mediaType === 'audio' && (
                <VoiceNotePlayer src={pendingMedia.previewUrl} />
              )}
              {(pendingMedia.mediaType === 'video' ||
                pendingMedia.mediaType === 'file') && (
                  <div className="flex items-center gap-2 text-xs text-white truncate">
                    <FileText className="w-4 h-4 text-[#3B82F6] shrink-0" />
                    <span className="truncate">{pendingMedia.file.name}</span>
                  </div>
                )}
            </div>
            <button
              type="button"
              onClick={() => setPendingMedia(null)}
              aria-label="Discard attachment"
              className="w-8 h-8 rounded-full bg-[#0F0F10] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-red-400 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-2 max-w-4xl mx-auto">
          <input
            ref={fileInputRef}// these meant to deal  with layovers 
            type="file"
            accept="image/*,video/*,.pdf,.doc,.docx"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}// for the whole sole pupose of uploading media on our web app
            disabled={uploadingMedia}
            aria-label="Attach file"
            className="w-10 h-10 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <div className="flex-1 flex items-end bg-[#18181B] border border-[#222225] rounded-3xl px-3.5 py-2 focus-within:border-[#3B82F6] transition-colors">
            <textarea
              ref={textareaRef}
              rows={1}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                onTyping?.(e.target.value.trim().length > 0);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Message..."
              className="flex-1 bg-transparent text-sm text-white placeholder-[#8E8E93] resize-none focus:outline-none max-h-[120px] py-0.5"
            />
            <button
              type="button"
              onClick={() => setShowPicker((p) => !p)}
              aria-label="Insert emoji or sticker"
              className="ml-2 text-[#8E8E93] hover:text-white transition-colors cursor-pointer shrink-0 pb-0.5"
            >
              <Smile className="w-5 h-5" />
            </button>
          </div>

          {draft.trim().length > 0 || pendingMedia ? (
            <button
              type="button"
              onClick={handleSendPendingOrText}
              disabled={uploadingMedia}
              aria-label="Send message"
              className="w-10 h-10 rounded-full bg-[#3B82F6] hover:bg-[#2563EB] flex items-center justify-center text-white transition-all active:scale-95 cursor-pointer shrink-0 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          ) : recording ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={cancelRecording}//used to cancel the recording
                aria-label="Discard recording"
                className="w-9 h-9 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-red-400 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={togglePauseRecording}
                aria-label={paused ? 'Resume recording' : 'Pause recording'}
                className="w-9 h-9 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-white cursor-pointer"
              >
                {paused ? (
                  <Play className="w-4 h-4" />
                ) : (
                  <Pause className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={stopRecordingToPreview}//stops the whole recording process
                aria-label="Stop and preview voice note"
                className="px-3 h-10 rounded-full bg-red-500 hover:bg-red-600 flex items-center gap-1.5 text-white text-xs font-semibold transition-all cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span className="tabular-nums">
                  {Math.floor(recordSeconds / 60)}:
                  {(recordSeconds % 60).toString().padStart(2, '0')}
                </span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={startRecording}
              aria-label="Record voice message"
              className="w-10 h-10 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <Mic className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Contact Profile & Status Modal */}
      {showContactProfile && (
        <div className="fixed inset-0 z-50 bg-[#050505]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#0F0F10] border border-[#222225] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Profile Info</h3>
              <button
                type="button"
                onClick={() => setShowContactProfile(false)}
                aria-label="Close profile info"
                className="w-8 h-8 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center gap-2">
              {contact.avatarUrl ? (
                <img
                  src={contact.avatarUrl}
                  alt={contact.name}
                  className="w-24 h-24 rounded-full object-cover border-2 border-[#222225]"
                />
              ) : (
                <div
                  className="w-24 h-24 rounded-full flex items-center justify-center text-2xl font-semibold text-white border-2 border-[#222225]"
                  style={{ backgroundColor: contact.avatarColor }}
                >
                  {contact.initials}
                </div>
              )}
              <h4 className="text-lg font-semibold text-white mt-1">
                {contact.name}
                {currentUserId && contact.id === currentUserId ? ' (You)' : ''}
              </h4>
              {contact.username && (
                <p className="text-xs text-[#3B82F6]">@{contact.username}</p>
              )}
              <p className="text-xs text-[#8E8E93]">{contact.statusText}</p>
            </div>

            {(() => {
              const userStatuses = statuses.filter(
                (s) => s.contactId === contact.id
              );
              if (userStatuses.length === 0) {
                return (
                  <p className="text-xs text-[#8E8E93] text-center py-2">
                    No active status updates.
                  </p>
                );
              }
              return (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#8E8E93] uppercase tracking-wider">
                    Active Status
                  </p>
                  {userStatuses.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setShowContactProfile(false);
                        onViewStatus?.(st);
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-[#18181B] border border-[#222225] hover:border-[#3B82F6] text-left transition-colors cursor-pointer"
                    >
                      <span className="text-sm text-white truncate">
                        {st.text || 'Media status'}
                      </span>
                      <span className="text-[11px] text-[#3B82F6] shrink-0 ml-2">
                        View
                      </span>
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </main>
  );//check for any media overlays on the web app
};
