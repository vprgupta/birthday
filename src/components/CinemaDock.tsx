import {
  ChevronDown,
  ChevronUp,
  Mail,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Square,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SceneAct } from '../config/birthdayConfig';

interface CinemaDockProps {
  act: SceneAct;
  collapsed: boolean;
  onToggleCollapse: () => void;
  musicPlaying: boolean;
  volume: number;
  isRecording: boolean;
  onToggleMusic: () => void;
  onVolumeChange: (val: number) => void;
  onCelebrate: () => void;
  onToggleRecord: () => void;
  onOpenSurprise: () => void;
  onShare: () => void;
  onReplay: () => void;
}

export function CinemaDock({
  act,
  collapsed,
  onToggleCollapse,
  musicPlaying,
  volume,
  isRecording,
  onToggleMusic,
  onVolumeChange,
  onCelebrate,
  onToggleRecord,
  onOpenSurprise,
  onShare,
  onReplay,
}: CinemaDockProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center px-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-3 sm:pb-5">
      {/* Hide / Show Controls Tab */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        className="pointer-events-auto mb-1.5 inline-flex h-7 items-center gap-1 rounded-full border border-[#DFC07F]/35 bg-[#2A2027]/88 px-3 text-[11px] font-medium text-[#F5EBE1] whitespace-nowrap transition-colors hover:border-[#DFC07F]/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC07F]"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Show controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span>Hide controls</span>
          </>
        )}
      </button>

      {/* Translucent Luxury Garden Control Dock */}
      <div
        className={`pointer-events-auto flex max-w-[min(1020px,calc(100vw-1rem))] flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#DFC07F]/30 bg-[#261D24]/90 px-2.5 py-2 shadow-[0_14px_38px_rgba(14,8,12,0.58)] transition-all duration-200 sm:flex-nowrap sm:gap-2 sm:px-4 ${
          collapsed ? 'translate-y-24 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Play / Pause Music */}
        <button
          type="button"
          onClick={onToggleMusic}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FAF3E8]/15 bg-[#3A2C35]/80 px-3 text-xs font-medium text-[#FAF3E8] whitespace-nowrap shrink-0 transition-colors hover:border-[#DFC07F]/65 hover:bg-[#493743] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC07F]"
        >
          {musicPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 text-[#DFC07F]" />
              <span>Pause Music</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 text-[#DFC07F]" />
              <span>Play Music</span>
            </>
          )}
        </button>

        {/* Subtle Volume Control */}
        <label className="hidden items-center gap-2 px-1 text-[#EFE2D8] md:flex">
          {volume <= 0.01 ? (
            <VolumeX className="h-4 w-4 shrink-0 text-[#A8969B]" />
          ) : (
            <Volume2 className="h-4 w-4 shrink-0 text-[#DFC07F]" />
          )}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            aria-label="Music volume"
            className="h-1.5 w-20 cursor-pointer accent-[#D8B268]"
          />
        </label>

        <div className="hidden h-5 w-px bg-[#FAF3E8]/15 md:block" />

        {/* Celebrate confetti cannon */}
        {act !== 'intro' && (
          <button
            type="button"
            onClick={onCelebrate}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#D8B268] px-3 text-xs font-semibold text-[#2A1F24] whitespace-nowrap shrink-0 transition-colors hover:bg-[#EBD094] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF3E8]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Celebrate!</span>
          </button>
        )}

        {/* Export Full Celebration Instagram Story (9:16) */}
        <button
          type="button"
          onClick={onToggleRecord}
          className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC07F] ${
            isRecording
              ? 'border-[#C7656E]/80 bg-[#5C2932]/90 text-[#FFF2EE] hover:bg-[#72323D]'
              : 'border-[#FAF3E8]/15 bg-[#3A2C35]/80 text-[#FAF3E8] hover:border-[#DFC07F]/65 hover:bg-[#493743]'
          }`}
        >
          {isRecording ? (
            <>
              <Square className="h-3 w-3 fill-current text-[#F09EA5]" />
              <span>Cancel Export</span>
            </>
          ) : (
            <>
              <Video className="h-3.5 w-3.5 text-[#DFC07F]" />
              <span>Export Story</span>
            </>
          )}
        </button>

        {/* Birthday surprise envelope button */}
        <button
          type="button"
          onClick={onOpenSurprise}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FAF3E8]/15 bg-[#3A2C35]/80 px-3 text-xs font-medium text-[#FAF3E8] whitespace-nowrap shrink-0 transition-colors hover:border-[#DFC07F]/65 hover:bg-[#493743] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC07F]"
        >
          <Mail className="h-3.5 w-3.5 text-[#DFC07F]" />
          <span>One More Surprise</span>
        </button>

        {/* Share celebration link safely on mobile & desktop */}
        <button
          type="button"
          onClick={onShare}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FAF3E8]/15 bg-[#3A2C35]/80 px-3 text-xs font-medium text-[#FAF3E8] whitespace-nowrap shrink-0 transition-colors hover:border-[#DFC07F]/65 hover:bg-[#493743] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC07F]"
        >
          <Share2 className="h-3.5 w-3.5 text-[#DFC07F]" />
          <span>Share Link</span>
        </button>

        {/* Replay */}
        {act !== 'intro' && (
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FAF3E8]/12 bg-transparent px-3 text-xs font-medium text-[#E6D6CC] whitespace-nowrap shrink-0 transition-colors hover:bg-[#3A2C35]/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC07F]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Replay</span>
          </button>
        )}
      </div>
    </div>
  );
}
