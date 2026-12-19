import React, { useEffect, useState } from 'react';
import {
  Mic,
  MicOff,
  PhoneOff,
  User,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CallType, Contact } from '../types';

interface CallOverlayProps {//this overlay used to show props
  contact: Contact;
  callType: CallType;
  onEndCall: (durationSeconds: number) => void;
}

export const CallOverlay: React.FC<CallOverlayProps> = ({
  contact,
  callType,
  onEndCall,
}) => {
  const [connected, setConnected] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(callType === 'video');
  const [speakerOn, setSpeakerOn] = useState(true);

  useEffect(() => {//this effect used to connect timers
    const connectTimer = setTimeout(() => {
      setConnected(true);
      setSeconds(1);
    }, 2000);
    return () => clearTimeout(connectTimer);
  }, []);

  useEffect(() => {
    if (!connected) return;
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [connected]);

  const formatTime = (total: number) => {
    const mins = Math.floor(total / 60)
      .toString()
      .padStart(2, '0');
    const secs = (total % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0A0C]/90 backdrop-blur-xl flex flex-col items-center justify-between p-6 sm:p-10">
      {/* Top Status */}
      <div className="text-center mt-4">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#18181B] border border-[#222225] text-xs font-medium text-[#8E8E93]">
          <span className="w-2 h-2 rounded-full bg-[#3B82F6] animate-pulse" />
          {callType === 'video' ? 'Encrypted Video Call' : 'Encrypted Voice Call'}
        </span>
      </div>

      {/* Center Stage */}
      {callType === 'video' ? (
        <div className="relative w-full max-w-3xl flex-1 my-6 rounded-3xl bg-[#0F0F10] border border-[#222225] overflow-hidden flex items-center justify-center">
          {/* Remote Video Placeholder */}
          <div className="flex flex-col items-center text-center">
            <div
              className="w-24 h-24 rounded-full flex items-center justify-center text-2xl font-semibold text-white mb-4 shadow-lg"
              style={{ backgroundColor: contact.avatarColor }}
            >
              {contact.initials}
            </div>
            <h3 className="text-xl font-semibold text-white">{contact.name}</h3>
            <p className="text-sm text-[#8E8E93] mt-1">
              {connected ? formatTime(seconds) : 'Calling...'}
            </p>
          </div>

          {/* Picture-in-Picture Self View */}
          <div className="absolute bottom-4 right-4 w-28 h-36 sm:w-36 sm:h-48 rounded-2xl bg-[#18181B] border border-[#222225] flex flex-col items-center justify-center shadow-xl">
            {cameraOn ? (
              <>
                <User className="w-8 h-8 text-[#8E8E93]" />
                <span className="text-[11px] text-[#8E8E93] mt-1.5">You</span>
              </>
            ) : (
              <>
                <VideoOff className="w-6 h-6 text-[#8E8E93]" />
                <span className="text-[11px] text-[#8E8E93] mt-1.5">Camera off</span>
              </>
            )}
          </div>
        </div>//this is used for video purposes
      ) : (
        <div className="flex flex-col items-center text-center my-auto">
          <div className="relative flex items-center justify-center mb-6">
            {/* Audio waveform pulse rings */}
            <span className="absolute w-36 h-36 rounded-full bg-[#3B82F6]/15 animate-ping" />
            <span className="absolute w-32 h-32 rounded-full bg-[#3B82F6]/20 animate-pulse" />
            <div
              className="relative w-24 h-24 rounded-full flex items-center justify-center text-2xl font-semibold text-white shadow-2xl border-2 border-[#222225]"
              style={{ backgroundColor: contact.avatarColor }}
            >
              {contact.initials}
            </div>
          </div>
          <h3 className="text-2xl font-semibold text-white">{contact.name}</h3>
          <p className="text-sm text-[#8E8E93] mt-1.5 font-medium tabular-nums">
            {connected ? formatTime(seconds) : 'Calling...'}
          </p>
        </div>
      )}

      {/* Bottom Floating Pill Control Bar */}
      <div className="flex items-center gap-3 px-5 py-3 rounded-full bg-[#18181B]/90 border border-[#222225] backdrop-blur-md shadow-2xl mb-2">
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${muted
            ? 'bg-white text-black'
            : 'bg-[#0F0F10] text-white border border-[#222225] hover:bg-[#222225]'
            }`}
        >
          {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <button
          type="button"
          onClick={() => setCameraOn((c) => !c)}
          aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${!cameraOn
            ? 'bg-white text-black'
            : 'bg-[#0F0F10] text-white border border-[#222225] hover:bg-[#222225]'
            }`}
        >
          {cameraOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </button>

        <button
          type="button"
          onClick={() => setSpeakerOn((s) => !s)}
          aria-label={speakerOn ? 'Mute speaker' : 'Enable speaker'}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${!speakerOn
            ? 'bg-white text-black'
            : 'bg-[#0F0F10] text-white border border-[#222225] hover:bg-[#222225]'
            }`}
        >
          {speakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
        </button>

        <button
          type="button"
          onClick={() => onEndCall(seconds)}
          aria-label="End call"
          className="w-14 h-12 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer ml-1"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
