import React, { useRef, useState } from 'react';
import { Camera, Check, LogOut, X } from 'lucide-react';
import { uploadMedia } from '../lib/media';
import type { UserProfile } from '../types';

interface ProfileModalProps {
  profile: UserProfile;
  onClose: () => void;
  onSave: (updated: UserProfile) => void;
  onLogout: () => void;
}

const AVATAR_COLORS = [// all avatar profiles that are available for use
  '#3B82F6',
  '#8B5CF6',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#EF4444',
];

export const ProfileModal: React.FC<ProfileModalProps> = ({//this for the profile modal function
  profile,
  onClose,
  onSave,
  onLogout,
}) => {
  const [name, setName] = useState(profile.name);//used to set   profile name
  const [username, setUsername] = useState(profile.username ?? '');// this basically for username 
  const [bio, setBio] = useState(profile.bio);//used to set bio 
  const [avatarColor, setAvatarColor] = useState(profile.avatarColor);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(profile.avatarUrl);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const url = await uploadMedia(file, 'avatars');
    setAvatarUrl(url);
    setUploading(false);//this  is for uploading
  };

  const initials = name
    .trim()// this the intials  for the names which match
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('') || 'ME';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...profile,
      name: name.trim() || 'You',
      username: username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') || undefined,
      bio: bio.trim(),
      avatarColor,//this for  all the avatar colours
      avatarUrl,// where the avatar url saved
    });
  };

  return (//this return for this html and css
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

        {/* Avatar Preview & Upload -  where you upload your profile picture for your account*/}
        <div className="flex flex-col items-center gap-3 py-2">
          <div className="relative">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={name}
                className="w-20 h-20 rounded-full object-cover border-2 border-[#222225]"
              />
            ) : (
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-semibold text-white border-2 border-[#222225]"
                style={{ backgroundColor: avatarColor }}
              >
                {initials}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              aria-label="Upload profile photo"
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#3B82F6] hover:bg-[#2563EB] text-white flex items-center justify-center border-2 border-[#0F0F10] cursor-pointer transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}//this for the avatars purposes
              className="hidden"
            />
          </div>
          <div className="flex items-center gap-2">
            {AVATAR_COLORS.map((color) => (//this checks the avatar colors
              <button
                key={color}
                type="button"
                disabled={Boolean(avatarUrl)}
                onClick={() => setAvatarColor(color)}
                aria-label={`Avatar color ${color}`}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${avatarUrl
                    ? 'opacity-35 cursor-not-allowed border-transparent'
                    : avatarColor === color
                      ? 'border-white scale-110 cursor-pointer'
                      : 'border-transparent cursor-pointer'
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
              type="text"//it ensures that user
              value={name}
              onChange={(e) => setName(e.target.value)}//this for setting the name and onchange
              placeholder="Your name"
              className="w-full h-11 px-4 rounded-2xl bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E8E93] uppercase tracking-wider mb-1.5">
              Username
            </label>
            <div className="relative">
              <span className="text-sm text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                @
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) =>
                  setUsername(//sets usermame
                    e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')
                  )
                }
                placeholder="username"// this is the username setting part
                className="w-full h-11 pl-8 pr-4 rounded-2xl bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E8E93] uppercase tracking-wider mb-1.5">
              Bio
            </label>
            <input
              type="text"
              value={bio}//this  bio where users wirite their status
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

        <button
          type="button"
          onClick={onLogout}//this logs  you out from account
          className="w-full h-11 rounded-full bg-[#18181B] border border-[#222225] text-red-400 hover:bg-red-500/10 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </form>
    </div>//checks for the log out
  );
};
