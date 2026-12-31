import React, { useState } from 'react';
import { Check, Megaphone, Users, X } from 'lucide-react';
import type { Contact } from '../types';

interface GroupChannelModalProps {
  contacts: Contact[];
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    type: 'group' | 'channel';
    description: string;
    avatarColor: string;
    memberIds: string[];
  }) => Promise<void>;
}

const ROOM_COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EC4899'];

export const GroupChannelModal: React.FC<GroupChannelModalProps> = ({//this for group channel and modalproperies
  contacts,
  onClose,
  onCreate,
}) => {
  const [type, setType] = useState<'group' | 'channel'>('group');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avatarColor, setAvatarColor] = useState(ROOM_COLORS[0]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const dmContacts = contacts.filter((c) => !c.chatType || c.chatType === 'dm');//this dm contacts filter with chat type

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {//this asynchronous and prevents
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    await onCreate({
      name: name.trim(),
      type,
      description: description.trim(),
      avatarColor,
      memberIds: selectedIds,
    });
    setCreating(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#050505]/85 backdrop-blur-md flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}//this for handles submit and onsubmit
        className="w-full max-w-md rounded-3xl bg-[#0F0F10] border border-[#222225] p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">
            New {type === 'group' ? 'Group' : 'Channel'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Type Switcher - this type switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#18181B] border border-[#222225]">
          <button
            type="button"
            onClick={() => setType('group')}
            className={`h-9 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${type === 'group'
                ? 'bg-[#3B82F6] text-white'
                : 'text-[#8E8E93] hover:text-white'
              }`}
          >
            <Users className="w-3.5 h-3.5" />
            Group
          </button>
          <button
            type="button"
            onClick={() => setType('channel')}
            className={`h-9 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${type === 'channel'
                ? 'bg-[#3B82F6] text-white'
                : 'text-[#8E8E93] hover:text-white'
              }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            Channel
          </button>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={type === 'group' ? 'Group name' : 'Channel name'}
            className="w-full h-11 px-4 rounded-2xl bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#3B82F6]"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            className="w-full h-11 px-4 rounded-2xl bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#3B82F6]"
          />
        </div>

        <div className="flex items-center gap-2">
          {ROOM_COLORS.map((color) => (//this room_colors map color
            <button
              key={color}
              type="button"
              onClick={() => setAvatarColor(color)}
              className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${avatarColor === color
                  ? 'border-white scale-110'
                  : 'border-transparent'
                }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>

        {dmContacts.length > 0 && (//thid the dm contact length greater than zero
          <div>
            <p className="text-xs font-medium text-[#8E8E93] uppercase tracking-wider mb-2">
              Add Members ({selectedIds.length})
            </p>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {dmContacts.map((c) => {
                const selected = selectedIds.includes(c.id);//this for  selected ids
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleMember(c.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-2xl text-left transition-colors cursor-pointer ${selected
                        ? 'bg-[#18181B] border border-[#3B82F6]'
                        : 'hover:bg-[#18181B]/60 border border-transparent'
                      }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white shrink-0"
                        style={{ backgroundColor: c.avatarColor }}
                      >
                        {c.initials}
                      </div>
                      <span className="text-sm text-white truncate">{c.name}</span>
                    </div>
                    {selected && <Check className="w-4 h-4 text-[#3B82F6]" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={!name.trim() || creating}
          className="w-full h-11 rounded-full bg-white text-black font-semibold text-sm hover:bg-white/90 transition-all cursor-pointer disabled:opacity-50"
        >
          {creating
            ? 'Creating...'
            : `Create ${type === 'group' ? 'Group' : 'Channel'}`}
        </button>
      </form>
    </div>
  );
};
