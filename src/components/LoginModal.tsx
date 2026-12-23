import { useState, useEffect } from 'react';
import { X, UserCheck } from 'lucide-react';
import { APP_COPY } from '../data/content';

interface LoginModalProps {
  isOpen: boolean;
  initialName: string;
  onClose: () => void;
  onSaveName: (name: string) => void;
}

export function LoginModal({ isOpen, initialName, onClose, onSaveName }: LoginModalProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
      setError('');
    }
  }, [isOpen, initialName]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('გთხოვთ, შეიყვანოთ სახელი');
      return;
    }
    onSaveName(trimmed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={onClose}
    >
      <div
        className="card-2d fade-slide-in w-full max-w-md rounded-2xl p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="login-modal-title" className="text-2xl font-extrabold text-[#14532d]">
              {APP_COPY.loginBtn}
            </h2>
            <p className="mt-1 text-sm text-[#436153]">
              შეიყვანეთ მხოლოდ სახელი — შეინახება ამ ბრაუზერში
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="დახურვა"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#dce8d8] text-[#436153] transition-colors hover:border-[#f97316] hover:text-[#ea580c]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="player-name-input" className="mb-2 block text-sm font-bold text-[#162920]">
              თქვენი სახელი
            </label>
            <input
              id="player-name-input"
              type="text"
              autoFocus
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="მაგალითად: ნია"
              className="w-full rounded-xl border-2 border-[#cfe0cb] bg-[#f7faf4] px-4 py-3 text-base font-medium text-[#162920] outline-none transition-colors focus:border-[#16a34a] focus:bg-white"
            />
            {error && <p className="mt-2 text-sm font-semibold text-[#dc2626]">{error}</p>}
          </div>

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="btn-2d-white rounded-xl px-5 py-3 text-sm font-bold whitespace-nowrap"
            >
              გაუქმება
            </button>
            <button
              type="submit"
              className="btn-2d-green flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold whitespace-nowrap"
            >
              <UserCheck className="h-4 w-4" />
              <span>შენახვა</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
