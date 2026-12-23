import { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Upload,
  Trash2,
  ArrowRight,
  Clock,
  ShoppingBag,
  Sparkles,
  GitBranch,
  Layers,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { APP_COPY, ASSETS, SLIDES_COPY } from '../data/content';
import { useHeroSprite } from '../utils/heroSprite';
import { loadPrompt, savePrompt, loadSlideImage, saveSlideImage } from '../utils/storage';
import { sfxClick } from '../utils/audio';

interface SlidesViewProps {
  onOpenWebsite: () => void;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 960;
        const scale = Math.min(1, maxW / Math.max(img.width, 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function SlidesView({ onOpenWebsite }: SlidesViewProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [promptText, setPromptText] = useState<string>(() => loadPrompt());
  const [promptSavedHint, setPromptSavedHint] = useState(false);
  const [beforeImg, setBeforeImg] = useState<string | null>(() => loadSlideImage('before'));
  const [afterImg, setAfterImg] = useState<string | null>(() => loadSlideImage('after'));
  const [uploadNote, setUploadNote] = useState('');

  const beforeInputRef = useRef<HTMLInputElement>(null);
  const afterInputRef = useRef<HTMLInputElement>(null);
  const sprite = useHeroSprite();

  const totalSlides = SLIDES_COPY.length;
  const isFirst = slideIndex === 0;
  const isLast = slideIndex === totalSlides - 1;

  const goPrev = () => {
    if (isFirst) return;
    sfxClick();
    setSlideIndex((prev) => prev - 1);
  };

  const goNext = () => {
    if (isLast) return;
    sfxClick();
    setSlideIndex((prev) => prev + 1);
  };

  const handlePromptChange = (val: string) => {
    setPromptText(val);
    savePrompt(val);
    setPromptSavedHint(true);
  };

  const handleResetPrompt = () => {
    const def = SLIDES_COPY[2].defaultPrompt;
    setPromptText(def);
    savePrompt(def);
    setPromptSavedHint(true);
  };

  const handleImageUpload = async (slot: 'before' | 'after', file: File | undefined) => {
    if (!file) return;
    setUploadNote('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const persisted = saveSlideImage(slot, dataUrl);
      if (slot === 'before') setBeforeImg(dataUrl);
      else setAfterImg(dataUrl);
      if (!persisted) {
        setUploadNote('სურათი ჩაიტვირთა, მაგრამ ბრაუზერის მეხსიერება სავსეა შესანახად.');
      }
    } catch {
      setUploadNote('სურათის ჩატვირთვა ვერ მოხერხდა. სცადეთ სხვა ფაილი.');
    }
  };

  const handleRemoveImage = (slot: 'before' | 'after') => {
    saveSlideImage(slot, null);
    if (slot === 'before') setBeforeImg(null);
    else setAfterImg(null);
    setUploadNote('');
  };

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Slide Step Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#436153]">
          <span>პრეზენტაცია</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums text-[#14532d]">
            სლაიდი {slideIndex + 1} / {totalSlides}
          </span>
        </div>

        <div className="flex items-center gap-2" role="tablist" aria-label="სლაიდების გადამრთველი">
          {SLIDES_COPY.map((slide, idx) => {
            const active = idx === slideIndex;
            return (
              <button
                key={slide.number}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  sfxClick();
                  setSlideIndex(idx);
                }}
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-extrabold tabular-nums transition-all ${
                  active
                    ? 'bg-[#f97316] text-white shadow-[0_3px_0_#c2410c]'
                    : 'border-2 border-[#d7e4d3] bg-white text-[#14532d] hover:border-[#16a34a]'
                }`}
              >
                {slide.number}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Slide Stage */}
      <div
        key={slideIndex}
        className="card-2d fade-slide-in relative overflow-hidden rounded-3xl bg-white"
      >
        {slideIndex === 0 && (
          <div className="relative min-h-[430px] overflow-hidden sm:min-h-[470px]">
            <img
              src={ASSETS.background}
              alt="უნივერსიტეტის ეზო და ლანჩიკოს კაფე"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#143d29]/90 via-[#143d29]/72 to-[#143d29]/28" />

            <div className="relative z-10 grid h-full min-h-[430px] items-center gap-6 p-6 sm:min-h-[470px] sm:p-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="mb-3 text-sm font-bold text-[#fed7aa]">
                  სლაიდი 1 · {APP_COPY.brand}
                </p>
                <h1 className="max-w-2xl text-2xl leading-snug font-extrabold text-white [text-wrap:balance] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.18]">
                  {SLIDES_COPY[0].title}
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-[#f0fdf4] sm:text-lg">
                  {SLIDES_COPY[0].subtitle}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={goNext}
                    className="btn-2d-orange flex items-center gap-2 rounded-xl px-6 py-3.5 text-base font-bold whitespace-nowrap"
                  >
                    <span>შემდეგი სლაიდი</span>
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenWebsite}
                    className="btn-2d-white rounded-xl px-5 py-3.5 text-base font-bold whitespace-nowrap"
                  >
                    {APP_COPY.openSiteBtn}
                  </button>
                </div>
              </div>

              <div className="flex justify-center lg:col-span-5 lg:justify-end">
                <img
                  src={sprite.dataUrl || ASSETS.character}
                  alt="ლანჩიკოს გმირი"
                  referrerPolicy="no-referrer"
                  className="hero-float h-64 w-auto object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.35)] sm:h-80 lg:h-[360px]"
                />
              </div>
            </div>
          </div>
        )}

        {slideIndex === 1 && (
          <div className="grid min-h-[430px] items-stretch gap-8 p-6 sm:min-h-[470px] sm:p-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="mb-3 text-sm font-bold text-[#ea580c]">
                სლაიდი 2 · კვლევა და დაკვირვება
              </p>
              <h2 className="text-2xl leading-snug font-extrabold text-[#14532d] [text-wrap:balance] sm:text-4xl lg:leading-[1.2]">
                {SLIDES_COPY[1].title}
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#385446] sm:text-lg">
                {SLIDES_COPY[1].subtitle}
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border-2 border-[#fed7aa] bg-[#fff7ed] p-5">
                  <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-[#f97316] text-white">
                    <Clock className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-extrabold text-[#9a3412]">გრძელი რიგები</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#7c2d12]">
                    მოკლე შესვენებაზე სტუდენტს რიგში დგომის დრო არ რჩება.
                  </p>
                </div>

                <div className="rounded-2xl border-2 border-[#bbf7d0] bg-[#ecfdf5] p-5">
                  <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-[#16a34a] text-white">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-extrabold text-[#14532d]">მაღალი ფასები</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#166534]">
                    ჯანსაღი საკვების პოვნა ხელმისაწვდომ სტუდენტურ ფასად რთულია.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative flex flex-col items-center justify-end overflow-hidden rounded-2xl border-2 border-[#dce8d8] bg-[#eaf4e6] p-4 lg:col-span-5">
              <img
                src={ASSETS.background}
                alt="კამპუსის ეზოს ილუსტრაცია"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#f7faf4] via-transparent to-transparent" />
              <img
                src={sprite.dataUrl || ASSETS.character}
                alt="ლანჩიკოს სტუდენტი"
                referrerPolicy="no-referrer"
                className="relative z-10 h-64 w-auto object-contain drop-shadow-[0_12px_18px_rgba(20,83,45,0.22)] sm:h-72 lg:h-80"
              />
            </div>
          </div>
        )}

        {slideIndex === 2 && (
          <div className="grid min-h-[430px] items-stretch gap-8 p-6 sm:min-h-[470px] sm:p-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between gap-6 lg:col-span-5">
              <div>
                <p className="mb-3 text-sm font-bold text-[#16a34a]">
                  სლაიდი 3 · შექმნის პროცესი
                </p>
                <h2 className="text-2xl leading-snug font-extrabold text-[#14532d] [text-wrap:balance] sm:text-3xl">
                  {SLIDES_COPY[2].title}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[#385446]">
                  {SLIDES_COPY[2].subtitle}
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-4 rounded-2xl border-2 border-[#dce8d8] bg-[#f7faf4] p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f97316] text-white">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-[#162920]">Gemini</p>
                    <p className="text-sm text-[#436153]">იდეის ფორმულირება და სტრუქტურა</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border-2 border-[#dce8d8] bg-[#f7faf4] p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#16a34a] text-white">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-[#162920]">AI Studio</p>
                    <p className="text-sm text-[#436153]">პროტოტიპის და 7-დონიანი თამაშის აწყობა</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border-2 border-[#dce8d8] bg-[#f7faf4] p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#14532d] text-white">
                    <GitBranch className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-[#162920]">GitHub</p>
                    <p className="text-sm text-[#436153]">კოდის შენახვა და გაუმჯობესების ისტორია</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border-2 border-[#fed7aa] bg-[#fffaf5] p-5 sm:p-6 lg:col-span-7">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="best-prompt-textarea"
                  className="text-lg font-extrabold text-[#9a3412]"
                >
                  {SLIDES_COPY[2].promptBoxLabel}
                </label>
                <button
                  type="button"
                  onClick={handleResetPrompt}
                  className="flex items-center gap-1.5 rounded-lg border border-[#fdba74] bg-white px-3 py-1.5 text-xs font-bold text-[#c2410c] transition-colors hover:bg-[#ffedd5]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>საწყისის აღდგენა</span>
                </button>
              </div>

              <textarea
                id="best-prompt-textarea"
                value={promptText}
                onChange={(e) => handlePromptChange(e.target.value)}
                rows={8}
                placeholder="ჩაწერეთ თქვენი საუკეთესო პრომპტი..."
                className="min-h-[220px] w-full flex-1 resize-y rounded-xl border-2 border-[#fdba74] bg-white p-4 text-base leading-relaxed font-medium text-[#162920] outline-none transition-colors focus:border-[#ea580c]"
              />

              <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-[#7c2d12]">ტექსტი შეგიძლიათ თავისუფლად შეცვალოთ</span>
                {promptSavedHint && (
                  <span className="flex items-center gap-1 font-bold text-[#15803d]">
                    <CheckCircle2 className="h-4 w-4" />
                    შენახულია
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {slideIndex === 3 && (
          <div className="flex min-h-[430px] flex-col justify-between gap-6 p-6 sm:min-h-[470px] sm:p-10">
            <div>
              <p className="mb-2 text-sm font-bold text-[#16a34a]">
                სლაიდი 4 · შედარება
              </p>
              <h2 className="text-2xl leading-snug font-extrabold text-[#14532d] sm:text-4xl">
                {SLIDES_COPY[3].title}
              </h2>
              <p className="mt-2 text-base text-[#385446]">{SLIDES_COPY[3].subtitle}</p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {/* Before Upload Box */}
              <div className="flex flex-col rounded-2xl border-2 border-[#fed7aa] bg-[#fff7ed] p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-lg font-extrabold text-[#9a3412]">მანამდე</span>
                  {beforeImg && (
                    <button
                      type="button"
                      onClick={() => handleRemoveImage('before')}
                      className="flex items-center gap-1 text-xs font-bold text-[#c2410c] hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>წაშლა</span>
                    </button>
                  )}
                </div>

                <input
                  ref={beforeInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleImageUpload('before', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                {beforeImg ? (
                  <div className="relative overflow-hidden rounded-xl border-2 border-[#fdba74] bg-white">
                    <img
                      src={beforeImg}
                      alt="მანამდე ატვირთული სურათი"
                      className="h-56 w-full object-contain sm:h-64"
                    />
                    <button
                      type="button"
                      onClick={() => beforeInputRef.current?.click()}
                      className="btn-2d-white mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
                    >
                      <Upload className="h-4 w-4" />
                      <span>სურათის შეცვლა</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => beforeInputRef.current?.click()}
                    className="flex h-60 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-[#f97316] bg-white/80 p-6 text-center transition-colors hover:bg-white"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#ffedd5] text-[#ea580c]">
                      <Upload className="h-6 w-6" />
                    </div>
                    <span className="text-base font-extrabold text-[#9a3412]">
                      ატვირთეთ „მანამდე“ სურათი
                    </span>
                    <span className="text-xs font-medium text-[#7c2d12]">
                      PNG, JPG ან WebP ფორმატი
                    </span>
                  </button>
                )}
              </div>

              {/* After Upload Box */}
              <div className="flex flex-col rounded-2xl border-2 border-[#bbf7d0] bg-[#ecfdf5] p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-lg font-extrabold text-[#14532d]">შემდეგ</span>
                  {afterImg && (
                    <button
                      type="button"
                      onClick={() => handleRemoveImage('after')}
                      className="flex items-center gap-1 text-xs font-bold text-[#15803d] hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>წაშლა</span>
                    </button>
                  )}
                </div>

                <input
                  ref={afterInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleImageUpload('after', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                {afterImg ? (
                  <div className="relative overflow-hidden rounded-xl border-2 border-[#86efac] bg-white">
                    <img
                      src={afterImg}
                      alt="შემდეგ ატვირთული სურათი"
                      className="h-56 w-full object-contain sm:h-64"
                    />
                    <button
                      type="button"
                      onClick={() => afterInputRef.current?.click()}
                      className="btn-2d-white mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
                    >
                      <Upload className="h-4 w-4" />
                      <span>სურათის შეცვლა</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => afterInputRef.current?.click()}
                    className="flex h-60 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-[#16a34a] bg-white/80 p-6 text-center transition-colors hover:bg-white"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#dcfce7] text-[#15803d]">
                      <Upload className="h-6 w-6" />
                    </div>
                    <span className="text-base font-extrabold text-[#14532d]">
                      ატვირთეთ „შემდეგ“ სურათი
                    </span>
                    <span className="text-xs font-medium text-[#166534]">
                      PNG, JPG ან WebP ფორმატი
                    </span>
                  </button>
                )}
              </div>
            </div>

            {uploadNote && (
              <p className="text-sm font-semibold text-[#c2410c]">{uploadNote}</p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenWebsite}
                className="btn-2d-green flex items-center gap-2 rounded-xl px-7 py-3.5 text-base font-extrabold whitespace-nowrap"
              >
                <span>{APP_COPY.openSiteBtn}</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Previous / Next Controls */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={goPrev}
          disabled={isFirst}
          className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold whitespace-nowrap sm:text-base ${
            isFirst
              ? 'cursor-not-allowed border-2 border-[#e2e8e0] bg-[#eef2ec] text-[#94a89d]'
              : 'btn-2d-white'
          }`}
        >
          <ChevronLeft className="h-5 w-5" />
          <span>წინა</span>
        </button>

        <div className="hidden items-center gap-2 sm:flex">
          {SLIDES_COPY.map((s, idx) => (
            <div
              key={s.number}
              className={`h-2.5 rounded-full transition-all ${
                idx === slideIndex ? 'w-10 bg-[#f97316]' : 'w-2.5 bg-[#cbd8c7]'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={isLast ? onOpenWebsite : goNext}
          className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold whitespace-nowrap sm:text-base ${
            isLast ? 'btn-2d-green' : 'btn-2d-orange'
          }`}
        >
          <span>{isLast ? APP_COPY.openSiteBtn : 'შემდეგი'}</span>
          {isLast ? <ArrowRight className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
        </button>
      </div>
    </section>
  );
}
