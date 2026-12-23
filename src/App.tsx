import { useEffect, useState } from 'react';
import { AppView, GameProgress, UserProfile } from './types';
import { APP_COPY } from './data/content';
import { loadGameProgress, loadUser, saveGameProgress, saveUser } from './utils/storage';
import { sfxClick } from './utils/audio';
import { SlidesView } from './components/SlidesView';
import { WebsiteView } from './components/WebsiteView';
import { GameView } from './components/GameView';
import { LoginModal } from './components/LoginModal';

export default function App() {
  const [view, setView] = useState<AppView>('slides');
  const [user, setUser] = useState<UserProfile | null>(() => loadUser());
  const [progress, setProgress] = useState<GameProgress>(() => loadGameProgress());
  const [loginOpen, setLoginOpen] = useState(false);

  useEffect(() => {
    saveGameProgress(progress);
  }, [progress]);

  const switchView = (next: AppView) => {
    sfxClick();
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveName = (name: string) => {
    const profile: UserProfile = { name, isGuest: false };
    setUser(profile);
    saveUser(profile);
  };

  const handleGuestLogin = () => {
    sfxClick();
    const profile: UserProfile = { name: 'სტუმარი', isGuest: true };
    setUser(profile);
    saveUser(profile);
  };

  const handleLogout = () => {
    sfxClick();
    setUser(null);
    saveUser(null);
  };

  const handleUpdateProgress = (next: GameProgress) => {
    setProgress(next);
    saveGameProgress(next);
  };

  const navItems: { id: AppView; label: string }[] = [
    { id: 'slides', label: 'სლაიდები' },
    { id: 'website', label: 'საიტი' },
    { id: 'game', label: 'თამაში' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#f7faf4] text-[#162920]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b-2 border-[#dce8d8] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand wordmark only */}
          <button
            type="button"
            onClick={() => switchView('slides')}
            className="text-2xl font-extrabold tracking-tight text-[#14532d] whitespace-nowrap shrink-0"
          >
            {APP_COPY.brand}
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden items-center gap-8 md:flex" aria-label="მთავარი ნავიგაცია">
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchView(item.id)}
                  className={`border-b-2 py-1 text-base font-bold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#f97316] text-[#ea580c]'
                      : 'border-transparent text-[#385446] hover:border-[#16a34a] hover:text-[#14532d]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                sfxClick();
                setLoginOpen(true);
              }}
              className="btn-2d-orange max-w-[160px] truncate rounded-xl px-4 py-2 text-sm font-extrabold whitespace-nowrap shrink-0"
            >
              {user && !user.isGuest ? user.name : APP_COPY.loginBtn}
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row */}
        <nav
          className="flex items-center justify-around border-t border-[#e6efe2] bg-white px-2 py-1.5 md:hidden"
          aria-label="მობილური ნავიგაცია"
        >
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchView(item.id)}
                className={`rounded-lg px-4 py-1.5 text-sm font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#fff7ed] text-[#ea580c]'
                    : 'text-[#385446]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        {view === 'slides' && (
          <SlidesView onOpenWebsite={() => switchView('website')} />
        )}
        {view === 'website' && (
          <WebsiteView
            user={user}
            onOpenLogin={() => setLoginOpen(true)}
            onGuestLogin={handleGuestLogin}
            onLogout={handleLogout}
            onStartGame={() => switchView('game')}
            onOpenSlides={() => switchView('slides')}
          />
        )}
        {view === 'game' && (
          <GameView
            progress={progress}
            onUpdateProgress={handleUpdateProgress}
            onGoWebsite={() => switchView('website')}
            onGoSlides={() => switchView('slides')}
          />
        )}
      </main>

      {/* Minimal Quiet Footer */}
      <footer className="mt-8 border-t-2 border-[#dce8d8] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-sm text-[#436153] sm:flex-row sm:px-6 sm:text-left">
          <p className="font-bold text-[#14532d]">
            {APP_COPY.brand} — {APP_COPY.slogan}
          </p>
          <p>{APP_COPY.grant}</p>
        </div>
      </footer>

      <LoginModal
        isOpen={loginOpen}
        initialName={user && !user.isGuest ? user.name : ''}
        onClose={() => setLoginOpen(false)}
        onSaveName={handleSaveName}
      />
    </div>
  );
}
