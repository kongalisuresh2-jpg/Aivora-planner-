import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AivoraLogo } from './AivoraLogo';

export type AppView = 'landing' | 'studio' | 'command' | 'dashboard';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  hasSession: boolean;
  hasCompletedPlan: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  hasSession,
  hasCompletedPlan,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (target: AppView, anchorId?: string) => {
    setMobileMenuOpen(false);
    if (anchorId && currentView === 'landing') {
      const el = document.getElementById(anchorId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    onNavigate(target);
    if (anchorId) {
      setTimeout(() => {
        const el = document.getElementById(anchorId);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#262421] bg-[#121212]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Architectural brand emblem & wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('landing')}
          aria-label="AIVORA Home"
          className="group whitespace-nowrap shrink-0 cursor-pointer rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5B477]"
        >
          <AivoraLogo size="md" showWordmark />
        </button>

        {/* Zone 2: Clean single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A9A39A]"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('landing', 'agents')}
            className="hover:text-[#F4F0E8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5B477]"
          >
            The Agents
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('landing', 'workflow')}
            className="hover:text-[#F4F0E8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5B477]"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('studio')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5B477] ${
              currentView === 'studio' ? 'text-[#D5B477]' : 'hover:text-[#F4F0E8]'
            }`}
          >
            Event Studio
          </button>
          {hasSession && (
            <button
              type="button"
              onClick={() => handleLinkClick('command')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5B477] ${
                currentView === 'command' ? 'text-[#D5B477]' : 'hover:text-[#F4F0E8]'
              }`}
            >
              Command Center
            </button>
          )}
          {hasCompletedPlan && (
            <button
              type="button"
              onClick={() => handleLinkClick('dashboard')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5B477] ${
                currentView === 'dashboard' ? 'text-[#D5B477]' : 'hover:text-[#F4F0E8]'
              }`}
            >
              Event Plan
            </button>
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('studio')}
            className="hidden sm:inline-flex items-center justify-center rounded-sm bg-[#D5B477] px-5 py-2.5 text-sm font-medium text-[#121212] hover:bg-[#E2C58E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F0E8]"
          >
            {currentView === 'landing' ? 'Create an Event' : 'New Event'}
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex md:hidden items-center justify-center p-2 text-[#F4F0E8] hover:text-[#D5B477] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#262421] bg-[#161513] px-6 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm">
            <button
              type="button"
              onClick={() => handleLinkClick('landing', 'agents')}
              className="py-2 text-left text-[#A9A39A] hover:text-[#F4F0E8] cursor-pointer"
            >
              The Agents
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('landing', 'workflow')}
              className="py-2 text-left text-[#A9A39A] hover:text-[#F4F0E8] cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('studio')}
              className="py-2 text-left text-[#A9A39A] hover:text-[#F4F0E8] cursor-pointer"
            >
              Event Studio
            </button>
            {hasSession && (
              <button
                type="button"
                onClick={() => handleLinkClick('command')}
                className="py-2 text-left text-[#A9A39A] hover:text-[#F4F0E8] cursor-pointer"
              >
                Command Center
              </button>
            )}
            {hasCompletedPlan && (
              <button
                type="button"
                onClick={() => handleLinkClick('dashboard')}
                className="py-2 text-left text-[#A9A39A] hover:text-[#F4F0E8] cursor-pointer"
              >
                Event Plan
              </button>
            )}
            <button
              type="button"
              onClick={() => handleLinkClick('studio')}
              className="mt-2 inline-flex items-center justify-center rounded-sm bg-[#D5B477] px-4 py-2.5 text-sm font-medium text-[#121212] cursor-pointer"
            >
              Create an Event
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
