export type FilterTab = 'all' | 'unread' | 'calls';

export type CallType = 'voice' | 'video';

export interface Message {
  id: string;
  sender: 'me' | 'them' | 'system';
  senderName?: string;
  text: string;
  timestamp: string;
  read?: boolean;
  callType?: CallType;
  mediaUrl?: string;
  mediaType?: 'image' | 'video' | 'audio' | 'file';
  fileName?: string;
}

export interface Contact {
  id: string;
  name: string;
  username?: string;
  chatType?: 'dm' | 'group' | 'channel';
  memberCount?: number;
  isAdmin?: boolean;
  initials: string;
  avatarColor: string;
  avatarUrl?: string;
  online: boolean;
  statusText: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  hasCallHistory?: boolean;
  messages: Message[];
}

export interface StatusItem {
  id: string;
  contactId: string;
  contactName: string;
  initials: string;
  avatarColor: string;
  text: string;
  bgColor: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  createdAt: number;
  timestamp: string;
  viewed: boolean;
  viewers?: { id: string; name: string }[];
}

export interface UserProfile {
  name: string;
  username?: string;
  phone: string;
  bio: string;
  avatarColor: string;
  avatarUrl?: string;
}

export interface CountryCode {
  code: string;
  country: string;
  flag: string;
}
