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
  Phone,
  Play,
  Search,
  Send,
  Smile,
  Square,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { getMediaType, uploadMedia } from '../lib/media';
import type { CallType, Contact } from '../types';

export interface MediaPayload {
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'audio' | 'file';
  fileName: string;
}

const EMOJI_CATEGORIES: { label: string; emojis: string[] }[] = [
  {
    label: 'Smileys',
    emojis: [
      '😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊',
      '😇','🥰','😍','🤩','😘','😗','😚','😙','🥲','😋','😛','😜',
      '🤪','😝','🤑','🤗','🤭','🤫','🤔','🤐','🤨','😐','😑','😶',
      '😏','😒','🙄','😬','🤥','😌','😔','😪','🤤','😴','😷','🤒',
      '🤕','🤢','🤮','🤧','🥵','🥶','🥴','😵','🤯','🤠','🥳','🥸',
      '😎','🤓','🧐','😕','😟','🙁','☹️','😮','😯','😲','😳','🥺',
      '😦','😧','😨','😰','😥','😢','😭','😱','😖','😣','😞','😓',
    ],
  },
  {
    label: 'Gestures',
    emojis: [
      '👋','🤚','🖐️','✋','🖖','👌','🤌','🤏','✌️','🤞','🤟','🤘',
      '🤙','👈','👉','👆','👇','☝️','👍','👎','✊','👊','🤛','🤜',
      '👏','🙌','👐','🤲','🤝','🙏','💪','🦾','🧠','👀','👁️','🫶',
    ],
  },
  {
    label: 'Hearts & Fun',
    emojis: [
      '❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕',
      '💞','💓','💗','💖','💘','💝','🔥','✨','⭐','🌟','💫','💥',
      '💯','🎉','🎊','🎈','🎁','🏆','🥇','🎯','🚀','⚡','🌈','☀️',
    ],
  },
  {
    label: 'Objects',
    emojis: [
      '☕','🍵','🍕','🍔','🍟','🌮','🍩','🍪','🎂','🍾','🥂','🍻',
      '📱','💻','🎧','🎤','📷','🎥','🎵','🎶','📚','✏️','📌','🔒',
      '🇰🇪','🌍','✈️','🚗','🏠','💼','⏰','💡',
    ],
  },
];

const STICKER_LIST = [
  '🫶', '🔥', '🚀', '🥳', '😎', '🤩', '💯', '👑',
];

interface ChatWindowProps {
  contact: Contact | null;
  currentUserId: string | null;
  onBack: () => void;
  onSendMessage: (text: string, media?: MediaPayload) => void;
  onStartCall: (type: CallType) => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  contact,
  currentUserId,
  onBack,
  onSendMessage,
  onStartCall,
}) => {
  const [draft, setDraft] = useState('');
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

  const togglePauseRecording = () => {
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

  const stopRecordingToPreview = () => {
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
    setPendingMedia({
      file,
      previewUrl: URL.createObjectURL(file),
      mediaType: getMediaType(file),
    });
    e.target.value = '';
  };

  const handleSendPendingOrText = async () => {
    const trimmed = draft.trim();
    if (pendingMedia) {
      setUploadingMedia(true);
      const mediaUrl = await uploadMedia(pendingMedia.file, 'chat');
      onSendMessage(trimmed, {
        mediaUrl,
        mediaType: pendingMedia.mediaType,
        fileName: pendingMedia.file.name,
      });
      setPendingMedia(null);
      setDraft('');
      setUploadingMedia(false);
      return;
    }
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraft('');
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [contact?.id, contact?.messages.length]);

  useEffect(() => {
    if (!textareaRef.current) return;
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

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraft('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {//this handles  key down layovers
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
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

          <div className="relative shrink-0">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold text-white"
              style={{ backgroundColor: contact.avatarColor }}
            >
              {contact.initials}
            </div>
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
        </div>

        {/* Action Buttons */}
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
            onClick={() => onStartCall('video')}
            aria-label="Video Call"
            className="w-9 h-9 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-white hover:bg-[#3B82F6] hover:border-[#3B82F6] transition-colors cursor-pointer"
          >
            <Video className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Search in chat"
            className="hidden sm:flex w-9 h-9 rounded-full bg-[#18181B] border border-[#222225] items-center justify-center text-[#8E8E93] hover:text-white transition-colors cursor-pointer"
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

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-3 chat-wallpaper">
        {/* Date Separator */}
        <div className="flex justify-center my-2">
          <span className="px-3 py-1 rounded-full bg-[#0F0F10] border border-[#222225] text-[11px] font-medium text-[#8E8E93]">
            Today
          </span>
        </div>

        {contact.messages.map((msg) => {
          if (msg.sender === 'system') {
            return (
              <div key={msg.id} className="flex justify-center my-2">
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
            );
          }

          const isMe = msg.sender === 'me';//deal with senders image
          return (
            <div
              key={msg.id}
              className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[78%] sm:max-w-[65%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${isMe
                  ? 'bg-emerald-600 text-white rounded-br-md'
                  : 'bg-[#18181B] text-white border border-[#222225] rounded-bl-md'
                  }`}
              >
                {msg.mediaUrl && msg.mediaType === 'image' && (
                  <img
                    src={msg.mediaUrl}
                    alt={msg.fileName || 'Image attachment'}
                    className="rounded-xl max-h-64 w-full object-cover mb-1.5"
                  />
                )}
                {msg.mediaUrl && msg.mediaType === 'video' && (
                  <video
                    src={msg.mediaUrl}
                    controls
                    className="rounded-xl max-h-64 w-full mb-1.5"
                  />
                )}
                {msg.mediaUrl && msg.mediaType === 'audio' && (
                  <audio
                    src={msg.mediaUrl}
                    controls
                    className="w-56 sm:w-64 h-10 mb-1"
                  />
                )}
                {msg.mediaUrl && msg.mediaType === 'file' && (
                  <a
                    href={msg.mediaUrl}
                    download={msg.fileName || 'attachment'}
                    target="_blank"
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
                <div
                  className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${isMe ? 'text-white/75' : 'text-[#8E8E93]'
                    }`}
                >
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
            </div>
          );
        })}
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
                className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                  pickerTab === 'emojis'
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#8E8E93] hover:text-white'
                }`}
              >
                Emojis
              </button>
              <button
                type="button"
                onClick={() => setPickerTab('stickers')}
                className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                  pickerTab === 'stickers'
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#8E8E93] hover:text-white'
                }`}
              >
                Stickers
              </button>
            </div>
            {pickerTab === 'emojis' ? (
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
                          type="button"
                          onClick={() => setDraft((d) => d + em)}
                          className="h-8 rounded-lg hover:bg-[#18181B] text-lg flex items-center justify-center cursor-pointer"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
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
                <audio
                  src={pendingMedia.previewUrl}
                  controls
                  className="h-9 w-56 sm:w-64"
                />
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
            onClick={() => fileInputRef.current?.click()}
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
              onChange={(e) => setDraft(e.target.value)}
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
                onClick={cancelRecording}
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
                onClick={stopRecordingToPreview}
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
    </main>
  );
};
