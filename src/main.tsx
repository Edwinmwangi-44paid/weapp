import React, { StrictMode } from 'react';//helps to basiacclly find bugs
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {//this for derivedstate from error
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen w-screen bg-[#050505] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-[#0F0F10] border border-[#222225] p-6 space-y-4">
            <h2 className="text-lg font-semibold text-red-400">
              Something went wrong
            </h2>
            <p className="text-xs text-[#8E8E93] break-words">
              {this.state.error.message}
            </p>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('pulse_user_profile');
                window.location.reload();
              }}
              className="px-5 h-10 rounded-full bg-[#3B82F6] text-white text-sm font-semibold cursor-pointer"
            >
              Reset & Reload
            </button>
          </div>
        </div>
      );// this button basically works for reset and reload purposes
    }
    return this.props.children;//this will  render the child  component
  }
}

createRoot(document.getElementById('root')!).render(//meant to render our app to the DOOM
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
