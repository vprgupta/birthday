import { useEffect, useState } from 'react';
import { Cake, Sparkles, X } from 'lucide-react';
import { BIRTHDAY_CONFIG } from '../config/birthdayConfig';

interface SurpriseEnvelopeModalProps {
  onClose: () => void;
  onOpened: () => void;
  onBirthdayCelebrate?: () => void;
}

export function SurpriseEnvelopeModal({
  onClose,
  onOpened,
  onBirthdayCelebrate,
}: SurpriseEnvelopeModalProps) {
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleOpen = () => {
    if (opened) return;
    setOpened(true);
    onOpened();
    onBirthdayCelebrate?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="envelope-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1318]/88 p-4 sm:p-6"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col items-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close birthday surprise"
          className="mb-4 flex h-10 w-10 items-center justify-center self-end rounded-full border border-[#DFC07F]/35 bg-[#2F232B] text-[#FAF3E8] transition-colors hover:bg-[#41303B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC07F]"
        >
          <X className="h-5 w-5" />
        </button>

        {!opened ? (
          <button
            type="button"
            onClick={handleOpen}
            className="group relative flex h-64 w-full max-w-md flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#DFC07F]/65 bg-[#F6EBDC] px-6 shadow-[0_24px_70px_rgba(0,0,0,0.65)] transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC07F]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 400 260"
              className="pointer-events-none absolute inset-0 h-full w-full"
              preserveAspectRatio="none"
            >
              <polygon points="0,0 400,0 200,145" fill="#EAD8BF" />
              <polyline
                points="0,0 200,145 400,0"
                fill="none"
                stroke="#B98B38"
                strokeOpacity="0.72"
                strokeWidth="2"
              />
              <polyline
                points="0,260 155,130"
                fill="none"
                stroke="#B98B38"
                strokeOpacity="0.34"
                strokeWidth="1.5"
              />
              <polyline
                points="400,260 245,130"
                fill="none"
                stroke="#B98B38"
                strokeOpacity="0.34"
                strokeWidth="1.5"
              />
            </svg>

            <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#FFF4D6] bg-[#C99B48] text-[#FFFDF8] shadow-[0_8px_22px_rgba(44,24,28,0.34)] transition-transform duration-200 group-hover:scale-105">
              <Cake className="h-7 w-7" />
            </div>

            <span
              id="envelope-modal-title"
              className="relative z-10 mt-6 font-display text-lg font-medium text-[#3D2830]"
            >
              Special Birthday Surprise for {BIRTHDAY_CONFIG.recipientName}
            </span>
            <span className="relative z-10 mt-1 text-xs font-medium text-[#8C6126]">
              Tap the seal to open
            </span>
          </button>
        ) : (
          <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-[#DFC07F]/65 bg-[#FAF4EB] text-[#322329] shadow-[0_30px_80px_rgba(0,0,0,0.7)] animate-letter-slide">
            <div className="h-1.5 w-full bg-[#D8B268]" />

            <div className="max-h-[75vh] overflow-y-auto px-7 py-8 sm:px-9 sm:py-9">
              <div className="flex flex-col gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#9A6E31]">
                    {BIRTHDAY_CONFIG.birthdaySurpriseKicker}
                  </p>
                  <h2
                    id="envelope-modal-title"
                    className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#3A262E] [text-wrap:balance]"
                  >
                    {BIRTHDAY_CONFIG.birthdaySurpriseTitle}
                  </h2>
                </div>

                <div className="h-px w-14 bg-[#CFA24E]" />

                <div className="flex flex-col gap-3.5 text-[15px] leading-relaxed text-[#4D3B42]">
                  {BIRTHDAY_CONFIG.birthdaySurpriseBody.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>

                <div className="mt-1 border-t border-[#3A262E]/10 pt-4">
                  <p className="text-xs font-semibold tracking-wide text-[#8C6126]">
                    Birthday Wishes for Your Year Ahead
                  </p>
                  <ol className="mt-2.5 flex flex-col divide-y divide-[#3A262E]/10 text-sm text-[#4D3B42]">
                    {BIRTHDAY_CONFIG.birthdaySurpriseBlessings.map((blessing, idx) => (
                      <li key={idx} className="flex items-baseline gap-3 py-2">
                        <span className="font-display text-xs font-semibold tabular-nums text-[#9A6E31]">
                          0{idx + 1}.
                        </span>
                        <span>{blessing}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <p className="mt-1 font-script text-3xl text-[#A85D69]">
                  {BIRTHDAY_CONFIG.birthdaySurpriseClosing}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-end gap-2.5">
                  {onBirthdayCelebrate && (
                    <button
                      type="button"
                      onClick={onBirthdayCelebrate}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#D8B268] px-4 text-xs font-semibold text-[#2A1F24] whitespace-nowrap shrink-0 transition-colors hover:bg-[#E5C480] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98B38]"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Send Birthday Sparkles</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex h-10 items-center rounded-xl bg-[#3A2C35] px-5 text-xs font-medium text-[#FAF3E8] whitespace-nowrap shrink-0 transition-colors hover:bg-[#4D3B46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC07F]"
                  >
                    Back to celebration
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
