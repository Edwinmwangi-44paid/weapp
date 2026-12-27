import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  User,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CallType } from '../types';

interface CallOverlayProps {//check the name of the person calling either freinf or just a peeer
  peerName: string;
  peerInitials: string;
  peerColor: string;
  callType: CallType;
  direction: 'outgoing' | 'incoming';
  isConnected: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  onAccept?: () => void;
  onDecline?: () => void;
  onEndCall: (durationSeconds: number) => void;
}

export const CallOverlay: React.FC<CallOverlayProps> = ({
  peerName,
  peerInitials,
  peerColor,
  callType,
  direction,
  isConnected,
  localStream,
  remoteStream,
  onAccept,
  onDecline,
  onEndCall,
}) => {
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(callType === 'video');
  const [speakerOn, setSpeakerOn] = useState(true);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);//this local  video reference 
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);// this for audio purposes

  // Subtle Web Audio API ringtone beep while ringing
  useEffect(() => {
    if (isConnected) return;
    let ctx: AudioContext | null = null;
    let interval: ReturnType<typeof setInterval> | null = null;

    const playBeep = () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!ctx) ctx = new AudioCtx();
        const osc = ctx.createOscillator();//this  for the sound of phone call
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = direction === 'incoming' ? 520 : 440;
        gain.gain.setValueAtTime(0.05, ctx.currentTime);//used to set value times
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      } catch {
        // Ignore autoplay restrictions
      }
    };

    playBeep();
    interval = setInterval(playBeep, 2000);

    return () => {
      if (interval) clearInterval(interval);
      if (ctx) ctx.close().catch(() => { });
    };
  }, [isConnected, direction]);

  // Call duration timer
  useEffect(() => {
    if (!isConnected) return;
    setSeconds(0);
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isConnected]);

  // Attach local stream
  useEffect(() => {
    if (localVideoRef.current && localStream) {//this is for the local video to be displayed in the overlay
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  // Attach remote stream
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  const toggleMute = () => {//this is used to togglemurs
    const next = !muted;
    setMuted(next);
    localStream?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
  };

  const toggleCamera = () => {
    const next = !cameraOn;
    setCameraOn(next);
    localStream?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  const toggleSpeaker = () => {//used to togglespeaker
    const next = !speakerOn;
    setSpeakerOn(next);
    if (remoteAudioRef.current) remoteAudioRef.current.muted = !next;
    if (remoteVideoRef.current) remoteVideoRef.current.muted = !next;
  };

  const formatTime = (total: number) => {
    const mins = Math.floor(total / 60)//this purpose to format the time of the call
      .toString()
      .padStart(2, '0');
    const secs = (total % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const statusLabel = isConnected
    ? formatTime(seconds)//this is used to format the of the call
    : direction === 'incoming'
      ? `Incoming ${callType === 'video' ? 'Video' : 'Voice'} Call...`
      : 'Calling...';

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0A0C]/90 backdrop-blur-xl flex flex-col items-center justify-between p-6 sm:p-10">
      <audio ref={remoteAudioRef} autoPlay playsInline />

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
          {remoteStream ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center text-center">
              <div
                className="w-24 h-24 rounded-full flex items-center justify-center text-2xl font-semibold text-white mb-4 shadow-lg"
                style={{ backgroundColor: peerColor }}
              >
                {peerInitials}
              </div>
              <h3 className="text-xl font-semibold text-white">{peerName}</h3>
              <p className="text-sm text-[#8E8E93] mt-1">{statusLabel}</p>
            </div>
          )}

          {/* Picture-in-Picture Self View */}
          <div className="absolute bottom-4 right-4 w-28 h-36 sm:w-36 sm:h-48 rounded-2xl bg-[#18181B] border border-[#222225] overflow-hidden flex flex-col items-center justify-center shadow-xl">
            {localStream && cameraOn ? (
              <video
                ref={localVideoRef}
                autoPlay//check autoplay for picture to picture mode
                muted//muted for the local video
                playsInline
                className="w-full h-full object-cover"
              />// this for camera purpose
            ) : (
              <>
                {cameraOn ? (
                  <User className="w-8 h-8 text-[#8E8E93]" />
                ) : (
                  <VideoOff className="w-6 h-6 text-[#8E8E93]" />
                )}
                <span className="text-[11px] text-[#8E8E93] mt-1.5">
                  {cameraOn ? 'You' : 'Camera off'}
                </span>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center text-center my-auto">
          <div className="relative flex items-center justify-center mb-6">
            <span className="absolute w-36 h-36 rounded-full bg-[#3B82F6]/15 animate-ping" />
            <span className="absolute w-32 h-32 rounded-full bg-[#3B82F6]/20 animate-pulse" />
            <div
              className="relative w-24 h-24 rounded-full flex items-center justify-center text-2xl font-semibold text-white shadow-2xl border-2 border-[#222225]"
              style={{ backgroundColor: peerColor }}
            >
              {peerInitials}
            </div>
          </div>
          <h3 className="text-2xl font-semibold text-white">{peerName}</h3>
          <p className="text-sm text-[#8E8E93] mt-1.5 font-medium tabular-nums">
            {statusLabel}
          </p>
        </div>
      )}

      {/* Bottom Floating Pill Control Bar */}
      {direction === 'incoming' && !isConnected ? (
        <div className="flex items-center gap-6 px-6 py-3.5 rounded-full bg-[#18181B]/90 border border-[#222225] backdrop-blur-md shadow-2xl mb-2">
          <button
            type="button"// this for direction  purpose
            onClick={onDecline}
            aria-label="Decline call"
            className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={onAccept}
            aria-label="Accept call"
            className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <Phone className="w-6 h-6" />
          </button>
        </div>
      ) : (//this the purpose of phone off purpose
        <div className="flex items-center gap-3 px-5 py-3 rounded-full bg-[#18181B]/90 border border-[#222225] backdrop-blur-md shadow-2xl mb-2">
          <button
            type="button"
            onClick={toggleMute}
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
            onClick={toggleCamera}//this button work for the camera purposes
            aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${!cameraOn
                ? 'bg-white text-black'
                : 'bg-[#0F0F10] text-white border border-[#222225] hover:bg-[#222225]'
              }`}
          >
            {cameraOn ? (// this for compter uploads
              <Video className="w-5 h-5" />
            ) : (
              <VideoOff className="w-5 h-5" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleSpeaker}//this toggel on and off the speakers
            aria-label={speakerOn ? 'Mute speaker' : 'Enable speaker'}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${!speakerOn
                ? 'bg-white text-black'
                : 'bg-[#0F0F10] text-white border border-[#222225] hover:bg-[#222225]'
              }`}
          >
            {speakerOn ? (//this the computer speaker turn on and off
              <Volume2 className="w-5 h-5" />
            ) : (
              <VolumeX className="w-5 h-5" />
            )}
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
      )}
    </div>
  );
};
