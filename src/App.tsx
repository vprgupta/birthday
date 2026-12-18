import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Sparkles, Square, Utensils, Wind } from 'lucide-react';
import { BirthdayAudioManager } from './audio/birthdayAudio';
import { CinemaDock } from './components/CinemaDock';
import { SurpriseEnvelopeModal } from './components/SurpriseEnvelopeModal';
import { BIRTHDAY_CONFIG, SceneAct } from './config/birthdayConfig';
import { BirthdayStage } from './scene/BirthdayStage';
import { BirthdayVideoExporter } from './utils/videoExporter';

const FULL_EXPORT_DURATION_SEC = 27.4;

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<BirthdayStage | null>(null);
  const audioRef = useRef<BirthdayAudioManager | null>(null);
  const exporterRef = useRef<BirthdayVideoExporter | null>(null);
  const wishTimerRef = useRef<number | null>(null);
  const exportTimersRef = useRef<number[]>([]);
  const exportCancelledRef = useRef(false);

  const [act, setAct] = useState<SceneAct>('intro');
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [volume, setVolume] = useState(0.72);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showEnvelope, setShowEnvelope] = useState(false);
  const [activeStarWish, setActiveStarWish] = useState<string | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportPhase, setExportPhase] = useState('');
  const [exportToast, setExportToast] = useState<string | null>(null);

  const clearWishTimer = useCallback(() => {
    if (wishTimerRef.current !== null) {
      window.clearTimeout(wishTimerRef.current);
      wishTimerRef.current = null;
    }
  }, []);

  const handleBlowOutCandles = useCallback(() => {
    audioRef.current?.unlock();
    if (stageRef.current) {
      stageRef.current.blowOutCandles();
    } else {
      audioRef.current?.playCandleBlowOut();
      setAct('cutCake');
    }
  }, []);

  const handleCutCake = useCallback(() => {
    audioRef.current?.unlock();
    if (stageRef.current) {
      stageRef.current.cutTheCake();
    } else {
      audioRef.current?.playCakeSlice();
      audioRef.current?.playApplauseBurst(3.2);
      setAct('wishMade');
      wishTimerRef.current = window.setTimeout(() => setAct('message'), 3400);
    }
  }, []);

  const handleUnwrap = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.unlock();
      audio.playGiftUnwrap();
      audio.startMusic('celebration');
      setMusicPlaying(true);
    }
    if (stageRef.current) {
      stageRef.current.unwrapGift();
    } else {
      setAct('cake');
    }
  }, []);

  const handleCelebrate = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playConfettiBurst();
    stageRef.current?.triggerConfettiCannon();
  }, []);

  const handleGoToMessage = useCallback(() => {
    clearWishTimer();
    if (stageRef.current) stageRef.current.goToMessageAct();
    else setAct('message');
  }, [clearWishTimer]);

  const handleGoToFinale = useCallback(() => {
    clearWishTimer();
    audioRef.current?.setMood('finale');
    if (stageRef.current) stageRef.current.goToFinaleAct();
    else setAct('finale');
  }, [clearWishTimer]);

  const handleReplay = useCallback(() => {
    clearWishTimer();
    setShowEnvelope(false);
    setActiveStarWish(null);
    audioRef.current?.setMood('gentle');
    if (stageRef.current) stageRef.current.replay();
    else setAct('intro');
  }, [clearWishTimer]);

  const handleToggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const playing = audio.toggleMusic();
    setMusicPlaying(playing);
  }, []);

  const handleVolumeChange = useCallback((val: number) => {
    setVolume(val);
    audioRef.current?.setVolume(val);
  }, []);

  const handleOpenSurprise = useCallback(() => {
    audioRef.current?.unlock();
    setShowEnvelope(true);
  }, []);

  const handleShareLink = useCallback(async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: `Happy Birthday, ${BIRTHDAY_CONFIG.recipientName}!`,
      text: `Open this interactive 3D birthday celebration for ${BIRTHDAY_CONFIG.recipientName}.`,
      url: shareUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setExportToast('Celebration link copied — ready to share!');
        return;
      }
    } catch {
      // Fallback below for restricted webviews
    }

    try {
      const input = document.createElement('textarea');
      input.value = shareUrl;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setExportToast('Celebration link copied — ready to share!');
    } catch {
      setExportToast('Copy the address bar URL to share this celebration.');
    }
  }, []);

  const clearExportTimers = useCallback(() => {
    exportTimersRef.current.forEach((id) => window.clearTimeout(id));
    exportTimersRef.current = [];
  }, []);

  const handleToggleRecord = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) {
      setExportToast('Video export requires the 3D scene.');
      return;
    }

    // Cancel active automated export cleanly
    if (isExporting || exporterRef.current?.isRecording()) {
      exportCancelledRef.current = true;
      clearExportTimers();
      stage.setFrameCaptureCallback(null);
      exporterRef.current?.dispose();
      exporterRef.current = null;
      setIsExporting(false);
      setExportProgress(0);
      setExportPhase('');
      setExportToast('Video export cancelled.');
      return;
    }

    const audio = audioRef.current;
    audio?.unlock();
    const audioStream = audio?.getRecordingStream() ?? null;
    clearWishTimer();
    clearExportTimers();
    setShowEnvelope(false);
    setActiveStarWish(null);
    exportCancelledRef.current = false;

    // Reset seamlessly to opening gift box and play full sequence automatically!
    stage.resetImmediate();
    audio?.setMood('gentle');
    audio?.startMusic('celebration');
    setMusicPlaying(true);

    const exporter = new BirthdayVideoExporter({
      recipientName: BIRTHDAY_CONFIG.recipientName,
      senderName: BIRTHDAY_CONFIG.senderName,
      audioStream,
      fps: 30,
      maxDurationSec: Math.ceil(FULL_EXPORT_DURATION_SEC) + 2,
      onTick: (sec) => {
        const pct = Math.min(99, Math.round((sec / FULL_EXPORT_DURATION_SEC) * 100));
        setExportProgress(pct);
      },
      onAutoStop: () => {
        stageRef.current?.setFrameCaptureCallback(null);
        setIsExporting(false);
      },
      onComplete: (fileName) => {
        stageRef.current?.setFrameCaptureCallback(null);
        setIsExporting(false);
        setExportProgress(100);
        setExportPhase('');
        if (!exportCancelledRef.current) {
          setExportToast(`Saved full video: ${fileName}`);
        }
      },
      onError: (msg) => {
        stageRef.current?.setFrameCaptureCallback(null);
        setIsExporting(false);
        setExportProgress(0);
        setExportPhase('');
        setExportToast(msg);
      },
    });

    exporter.setCaption(BIRTHDAY_CONFIG.mainGreetingLine, 'A little surprise for you…');

    const started = exporter.start(stage.getCanvas());
    if (!started) return;

    exporterRef.current = exporter;
    stage.setFrameCaptureCallback((canvas) => {
      exporter.captureFrame(canvas);
    });
    setIsExporting(true);
    setExportProgress(2);
    setExportPhase('Opening the gift');

    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(() => {
        if (!exportCancelledRef.current) fn();
      }, ms);
      exportTimersRef.current.push(id);
    };

    // Deterministic full celebration timeline rendered automatically into one video file!
    schedule(550, () => {
      setExportPhase('Unwrapping surprise');
      audio?.playGiftUnwrap();
      stage.unwrapGift();
    });

    schedule(3600, () => {
      setExportPhase('Celebrating with friends');
      exporter.setCaption(BIRTHDAY_CONFIG.wishPrompt, BIRTHDAY_CONFIG.signature);
    });

    schedule(6800, () => {
      setExportPhase('Blowing out candles');
      stage.blowOutCandles();
    });

    schedule(9400, () => {
      setExportPhase('Aarti cuts the cake');
      exporter.setCaption(BIRTHDAY_CONFIG.cutCakePrompt, 'Cutting the first slice…');
      stage.cutTheCake();
    });

    schedule(21000, () => {
      setExportPhase('Birthday greeting');
      clearWishTimer();
      exporter.setCaption(BIRTHDAY_CONFIG.mainGreetingLine, BIRTHDAY_CONFIG.signature);
      stage.goToMessageAct();
    });

    schedule(24000, () => {
      setExportPhase('Grand fireworks finale');
      audio?.setMood('finale');
      exporter.setCaption(BIRTHDAY_CONFIG.finaleHeadline, BIRTHDAY_CONFIG.finaleSignature);
      stage.goToFinaleAct();
    });

    schedule(Math.round(FULL_EXPORT_DURATION_SEC * 1000), () => {
      setExportPhase('Finalizing video…');
      setExportProgress(100);
      stage.setFrameCaptureCallback(null);
      exporter.stop();
    });
  }, [clearExportTimers, clearWishTimer, isExporting]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const audio = new BirthdayAudioManager();
    audio.setVolume(0.72);
    audioRef.current = audio;

    let stage: BirthdayStage | null = null;
    try {
      stage = new BirthdayStage(mount, {
        onActChange: (nextAct) => {
          setAct(nextAct);
          if (nextAct === 'wishMade' && !exporterRef.current) {
            wishTimerRef.current = window.setTimeout(() => {
              stageRef.current?.goToMessageAct();
            }, 3400);
          }
        },
        onGiftClicked: () => {
          audio.unlock();
          audio.playGiftUnwrap();
          audio.startMusic('celebration');
          setMusicPlaying(true);
          stage?.unwrapGift();
        },
        onBalloonPopped: () => {
          audio.playBalloonPop();
        },
        onStarClicked: (wish) => {
          audio.playStarSparkle();
          setActiveStarWish(wish);
        },
        onCandleBlownOut: () => {
          audio.playCandleBlowOut();
        },
        onCakeCut: () => {
          audio.playCakeSlice();
          audio.playApplauseBurst(3.2);
        },
        onRhythmClap: () => {
          if (audio.getIsPlaying()) {
            const pan = Math.random() > 0.5 ? 0.55 : -0.55;
            audio.playClapHit(pan, 0.042 + Math.random() * 0.02);
          }
        },
        onFireworkBurst: () => {
          if (audio.getIsPlaying()) {
            audio.playFireworkBoom();
          }
        },
        onCakeSequencePhase: (phase) => {
          const exporter = exporterRef.current;
          if (!exporter || exportCancelledRef.current) return;
          if (phase === 'cutting') {
            setExportPhase('Aarti cuts the cake');
            exporter.setCaption(BIRTHDAY_CONFIG.cutCakePrompt, 'Cutting the first slice…');
          } else if (phase === 'knifeDown') {
            setExportPhase('Setting down the knife');
          } else if (phase === 'clapping') {
            setExportPhase('Clapping & celebrating');
            exporter.setCaption('Cheers & Applause!', 'Everyone celebrating with Aarti');
          } else if (phase === 'serving') {
            setExportPhase('Serving cake to friends');
            exporter.setCaption('Sharing the Joy', 'Serving cake to everyone');
          } else if (phase === 'served') {
            setExportPhase('Cheers with friends');
          }
        },
      });
      stageRef.current = stage;
    } catch {
      setWebglFallback(true);
    }

    return () => {
      clearWishTimer();
      clearExportTimers();
      exportCancelledRef.current = true;
      stage?.setFrameCaptureCallback(null);
      exporterRef.current?.dispose();
      exporterRef.current = null;
      stage?.dispose();
      audio.dispose();
      stageRef.current = null;
      audioRef.current = null;
    };
  }, [clearExportTimers, clearWishTimer]);

  // Keep exported video caption synced with the current celebration act (skip during automated timeline)
  useEffect(() => {
    const exporter = exporterRef.current;
    if (!exporter || isExporting) return;
    if (act === 'cutCake') {
      exporter.setCaption(BIRTHDAY_CONFIG.cutCakePrompt, BIRTHDAY_CONFIG.cutCakeSubtext);
    } else if (act === 'cake') {
      exporter.setCaption(BIRTHDAY_CONFIG.wishPrompt, BIRTHDAY_CONFIG.signature);
    } else if (act === 'wishMade') {
      exporter.setCaption(BIRTHDAY_CONFIG.mainGreetingLine, BIRTHDAY_CONFIG.wishMadeMessage);
    } else {
      exporter.setCaption(BIRTHDAY_CONFIG.mainGreetingLine, BIRTHDAY_CONFIG.signature);
    }
  }, [act, isExporting]);

  useEffect(() => {
    if (!activeStarWish) return;
    const id = window.setTimeout(() => setActiveStarWish(null), 4200);
    return () => window.clearTimeout(id);
  }, [activeStarWish]);

  useEffect(() => {
    if (!exportToast) return;
    const id = window.setTimeout(() => setExportToast(null), 3800);
    return () => window.clearTimeout(id);
  }, [exportToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#231C24] text-[#FAF3E8]">
      {/* Isolated Full-Screen WebGL 3D Canvas Container */}
      <div
        ref={mountRef}
        aria-label="Interactive 3D birthday celebration stage"
        className="fixed inset-0 h-full w-full touch-none"
      />
      {webglFallback && (
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-[radial-gradient(circle_at_50%_38%,#4C3743_0%,#231C24_80%)]"
        />
      )}

      {/* Automated Full-Sequence Video Export Progress Badge */}
      {isExporting && (
        <div className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
          <div className="flex w-full max-w-sm items-center gap-3 rounded-2xl border border-[#DFC07F]/45 bg-[#2A1D24]/94 px-4 py-2.5 text-xs text-[#FAF3E8] shadow-2xl">
            <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#E05C67]" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-medium">
                  Exporting video{exportPhase ? ` · ${exportPhase}` : '…'}
                </span>
                <span className="tabular-nums text-[#F3DFB1]">{exportProgress}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#FAF3E8]/15">
                <div
                  className="h-full rounded-full bg-[#D8B268] transition-all duration-300"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleRecord}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#6E2C36] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#883844]"
            >
              <Square className="h-2.5 w-2.5 fill-current" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      )}

      {/* Subtle Star Wish / Export Toast */}
      {(activeStarWish || exportToast) && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-0 top-5 z-40 flex justify-center px-4 animate-rise-fade"
        >
          <p className="rounded-xl border border-[#DFC07F]/45 bg-[#261D24]/92 px-5 py-2 text-center text-sm font-medium text-[#FAF3E8] shadow-xl">
            <Sparkles className="mr-2 inline h-3.5 w-3.5 text-[#DFC07F]" />
            {activeStarWish ?? exportToast}
          </p>
        </div>
      )}

      {/* --- Act 1: Opening Luxury Garden Gift Scene --- */}
      {act === 'intro' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-10 sm:py-14">
          <div className="text-center animate-rise-fade">
            <p className="font-display text-2xl font-medium tracking-tight text-[#FAF3E8] text-hero-shadow sm:text-4xl">
              {BIRTHDAY_CONFIG.openingIntroText}
            </p>
          </div>

          <div className="pointer-events-auto mb-20 flex flex-col items-center gap-3 sm:mb-24 animate-rise-fade">
            <button
              type="button"
              onClick={handleUnwrap}
              className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#D8B268] px-7 text-sm font-semibold text-[#2A1F24] shadow-[0_10px_30px_rgba(24,14,18,0.48)] whitespace-nowrap transition-transform duration-200 hover:scale-[1.03] hover:bg-[#EBD094] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF3E8]"
            >
              <span>{BIRTHDAY_CONFIG.openingTapPrompt}</span>
            </button>
          </div>
        </div>
      )}

      {/* --- Act 2: Interactive 3D Bakery Cake & Party Guests --- */}
      {act === 'cake' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-4 sm:py-5">
          <div className="text-center animate-rise-fade">
            <p className="font-display text-xl font-medium tracking-tight text-[#FAF3E8] text-hero-shadow sm:text-2xl">
              {BIRTHDAY_CONFIG.wishPrompt}
            </p>
          </div>

          <div className="pointer-events-auto mb-24 flex flex-col items-center gap-2 sm:mb-26">
            <button
              type="button"
              onClick={handleBlowOutCandles}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#D8B268] px-6 text-sm font-semibold text-[#2A1F24] shadow-[0_10px_28px_rgba(20,12,16,0.48)] whitespace-nowrap transition-transform duration-200 hover:scale-[1.03] hover:bg-[#EBD094] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF3E8]"
            >
              <Wind className="h-4 w-4" />
              <span>Blow Out the Candles</span>
            </button>
          </div>
        </div>
      )}

      {/* --- Act 2b: Elegant Cake-Cutting Heading ("Cut the Cake, Aarti!") --- */}
      {act === 'cutCake' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-4 sm:py-5">
          <div className="text-center animate-rise-fade">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-warm-gold-gradient sm:text-5xl">
              {BIRTHDAY_CONFIG.cutCakePrompt}
            </h1>
            <p className="mt-1 text-xs font-medium tracking-wide text-[#FAF3E8]/92 text-hero-shadow sm:text-sm">
              {BIRTHDAY_CONFIG.cutCakeSubtext}
            </p>
          </div>

          <div className="pointer-events-auto mb-24 flex flex-col items-center gap-2 sm:mb-26">
            <button
              type="button"
              onClick={handleCutCake}
              className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#D8B268] px-7 text-sm font-semibold text-[#2A1F24] shadow-[0_12px_32px_rgba(20,12,16,0.52)] whitespace-nowrap transition-transform duration-200 hover:scale-[1.03] hover:bg-[#EBD094] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF3E8]"
            >
              <Utensils className="h-4 w-4" />
              <span>Cut the Cake!</span>
            </button>
          </div>
        </div>
      )}

      {/* --- Act 2c: Post-Cut Celebration Shimmer Beat --- */}
      {act === 'wishMade' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-8">
          <div className="max-w-xl text-center animate-rise-fade">
            <p className="font-display text-2xl font-medium text-[#FAF3E8] text-warm-glow text-hero-shadow sm:text-4xl">
              {BIRTHDAY_CONFIG.wishMadeMessage}
            </p>
          </div>
          <div className="pointer-events-auto mb-24">
            <button
              type="button"
              onClick={handleGoToMessage}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#DFC07F]/55 bg-[#2A2027]/88 px-5 text-xs font-medium text-[#FAF3E8] whitespace-nowrap transition-colors hover:bg-[#3A2C35]"
            >
              <span>Read your wish</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#DFC07F]" />
            </button>
          </div>
        </div>
      )}

      {/* --- Act 3: Cinematic Editorial Birthday Greeting --- */}
      {act === 'message' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-6 pb-24 pt-10 sm:justify-end sm:pr-12 lg:pr-24">
          <div className="pointer-events-auto flex max-w-xl flex-col items-center text-center sm:items-end sm:text-right">
            <p className="text-sm font-medium tracking-wide text-[#F3DFB1] text-hero-shadow animate-rise-fade">
              {BIRTHDAY_CONFIG.messageKicker}
            </p>

            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[#FAF3E8] text-hero-shadow sm:text-6xl animate-rise-fade">
              {BIRTHDAY_CONFIG.mainGreetingPrefix}
            </h1>

            <div
              aria-label={BIRTHDAY_CONFIG.recipientName}
              className="mt-0.5 px-3 font-script text-7xl leading-[1.18] tracking-normal text-warm-gold-gradient sm:text-8xl lg:text-9xl animate-rise-fade"
              style={{ animationDelay: '0.24s' }}
            >
              {BIRTHDAY_CONFIG.recipientName}
            </div>

            <p
              className="mt-4 max-w-md text-base leading-relaxed text-[#F5EBE1] text-hero-shadow sm:text-lg animate-rise-fade"
              style={{ animationDelay: '0.55s' }}
            >
              {BIRTHDAY_CONFIG.cardMessage}
            </p>

            <p
              className="mt-5 font-display text-lg italic font-medium text-[#F3DFB1] text-hero-shadow animate-rise-fade"
              style={{ animationDelay: '0.8s' }}
            >
              {BIRTHDAY_CONFIG.signature}
            </p>

            <button
              type="button"
              onClick={handleGoToFinale}
              className="mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-[#D8B268] px-6 text-xs font-semibold text-[#2A1F24] shadow-[0_12px_30px_rgba(20,12,16,0.48)] whitespace-nowrap transition-transform duration-200 hover:scale-[1.03] hover:bg-[#EBD094] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF3E8] animate-rise-fade"
              style={{ animationDelay: '1s' }}
            >
              <span>Grand Fireworks Finale</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* --- Act 4: Final Fireworks Celebration --- */}
      {act === 'finale' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-6 pb-28 text-center">
          <h1 className="font-script text-6xl leading-[1.08] text-warm-gold-gradient sm:text-7xl lg:text-8xl animate-rise-fade">
            {BIRTHDAY_CONFIG.finaleHeadline}
          </h1>

          <p
            className="mt-4 max-w-lg font-display text-xl font-medium text-[#FAF3E8] text-hero-shadow sm:text-2xl animate-rise-fade"
            style={{ animationDelay: '0.35s' }}
          >
            {BIRTHDAY_CONFIG.finaleSubtext}
          </p>

          <p
            className="mt-5 font-display text-xl italic text-[#F3DFB1] text-hero-shadow sm:text-2xl animate-rise-fade"
            style={{ animationDelay: '0.7s' }}
          >
            {BIRTHDAY_CONFIG.finaleSignature}
          </p>

          <div
            className="pointer-events-auto mt-8 flex flex-wrap items-center justify-center gap-3 animate-rise-fade"
            style={{ animationDelay: '1s' }}
          >
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#D8B268] px-6 text-xs font-semibold text-[#2A1F24] shadow-[0_12px_30px_rgba(20,12,16,0.48)] whitespace-nowrap transition-transform duration-200 hover:scale-[1.03] hover:bg-[#EBD094] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF3E8]"
            >
              <span>Replay Celebration</span>
            </button>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <CinemaDock
        act={act}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
        musicPlaying={musicPlaying}
        volume={volume}
        isRecording={isExporting}
        onToggleMusic={handleToggleMusic}
        onVolumeChange={handleVolumeChange}
        onCelebrate={handleCelebrate}
        onToggleRecord={handleToggleRecord}
        onOpenSurprise={handleOpenSurprise}
        onShare={handleShareLink}
        onReplay={handleReplay}
      />

      {/* Sealed Luxury Garden Keepsake Envelope Modal */}
      {showEnvelope && (
        <SurpriseEnvelopeModal
          onClose={() => setShowEnvelope(false)}
          onOpened={() => audioRef.current?.playEnvelopeOpen()}
          onBirthdayCelebrate={() => {
            audioRef.current?.unlock();
            audioRef.current?.playStarSparkle();
            audioRef.current?.playConfettiBurst();
            stageRef.current?.triggerConfettiCannon();
          }}
        />
      )}
    </div>
  );
}
