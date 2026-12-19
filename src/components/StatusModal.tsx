import React, { useState } from 'react';
import { Send, X } from 'lucide-react';
import type { StatusItem } from '../types';

interface StatusViewerModalProps {
  status: StatusItem;
  onClose: () => void;
}

export const StatusViewerModal: React.FC<StatusViewerModalProps> = ({
  status,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#050505]/95 backdrop-blur-xl flex items-center justify-center p-4">
      <div
        className="relative w-full max-w-md h-[75vh] max-h-[640px] rounded-3xl border border-[#222225] overflow-hidden flex flex-col justify-between p-6 shadow-2xl"
        style={{ backgroundColor: status.bgColor }}
      >
        {/* Top Progress & Header */}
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
                <p className="text-xs text-white/70">{status.timestamp}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close status"
              className="w-9 h-9 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status Content */}
        <div className="my-auto text-center px-4">
          <p className="text-2xl sm:text-3xl font-semibold text-white leading-snug">
            {status.text}
          </p>
        </div>

        <div className="text-center text-xs text-white/60">
          Tap close to return to chats
        </div>
      </div>
    </div>
  );
};

interface CreateStatusModalProps {
  onClose: () => void;
  onPost: (text: string, bgColor: string) => void;
}

const STATUS_COLORS = [
  '#1E3A8A',
  '#4C1D95',
  '#065F46',
  '#78350F',
  '#831843',
  '#18181B',
];

export const CreateStatusModal: React.FC<CreateStatusModalProps> = ({
  onClose,
  onPost,
}) => {
  const [text, setText] = useState('');
  const [bgColor, setBgColor] = useState(STATUS_COLORS[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onPost(trimmed, bgColor);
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
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className="rounded-2xl p-6 min-h-[180px] flex items-center justify-center border border-white/10 transition-colors"
          style={{ backgroundColor: bgColor }}
        >
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a status update..."
            maxLength={140}
            className="w-full bg-transparent text-center text-xl font-semibold text-white placeholder-white/50 resize-none focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {STATUS_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setBgColor(color)}
                aria-label={`Select color ${color}`}
                className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                  bgColor === color ? 'border-white scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={!text.trim()}
            className={`px-5 h-10 rounded-full text-sm font-semibold flex items-center gap-2 transition-all ${
              text.trim()
                ? 'bg-[#3B82F6] text-white hover:bg-[#2563EB] cursor-pointer'
                : 'bg-[#18181B] text-[#8E8E93] border border-[#222225] cursor-not-allowed'
            }`}
          >
            Post
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
};
