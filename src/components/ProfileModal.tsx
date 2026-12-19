import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { UserProfile } from '../types';

interface ProfileModalProps {
  profile: UserProfile;
  onClose: () => void;
  onSave: (updated: UserProfile) => void;
}

const AVATAR_COLORS = [
  '#3B82F6',
  '#8B5CF6',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#EF4444',
];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [avatarColor, setAvatarColor] = useState(profile.avatarColor);

  const initials = name
    .trim()
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('') || 'ME';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...profile,
      name: name.trim() || 'You',
      bio: bio.trim(),
      avatarColor,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#050505]/90 backdrop-blur-xl flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl bg-[#0F0F10] border border-[#222225] p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Edit Profile</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="w-8 h-8 rounded-full bg-[#18181B] border border-[#222225] flex items-center justify-center text-[#8E8E93] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Avatar Preview & Color Picker */}
        <div className="flex flex-col items-center gap-3 py-2">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-semibold text-white border-2 border-[#222225]"
            style={{ backgroundColor: avatarColor }}
          >
            {initials}
          </div>
          <div className="flex items-center gap-2">
            {AVATAR_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setAvatarColor(color)}
                aria-label={`Avatar color ${color}`}
                className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                  avatarColor === color
                    ? 'border-white scale-110'
                    : 'border-transparent'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#8E8E93] uppercase tracking-wider mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full h-11 px-4 rounded-2xl bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E8E93] uppercase tracking-wider mb-1.5">
              Bio
            </label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Available"
              maxLength={80}
              className="w-full h-11 px-4 rounded-2xl bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E8E93] uppercase tracking-wider mb-1.5">
              Phone Number
            </label>
            <div className="w-full h-11 px-4 rounded-2xl bg-[#18181B]/60 border border-[#222225] text-sm text-[#8E8E93] flex items-center">
              {profile.phone}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full h-11 rounded-full bg-white text-black font-semibold text-sm flex items-center justify-center gap-2 hover:bg-white/90 transition-all cursor-pointer"
        >
          <Check className="w-4 h-4" />
          Save Changes
        </button>
      </form>
    </div>
  );
};
