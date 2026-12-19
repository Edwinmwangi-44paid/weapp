import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Lock, MessageSquare, Sparkles } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { COUNTRY_CODES } from '../mockData';

interface AuthFlowProps {
  onAuthenticated: (phone: string) => void;
}

export const AuthFlow: React.FC<AuthFlowProps> = ({ onAuthenticated }) => {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [countryCode, setCountryCode] = useState<string>('+254');
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [phoneError, setPhoneError] = useState<string>('');
  const [demoFallback, setDemoFallback] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState<number>(30);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (step !== 'otp' || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, countdown]);

  const formatPhoneDisplay = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 12);
    const parts = digits.match(/.{1,3}/g);
    return parts ? parts.join(' ') : '';
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {//this logic handles phone code being recieved by our app

    const formatted = formatPhoneDisplay(e.target.value);
    setPhoneInput(formatted);
    if (phoneError) setPhoneError('');
  };

  const toE164 = (code: string, raw: string) => {
    const digits = raw.replace(/\D/g, '').replace(/^0+/, '');
    return `${code}${digits}`;
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phoneInput.replace(/\D/g, '');
    if (digits.length < 9) {
      setPhoneError('Please enter at least 9 digits.');
      return;
    }

    const e164Phone = toE164(countryCode, phoneInput);

    if (isSupabaseConfigured && supabase) {
      setSubmitting(true);
      const { error } = await supabase.auth.signInWithOtp({
        phone: e164Phone,
      });
      setSubmitting(false);
      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('unsupported phone provider') || msg.includes('phone')) {
          // Fall back to Demo Mode when no SMS provider is configured in Supabase
          setDemoFallback(true);
        } else {
          setPhoneError(error.message);
          return;
        }
      }
    }

    setStep('otp');
    setCountdown(30);
    setOtp(['', '', '', '', '', '']);
    setTimeout(() => otpRefs.current[0]?.focus(), 50);
  };

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);

    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtp(next);
    const focusIdx = Math.min(pasted.length, 5);
    otpRefs.current[focusIdx]?.focus();
  };

  const isOtpComplete = otp.every((d) => d.length === 1);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOtpComplete) return;

    const e164Phone = toE164(countryCode, phoneInput);

    if (isSupabaseConfigured && supabase && !demoFallback) {
      setSubmitting(true);
      const { data, error } = await supabase.auth.verifyOtp({
        phone: e164Phone,
        token: otp.join(''),
        type: 'sms',
      });
      if (error) {
        setSubmitting(false);
        setPhoneError(error.message);
        return;
      }

      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          phone: data.user.phone ?? e164Phone,
          display_name: data.user.phone ?? e164Phone,
          online: true,
        });
      }
      setSubmitting(false);
    }

    onAuthenticated(e164Phone);
  };

  return (
    <div className="min-h-screen w-full bg-[#050505] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] rounded-3xl bg-[#0F0F10] border border-[#222225] p-7 sm:p-8 shadow-2xl">
        {/* Logo & Brand */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-[#18181B] border border-[#222225] flex items-center justify-center mb-4">
            <MessageSquare className="w-6 h-6 text-[#3B82F6]" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            {step === 'phone' ? 'Sign in to Pulse' : 'Enter verification code'}
          </h1>
          <p className="text-sm text-[#8E8E93] mt-1.5">
            {step === 'phone'
              ? 'Fast, encrypted messaging & crystal-clear calls.'
              : 'We sent a 6-digit code to your phone.'}
          </p>
        </div>

        {step === 'phone' ? (
          <form onSubmit={handleSendCode} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-[#8E8E93] uppercase tracking-wider mb-2">
                Phone Number
              </label>
              <div className="flex gap-2">
                <div className="relative">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    aria-label="Country code"
                    className="appearance-none h-12 pl-3.5 pr-8 rounded-2xl bg-[#18181B] border border-[#222225] text-sm font-medium text-white focus:outline-none focus:border-[#3B82F6] transition-colors cursor-pointer"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code} className="bg-[#0F0F10] text-white">
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#8E8E93] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <input
                  type="tel"
                  inputMode="numeric"
                  placeholder="712 345 678"
                  value={phoneInput}
                  onChange={handlePhoneChange}
                  className="flex-1 h-12 px-4 rounded-2xl bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93]/60 focus:outline-none focus:border-[#3B82F6] transition-colors"
                />
              </div>
              {phoneError && (
                <p className="text-xs text-red-400 mt-2">{phoneError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-full bg-white text-black font-semibold text-sm flex items-center justify-center gap-2 hover:bg-white/90 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Send Verification Code'}
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-xs text-[#8E8E93] pt-2">
              <Lock className="w-3.5 h-3.5" />
              <span>End-to-end encrypted</span>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="space-y-6">
            <div className="flex items-center justify-center gap-2 text-sm">
              <span className="text-white font-medium">
                {countryCode} {phoneInput}
              </span>
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="text-[#3B82F6] hover:underline font-medium cursor-pointer"
              >
                Edit
              </button>
            </div>

            {/* 6-digit OTP boxes */}
            <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  onPaste={handleOtpPaste}
                  aria-label={`OTP digit ${idx + 1}`}
                  className="h-12 sm:h-13 w-full text-center text-lg font-semibold rounded-2xl bg-[#18181B] border border-[#222225] text-white focus:outline-none focus:border-[#3B82F6] transition-colors"
                />
              ))}
            </div>

            {/* Demo Mode helper banner */}
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#18181B] border border-[#222225] text-xs text-[#8E8E93]">
              <Sparkles className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
              <span>
                <strong className="text-white font-medium">Demo Mode:</strong> Enter any 6 digits (e.g., 123456) to sign in.
              </span>
            </div>

            <button
              type="submit"
              disabled={!isOtpComplete}
              className={`w-full h-12 rounded-full font-semibold text-sm flex items-center justify-center gap-2 transition-all ${isOtpComplete
                ? 'bg-[#3B82F6] text-white hover:bg-[#2563EB] cursor-pointer active:scale-[0.99]'
                : 'bg-[#18181B] text-[#8E8E93] border border-[#222225] cursor-not-allowed'
                }`}
            >
              Verify & Continue
            </button>

            <div className="text-center text-xs text-[#8E8E93]">
              {countdown > 0 ? (
                <span>Resend code in {countdown}s</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setCountdown(30)}
                  className="text-[#3B82F6] hover:underline font-medium cursor-pointer"
                >
                  Resend code
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
