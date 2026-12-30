import React, { useEffect, useRef, useState } from 'react';
import { Eye, ImagePlus, Send, X } from 'lucide-react';
import { getMediaType, uploadMedia } from '../lib/media';
import type { StatusItem } from '../types';

export function formatRelativeTime(createdAt: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - createdAt) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return 'Expired';
}

interface StatusViewerModalProps {
  status: StatusItem;
  currentUserId?: string | null;
  onReply?: (contactId: string, text: string) => void;
  onClose: () => void;
}

export const StatusViewerModal: React.FC<StatusViewerModalProps> = ({
  status,
  currentUserId,
  onReply,
  onClose,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const [showViewers, setShowViewers] = useState(false);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="fixed inset-0 z-50 bg-[#050505]/95 backdrop-blur-xl flex items-center justify-center p-4">
      <div
        className="relative w-full max-w-md h-[75vh] max-h-[640px] rounded-3xl border border-[#222225] overflow-hidden flex flex-col justify-between p-6 shadow-2xl"
        style={{ backgroundColor: status.bgColor }}
      >
        {/* Top Progress & Header - build header*/}
        <div>
          <div className="w-full h-1 rounded-full bg-white/20 overflow-hidden mb-4">
            <div className="h-full bg-white w-full rounded-full" />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold text-white border border-white/20"
                style={{ backgroundColor: status.avatarColor }}
              >
                {status.initials}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {status.contactName}
                </h3>
                <p className="text-xs text-white/70">
                  {formatRelativeTime(status.createdAt, now)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}// this  is meant to close statys
              aria-label="Close status"
              className="w-9 h-9 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status Content */}
        <div className="my-auto text-center px-4 flex flex-col items-center gap-4">
          {status.mediaUrl && status.mediaType === 'image' && (
            <img
              src={status.mediaUrl}
              alt="Status media"
              className="max-h-[45vh] w-full object-contain rounded-2xl"
            />
          )}
          {status.mediaUrl && status.mediaType === 'video' && (
            <video
              src={status.mediaUrl}
              controls
              autoPlay
              className="max-h-[45vh] w-full rounded-2xl"
            />
          )}
          {status.text && (//this meant for status text purpose 
            <p className="text-2xl sm:text-3xl font-semibold text-white leading-snug">
              {status.text}
            </p>
          )}
        </div>

        <div className="flex flex-col items-center gap-2">
          {status.viewers && status.viewers.length > 0 && (
            <div className="w-full flex flex-col items-center">
              <button
                type="button"
                onClick={() => setShowViewers((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/30 hover:bg-black/45 text-xs text-white/90 cursor-pointer transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>
                  Viewed by {status.viewers.length}
                </span>
              </button>
              {showViewers && (
                <div className="mt-2 w-full max-w-xs rounded-2xl bg-black/50 backdrop-blur-md border border-white/10 p-2.5 text-xs text-white space-y-1 max-h-28 overflow-y-auto">
                  {status.viewers.map((v) => (
                    <div key={v.id} className="truncate px-1">
                      {v.name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {onReply && status.contactId !== currentUserId && (//this status with contact  id
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = replyText.trim();
                if (!trimmed) return;
                onReply(status.contactId, trimmed);
                setReplyText('');
                onClose();
              }}
              className="w-full flex items-center gap-2"
            >
              <input
                type="text"
                value={replyText}//this is meant to send message
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply to ${status.contactName}...`}
                className="flex-1 h-10 px-4 rounded-full bg-black/40 border border-white/15 text-sm text-white placeholder-white/60 focus:outline-none focus:border-white/40"
              />
              <button
                type="submit"//this to send to reply the status
                disabled={!replyText.trim()}
                aria-label="Send reply"
                className="w-10 h-10 rounded-full bg-[#3B82F6] hover:bg-[#2563EB] text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
          <div className="text-center text-xs text-white/60">
            Tap close to return to chats
          </div>
        </div>
      </div>
    </div>
  );
};//for contacts list and status

interface CreateStatusModalProps {
  onClose: () => void;
  onPost: (
    text: string,
    bgColor: string,
    media?: { mediaUrl: string; mediaType: 'image' | 'video' }
  ) => void;
}

const STATUS_COLORS = [
  '#1E3A8A',
  '#4C1D95',
  '#065F46',
  '#78350F',
  '#831843',
  '#18181B',
];

export const CreateStatusModal: React.FC<CreateStatusModalProps> = ({//for status pupose specifically
  onClose,
  onPost,
}) => {
  const [text, setText] = useState('');//this is for text   and set text colour
  const [bgColor, setBgColor] = useState(STATUS_COLORS[0]);
  const [mediaUrl, setMediaUrl] = useState<string | undefined>();//this  media ulr
  const [mediaType, setMediaType] = useState<'image' | 'video' | undefined>();
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const url = await uploadMedia(file, 'chat');
    const type = getMediaType(file);
    setMediaUrl(url);
    setMediaType(type === 'video' ? 'video' : 'image');
    setUploading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {// this for submitting status
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed && !mediaUrl) return;//if the media is not uploaded the text is trimmed
    onPost(
      trimmed,
      bgColor,
      mediaUrl && mediaType ? { mediaUrl, mediaType } : undefined
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#050505]/90 backdrop-blur-xl flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl bg-[#0F0F10] border border-[#222225] p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">New Status</h3>
          <button
            type="button"// this button specifically for new status
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className="rounded-2xl p-6 min-h-[180px] flex flex-col items-center justify-center gap-3 border border-white/10 transition-colors"
          style={{ backgroundColor: bgColor }}
        >
          {mediaUrl && mediaType === 'image' && (//this for the media files purpose
            <img
              src={mediaUrl}//this checks the media url and status review
              alt="Status preview"
              className="max-h-48 w-full object-contain rounded-xl"
            />
          )}
          {mediaUrl && mediaType === 'video' && (//this for medio files purpose mostly
            <video
              src={mediaUrl}
              controls
              className="max-h-48 w-full rounded-xl"
            />
          )}
          <textarea
            rows={mediaUrl ? 2 : 3}//this is used for the media files purpose
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={mediaUrl ? 'Add a caption...' : 'Type a status update...'}
            maxLength={140}//shows all the maximum length
            className="w-full bg-transparent text-center text-xl font-semibold text-white placeholder-white/50 resize-none focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}//this handles most fo the file changes in the system
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}//onclick upload media
              disabled={uploading}//for all the uploading
              aria-label="Upload status media"
              className="w-8 h-8 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
            </button>
            {STATUS_COLORS.map((color) => (//checks for all  the colour mapping
              <button
                key={color}
                type="button"
                onClick={() => setBgColor(color)}
                aria-label={`Select color ${color}`}
                className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${bgColor === color ? 'border-white scale-110' : 'border-transparent'
                  }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={!text.trim() && !mediaUrl}
            className={`px-5 h-10 rounded-full text-sm font-semibold flex items-center gap-2 transition-all ${text.trim() || mediaUrl
              ? 'bg-[#3B82F6] text-white hover:bg-[#2563EB] cursor-pointer'
              : 'bg-[#18181B] text-[#8E8E93] border border-[#222225] cursor-not-allowed'
              }`}//this button used to submit our status
          >
            Post
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
};
