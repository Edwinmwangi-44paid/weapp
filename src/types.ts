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
  replyToText?: string;
  replyToSender?: string;
  dateLabel?: string;
  reactions?: string[];
  edited?: boolean;
}

export interface Contact {//this interfacce  for the comtants and id 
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
  pinnedMessage?: { id: string; text: string };
  messages: Message[];
}

export interface StatusItem {//this status ite  s contains  the  id and contains id and name option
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

export interface UserProfile {//this checks the user profile seetings
  name: string;
  username?: string;
  phone: string;
  bio: string;
  avatarColor: string;
  avatarUrl?: string;
}

export interface CountryCode {//this for interface for country code
  code: string;//this code string and country
  country: string;
  flag: string;
}
