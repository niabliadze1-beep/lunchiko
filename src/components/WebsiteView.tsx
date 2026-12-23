import {
  LogIn,
  UserRound,
  Gamepad2,
  Clock,
  ShoppingBag,
  Sparkles,
  LogOut,
  ArrowRight,
  Wallet,
} from 'lucide-react';
import { APP_COPY, ASSETS } from '../data/content';
import { UserProfile } from '../types';
import { useHeroSprite } from '../utils/heroSprite';

interface WebsiteViewProps {
  user: UserProfile | null;
  onOpenLogin: () => void;
  onGuestLogin: () => void;
  onLogout: () => void;
  onStartGame: () => void;
  onOpenSlides: () => void;
}

export function WebsiteView({
  user,
  onOpenLogin,
  onGuestLogin,
  onLogout,
  onStartGame,
  onOpenSlides,
}: WebsiteViewProps) {
  const sprite = useHeroSprite();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8">
      {/* Hero Banner with Uploaded Campus Background and Character */}
      <section className="card-2d relative overflow-hidden rounded-3xl">
        <img
          src={ASSETS.background}
          alt="ლანჩიკოს კამპუსის ეზო და კაფე"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#113624]/92 via-[#113624]/76 to-[#113624]/26" />

        <div className="relative z-10 grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:p-12">
          <div className="lg:col-span-7">
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {APP_COPY.brand}
            </h1>
            <p className="mt-3 text-xl font-bold text-[#fed7aa] sm:text-2xl">
              {APP_COPY.slogan}
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#f0fdf4] sm:text-lg">
              {APP_COPY.product}
            </p>

            {/* Saved User Greeting */}
            {user && (
              <div className="mt-5 inline-flex items-center gap-3 rounded-xl border border-white/25 bg-white/15 px-4 py-2 text-sm font-bold text-white backdrop-blur-xs">
                <span>
                  {user.isGuest ? 'შესული ხართ როგორც სტუმარი' : `გამარჯობა, ${user.name}!`}
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex items-center gap-1 text-[#fed7aa] hover:underline"
                >
                  <LogOut className="h-4 w-4" />
                  <span>გასვლა</span>
                </button>
              </div>
            )}

            {/* Required Action Buttons */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartGame}
                className="btn-2d-orange flex items-center gap-2 rounded-xl px-7 py-3.5 text-base font-extrabold whitespace-nowrap"
              >
                <Gamepad2 className="h-5 w-5" />
                <span>{APP_COPY.startGameBtn}</span>
              </button>

              <button
                type="button"
                onClick={onOpenLogin}
                className="btn-2d-green flex items-center gap-2 rounded-xl px-6 py-3.5 text-base font-bold whitespace-nowrap"
              >
                <LogIn className="h-5 w-5" />
                <span>{APP_COPY.loginBtn}</span>
              </button>

              <button
                type="button"
                onClick={onGuestLogin}
                className="btn-2d-white flex items-center gap-2 rounded-xl px-6 py-3.5 text-base font-bold whitespace-nowrap"
              >
                <UserRound className="h-5 w-5" />
                <span>{APP_COPY.guestBtn}</span>
              </button>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <img
              src={sprite.dataUrl || ASSETS.character}
              alt="ლანჩიკოს მთავარი გმირი"
              referrerPolicy="no-referrer"
              className="hero-float h-64 w-auto object-contain drop-shadow-[0_16px_24px_rgba(0,0,0,0.38)] sm:h-80 lg:h-[380px]"
            />
          </div>
        </div>
      </section>

      {/* Problem & Product Cards */}
      <section className="grid gap-6 md:grid-cols-2">
        <article className="card-2d flex flex-col justify-between rounded-3xl p-6 sm:p-8">
          <div>
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff7ed] text-[#ea580c]">
              <Clock className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-[#ea580c]">{APP_COPY.problemLabel}</p>
            <h2 className="mt-2 text-2xl leading-snug font-extrabold text-[#162920] sm:text-3xl">
              {APP_COPY.problem}
            </h2>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-[#436153] sm:text-base">
            სტუდენტური შესვენება მოკლეა — რიგში დგომა და მაღალი ფასები ხელს უშლის ჯანსაღ კვებას.
          </p>
        </article>

        <article className="card-2d flex flex-col justify-between rounded-3xl p-6 sm:p-8">
          <div>
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ecfdf5] text-[#15803d]">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-[#15803d]">{APP_COPY.productLabel}</p>
            <h2 className="mt-2 text-2xl leading-snug font-extrabold text-[#162920] sm:text-3xl">
              {APP_COPY.product}
            </h2>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-[#436153] sm:text-base">
            მარტივი 3-ნაბიჯიანი შეკვეთა ახლომდებარე კაფეებიდან მიტანის საფასურის გარეშე.
          </p>
        </article>
      </section>

      {/* Grant Banner & 3 Steps */}
      <section className="card-2d overflow-hidden rounded-3xl bg-[#14532d] p-6 text-white sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#bbf7d0]">
              <Wallet className="h-4 w-4" />
              <span>დაფინანსების მიზანი</span>
            </div>
            <h2 className="text-2xl font-extrabold text-white sm:text-4xl">
              {APP_COPY.grant}
            </h2>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-[#dcfce7] sm:text-base">
              <span>1. აპი — 1000 ₾</span>
              <span aria-hidden="true">·</span>
              <span>2. კაფეების ჩართვა — 800 ₾</span>
              <span aria-hidden="true">·</span>
              <span>3. მარკეტინგი — 1200 ₾</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartGame}
              className="btn-2d-orange flex items-center gap-2 rounded-xl px-7 py-3.5 text-base font-extrabold whitespace-nowrap"
            >
              <Sparkles className="h-5 w-5" />
              <span>{APP_COPY.startGameBtn}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSlides}
              className="flex items-center gap-2 rounded-xl border-2 border-white/30 bg-white/10 px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
            >
              <span>პრეზენტაცია</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
