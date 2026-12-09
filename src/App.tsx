import { useCallback, useEffect, useRef, useState } from 'react';
import { CommandCenter } from './components/CommandCenter';
import { EventDashboard } from './components/EventDashboard';
import { EventStudio, getDemoEventInput } from './components/EventStudio';
import { LandingPage } from './components/LandingPage';
import { LanguageBar } from './components/LanguageBar';
import { Navbar, type AppView } from './components/Navbar';
import type {
  EventInput,
  ExplanationLanguage,
  OrchestrationSession,
  StreamEvent,
} from './types/aivora';

const LANGUAGE_STORAGE_KEY = 'aivora_display_language';

function getInitialLanguage(): ExplanationLanguage {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'en' || saved === 'te' || saved === 'hi') {
      return saved;
    }
  } catch {
    // Ignore storage read error
  }
  return 'en';
}

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>('landing');
  const [language, setLanguage] = useState<ExplanationLanguage>(getInitialLanguage);
  const [draftInput, setDraftInput] = useState<EventInput | null>(null);
  const [session, setSession] = useState<OrchestrationSession | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [studioError, setStudioError] = useState<string | null>(null);

  const eventSourceRef = useRef<EventSource | null>(null);

  const handleChangeLanguage = (nextLang: ExplanationLanguage) => {
    setLanguage(nextLang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage write error
    }
  };

  const closeStream = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => closeStream();
  }, [closeStream]);

  const subscribeToSessionStream = useCallback(
    (sessionId: string) => {
      closeStream();
      const source = new EventSource(`/api/sessions/${sessionId}/stream`);
      eventSourceRef.current = source;

      source.onmessage = (evt) => {
        try {
          const payload = JSON.parse(evt.data) as StreamEvent;
          if (payload.session) {
            setSession(payload.session);
          }
          if (payload.type === 'complete' || payload.type === 'error') {
            source.close();
            if (eventSourceRef.current === source) {
              eventSourceRef.current = null;
            }
          }
        } catch {
          // Ignore malformed keepalive frames
        }
      };

      source.onerror = () => {
        if (source.readyState === EventSource.CLOSED) {
          if (eventSourceRef.current === source) {
            eventSourceRef.current = null;
          }
        }
      };
    },
    [closeStream]
  );

  const handleCreateSession = async (input: EventInput) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setStudioError(null);
    setDraftInput(input);

    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = (await res.json()) as {
        sessionId?: string;
        session?: OrchestrationSession;
        error?: string;
      };

      if (!res.ok || !data.sessionId || !data.session) {
        throw new Error(data.error || 'Failed to start planning session.');
      }

      setSession(data.session);
      setCurrentView('command');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      subscribeToSessionStream(data.sessionId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach AIVORA backend.';
      setStudioError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenSavedSession = async (sessionId: string) => {
    setStudioError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}`);
      const data = (await res.json()) as { session?: OrchestrationSession; error?: string };
      if (!res.ok || !data.session) {
        throw new Error(data.error || 'Could not load saved event session.');
      }
      setSession(data.session);
      const isComplete = Boolean(
        data.session.status === 'completed' &&
          data.session.masterOutput &&
          data.session.budgetPlan &&
          data.session.foodPlan &&
          data.session.venuePlan &&
          data.session.validationReport
      );
      if (isComplete) {
        setCurrentView('dashboard');
      } else {
        setCurrentView('command');
        if (data.session.status === 'running' || data.session.status === 'idle') {
          subscribeToSessionStream(data.session.sessionId);
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Could not load saved session.');
    }
  };

  const handleRetryAgent = async () => {
    if (!session || isRetrying) return;
    setIsRetrying(true);
    try {
      const res = await fetch(`/api/sessions/${session.sessionId}/retry`, {
        method: 'POST',
      });
      const data = (await res.json()) as {
        session?: OrchestrationSession;
        error?: string;
      };
      if (data.session) {
        setSession(data.session);
      }
      if (!res.ok) {
        throw new Error(data.error || 'Retry request failed.');
      }
      subscribeToSessionStream(session.sessionId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Retry failed.';
      setSession((prev) =>
        prev
          ? {
              ...prev,
              status: 'failed',
              error: {
                agent: prev.error?.agent ?? 'SYSTEM',
                message,
                retryable: true,
              },
            }
          : prev
      );
    } finally {
      setIsRetrying(false);
    }
  };

  const handleRegenerateSession = async (params: {
    budget?: number;
    attendees?: number;
    specialRequirements?: string;
  }) => {
    if (!session) return;
    const res = await fetch(`/api/sessions/${session.sessionId}/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as { session?: OrchestrationSession; error?: string };
    if (!res.ok || !data.session) {
      throw new Error(data.error || 'Failed to regenerate plan.');
    }
    setSession(data.session);
    setCurrentView('command');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    subscribeToSessionStream(data.session.sessionId);
  };

  const handleNavigate = (view: AppView) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartPlanning = () => {
    setStudioError(null);
    handleNavigate('studio');
  };

  const handleLoadDemo = () => {
    setDraftInput(getDemoEventInput());
    setStudioError(null);
    handleNavigate('studio');
  };

  const handleRestartPlanning = () => {
    closeStream();
    setSession(null);
    setDraftInput(null);
    setStudioError(null);
    handleNavigate('studio');
  };

  const hasCompletedPlan = Boolean(
    session?.status === 'completed' &&
      session.masterOutput &&
      session.budgetPlan &&
      session.foodPlan &&
      session.venuePlan &&
      session.validationReport
  );

  return (
    <div className="min-h-screen bg-[#121212] text-[#F4F0E8] flex flex-col">
      <Navbar
        currentView={currentView}
        onNavigate={handleNavigate}
        hasSession={Boolean(session)}
        hasCompletedPlan={hasCompletedPlan}
      />

      <LanguageBar language={language} onChange={handleChangeLanguage} />

      <main className="flex-1">
        {currentView === 'landing' && (
          <LandingPage
            language={language}
            onStartPlanning={handleStartPlanning}
            onLoadDemo={handleLoadDemo}
          />
        )}

        {currentView === 'studio' && (
          <EventStudio
            key={draftInput ? JSON.stringify(draftInput) : 'fresh'}
            language={language}
            onChangeLanguage={handleChangeLanguage}
            initialInput={draftInput}
            isSubmitting={isSubmitting}
            serverError={studioError}
            onSubmit={handleCreateSession}
            onOpenSavedSession={handleOpenSavedSession}
          />
        )}

        {currentView === 'command' && session && (
          <CommandCenter
            session={session}
            language={language}
            onRetry={handleRetryAgent}
            onEditDetails={() => {
              setDraftInput(session.input);
              handleNavigate('studio');
            }}
            onOpenDashboard={() => handleNavigate('dashboard')}
            isRetrying={isRetrying}
          />
        )}

        {currentView === 'dashboard' && session && (
          <EventDashboard
            session={session}
            language={language}
            onUpdateSession={setSession}
            onRegenerateSession={handleRegenerateSession}
            onInspectCommandCenter={() => handleNavigate('command')}
            onRestartPlanning={handleRestartPlanning}
          />
        )}
      </main>
    </div>
  );
}
