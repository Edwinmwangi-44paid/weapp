import React, { useState } from 'react';
import { ArrowRight, Lock, Mail, MessageSquare } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthFlowProps {
  onAuthenticated: (identifier: string, username?: string) => void;
}

export const AuthFlow: React.FC<AuthFlowProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');//users  input passwords
      return;
    }

    setError('');

    const cleanUsername = username
      .trim()
      .toLowerCase()//user   input lowercase
      .replace(/[^a-z0-9_]/g, '');

    if (isSupabaseConfigured && supabase) {
      setSubmitting(true);
      const { data, error: authError } =
        mode === 'signup'
          ? await supabase.auth.signUp({ email: trimmedEmail, password })
          : await supabase.auth.signInWithPassword({
            email: trimmedEmail,
            password,
          });

      if (authError) {//this dsiplays any errors caused by authenticator
        setSubmitting(false);
        if (authError.message.toLowerCase().includes('email not confirmed')) {
          onAuthenticated(trimmedEmail);
          return;
        }
        setError(authError.message);
        return;
      }

      if (data.user) {
        if (mode === 'signup') {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            phone: data.user.email ?? trimmedEmail,
            username: cleanUsername || undefined,
            display_name: cleanUsername || trimmedEmail.split('@')[0] || trimmedEmail,
            online: true,
          });
        } else {
          await supabase
            .from('profiles')
            .update({ online: true })
            .eq('id', data.user.id);
        }
      }
      setSubmitting(false);//  for development purposes to show state of a bit
    }

    onAuthenticated(trimmedEmail, cleanUsername || undefined);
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
            {mode === 'signin' ? 'Sign in to Pulse' : 'Create your account'}
          </h1>
          <p className="text-sm text-[#8E8E93] mt-1.5">
            Fast, encrypted messaging & crystal-clear calls.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (//this mode is used when the user is signing up
            <div>
              <label className="block text-xs font-medium text-[#8E8E93] uppercase tracking-wider mb-2">
                Username
              </label>
              <div className="relative">
                <span className="text-sm text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  @
                </span>
                <input
                  type="text"
                  placeholder="edwin_m"
                  value={username}
                  onChange={(e) =>
                    setUsername(
                      e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')
                    )
                  }
                  className="w-full h-12 pl-8 pr-4 rounded-2xl bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93]/60 focus:outline-none focus:border-[#3B82F6] transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#8E8E93] uppercase tracking-wider mb-2">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);// this set the email state 
                  if (error) setError('');
                }}
                className="w-full h-12 pl-10 pr-4 rounded-2xl bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93]/60 focus:outline-none focus:border-[#3B82F6] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E8E93] uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                className="w-full h-12 pl-10 pr-4 rounded-2xl bg-[#18181B] border border-[#222225] text-sm text-white placeholder-[#8E8E93]/60 focus:outline-none focus:border-[#3B82F6] transition-colors"
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-full bg-white text-black font-semibold text-sm flex items-center justify-center gap-2 hover:bg-white/90 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60 mt-2"
          >
            {submitting
              ? mode === 'signin'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'signin'
                ? 'Sign In'
                : 'Sign Up'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="text-center text-xs text-[#8E8E93] pt-2">
            {mode === 'signin' ? (//check whether you have an account
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className="text-[#3B82F6] hover:underline font-medium cursor-pointer"
                >
                  Sign up
                </button>
              </>
            ) : (//this shows those who already have an account
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');//for signing purposes
                    setError('');
                  }}
                  className="text-[#3B82F6] hover:underline font-medium cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );//this check whether our web app parse users for purpose of authentication
};
