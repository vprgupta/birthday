/**
 * Client-side Instagram Story (1080x1920, 9:16 vertical) 3D birthday video exporter.
 * Composites the live WebGL frame inside a luxury dusk-plum & champagne-gold framed vertical Story layout
 * right after each render pass (zero preserveDrawingBuffer overhead), with dynamic Great Vibes calligraphy
 * and the live synthesized Web Audio soundtrack.
 */

export interface VideoExportOptions {
  recipientName: string;
  senderName: string;
  audioStream?: MediaStream | null;
  fps?: number;
  maxDurationSec?: number;
  onTick?: (elapsedSec: number) => void;
  onAutoStop?: () => void;
  onComplete?: (fileName: string, mimeType: string) => void;
  onError?: (message: string) => void;
}

export class BirthdayVideoExporter {
  private compCanvas: HTMLCanvasElement;
  private compCtx: CanvasRenderingContext2D;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private stream: MediaStream | null = null;
  private recording = false;
  private startedAt = 0;
  private timerId: number | null = null;
  private mimeType = 'video/webm';
  private opts: VideoExportOptions;
  private currentHeadline = '';
  private currentSubline = '';
  private currentEyebrow = 'Enchanted Birthday Celebration';

  constructor(opts: VideoExportOptions) {
    this.opts = opts;
    // Exact 9:16 Instagram Story HD resolution
    this.compCanvas = document.createElement('canvas');
    this.compCanvas.width = 1080;
    this.compCanvas.height = 1920;
    this.compCtx = this.compCanvas.getContext('2d')!;
    this.currentHeadline = `Happy Birthday, ${opts.recipientName}!`;
    this.currentSubline = `Warmest wishes, ${opts.senderName}`;
  }

  public isRecording(): boolean {
    return this.recording;
  }

  public setCaption(headline: string, subline = '', eyebrow = 'Enchanted Birthday Celebration'): void {
    this.currentHeadline = headline;
    this.currentSubline = subline;
    this.currentEyebrow = eyebrow;
  }

  private pickSupportedMimeType(): string {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm',
    ];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported?.(mime)) return mime;
    }
    return '';
  }

  public start(webglCanvas: HTMLCanvasElement): boolean {
    if (this.recording) return true;
    if (typeof MediaRecorder === 'undefined' || typeof this.compCanvas.captureStream !== 'function') {
      this.opts.onError?.('Video export is not supported in this browser.');
      return false;
    }

    this.compCanvas.width = 1080;
    this.compCanvas.height = 1920;

    // Seed first frame before starting captureStream
    this.captureFrame(webglCanvas);

    const fps = this.opts.fps ?? 30;
    const videoStream = this.compCanvas.captureStream(fps);
    const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

    if (this.opts.audioStream) {
      const audioTracks = this.opts.audioStream.getAudioTracks();
      if (audioTracks.length > 0) {
        tracks.push(audioTracks[0]);
      }
    }

    this.stream = new MediaStream(tracks);
    this.mimeType = this.pickSupportedMimeType();
    this.chunks = [];

    try {
      const options: MediaRecorderOptions = this.mimeType
        ? { mimeType: this.mimeType, videoBitsPerSecond: 5_200_000 }
        : { videoBitsPerSecond: 5_200_000 };
      this.recorder = new MediaRecorder(this.stream, options);
    } catch {
      try {
        this.recorder = new MediaRecorder(this.stream);
        this.mimeType = this.recorder.mimeType || 'video/webm';
      } catch {
        // Mobile Safari & some in-app browsers reject WebAudio track muxing; fall back to video-only stream
        try {
          this.stream = new MediaStream(videoStream.getVideoTracks());
          this.recorder = new MediaRecorder(this.stream);
          this.mimeType = this.recorder.mimeType || 'video/mp4';
        } catch {
          this.opts.onError?.('Could not initialize video recorder on this browser.');
          this.cleanupTracks();
          return false;
        }
      }
    }

    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        this.chunks.push(e.data);
      }
    };

    this.recorder.onstop = () => {
      this.handleFinalize();
    };

    this.recorder.onerror = () => {
      this.recording = false;
      this.stopTimer();
      this.cleanupTracks();
      this.opts.onError?.('Video recording encountered an error.');
    };

    this.recorder.start(250);
    this.recording = true;
    this.startedAt = performance.now();

    const maxSec = this.opts.maxDurationSec ?? 60;
    this.timerId = window.setInterval(() => {
      const elapsed = Math.floor((performance.now() - this.startedAt) / 1000);
      this.opts.onTick?.(elapsed);
      if (elapsed >= maxSec && this.recording) {
        this.stop();
        this.opts.onAutoStop?.();
      }
    }, 250);

    return true;
  }

  private drawRoundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const radius = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  /**
   * Call immediately after renderer.render() / composer.render() inside the animation loop.
   * Composites a true 1080x1920 (9:16) luxury Instagram Story card without stretching or losing Aarti or her friends.
   */
  public captureFrame(webglCanvas: HTMLCanvasElement): void {
    const ctx = this.compCtx;
    const W = 1080;
    const H = 1920;

    // 1. Rich ambient Story backdrop derived from the live 3D scene colors + dusk-plum luxury vignette
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#1D151D');
    bgGrad.addColorStop(0.5, '#2E222B');
    bgGrad.addColorStop(1, '#1A1219');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle soft ambient echo of the 3D scene behind the frame
    const sw = Math.max(1, webglCanvas.width);
    const sh = Math.max(1, webglCanvas.height);
    const srcAspect = sw / sh;
    ctx.save();
    ctx.globalAlpha = 0.22;
    const bgScale = Math.max(W / sw, H / sh);
    const bw = sw * bgScale;
    const bh = sh * bgScale;
    ctx.drawImage(webglCanvas, (W - bw) / 2, (H - bh) / 2, bw, bh);
    ctx.restore();

    // Soft dark radial vignette over ambient wash so foreground frame & typography pop sharply
    const vig = ctx.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 1180);
    vig.addColorStop(0, 'rgba(26, 18, 24, 0.25)');
    vig.addColorStop(1, 'rgba(16, 10, 14, 0.78)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // 2. Refined outer champagne-gold hairline border (Story-safe margin)
    ctx.save();
    ctx.strokeStyle = 'rgba(223, 192, 127, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    this.drawRoundRectPath(ctx, 38, 68, W - 76, H - 136, 44);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(223, 192, 127, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    this.drawRoundRectPath(ctx, 52, 82, W - 104, H - 164, 36);
    ctx.stroke();
    ctx.restore();

    // 3. Top Instagram Story Header Typography (safe below IG username bar!)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(243, 223, 177, 0.88)';
    ctx.fillText(this.currentEyebrow.toUpperCase(), W / 2, 210);

    // Ornamental divider line with center diamond
    ctx.strokeStyle = 'rgba(216, 178, 104, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 190, 248);
    ctx.lineTo(W / 2 - 18, 248);
    ctx.moveTo(W / 2 + 18, 248);
    ctx.lineTo(W / 2 + 190, 248);
    ctx.stroke();
    ctx.fillStyle = '#DFC07F';
    ctx.translate(W / 2, 248);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(18, 10, 14, 0.82)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;

    ctx.font = 'italic 500 56px "Fraunces", Georgia, serif';
    ctx.fillStyle = '#FAF3E8';
    ctx.fillText('Happy Birthday,', W / 2, 322);

    const nameGrad = ctx.createLinearGradient(0, 365, 0, 465);
    nameGrad.addColorStop(0, '#FFF9EC');
    nameGrad.addColorStop(0.52, '#EED08E');
    nameGrad.addColorStop(1, '#BF903C');
    ctx.font = '400 132px "Great Vibes", "Pinyon Script", cursive';
    ctx.fillStyle = nameGrad;
    ctx.fillText(this.opts.recipientName, W / 2, 420);
    ctx.restore();

    // 4. Center Hero 3D Window (sharp, generous portrait crop preserving Aarti, cake & clapping guests!)
    const frameX = 46;
    const frameY = 516;
    const frameW = W - 92; // 988px wide
    const frameH = 988; // lush 1:1 square centerpiece inside 9:16 Story!
    const frameR = 36;

    ctx.save();
    ctx.shadowColor = 'rgba(10, 6, 10, 0.65)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#1D151D';
    ctx.beginPath();
    this.drawRoundRectPath(ctx, frameX, frameY, frameW, frameH, frameR);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    this.drawRoundRectPath(ctx, frameX, frameY, frameW, frameH, frameR);
    ctx.clip();

    // Smart aspect-fill crop centered slightly high so faces, cake, glasses & chandeliers shine!
    const targetAspect = frameW / frameH;
    let sx = 0;
    let sy = 0;
    let cropW = sw;
    let cropH = sh;
    if (srcAspect > targetAspect) {
      // Gently keep more width (fit to ~1.22x tighter than full cover if ultra-wide) so side guests remain visible
      cropW = sh * targetAspect;
      sx = (sw - cropW) / 2;
    } else {
      cropH = sw / targetAspect;
      sy = Math.max(0, (sh - cropH) * 0.38);
    }
    ctx.drawImage(webglCanvas, sx, sy, cropW, cropH, frameX, frameY, frameW, frameH);

    // Subtle soft bottom edge fade inside 3D window
    const innerFade = ctx.createLinearGradient(0, frameY + frameH - 120, 0, frameY + frameH);
    innerFade.addColorStop(0, 'rgba(20, 12, 18, 0)');
    innerFade.addColorStop(1, 'rgba(20, 12, 18, 0.38)');
    ctx.fillStyle = innerFade;
    ctx.fillRect(frameX, frameY + frameH - 120, frameW, 120);
    ctx.restore();

    // Thin metallic champagne-gold frame border around the 3D window
    ctx.save();
    ctx.strokeStyle = 'rgba(223, 192, 127, 0.72)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    this.drawRoundRectPath(ctx, frameX, frameY, frameW, frameH, frameR);
    ctx.stroke();
    ctx.restore();

    // 5. Bottom Story Footer Caption Band (safe above IG reply bar!)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(18, 10, 14, 0.85)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 3;

    const headGrad = ctx.createLinearGradient(0, 1575, 0, 1650);
    headGrad.addColorStop(0, '#FFF8E8');
    headGrad.addColorStop(0.6, '#EED08E');
    headGrad.addColorStop(1, '#BE903E');
    ctx.font = '600 44px "Fraunces", Georgia, serif';
    ctx.fillStyle = headGrad;
    ctx.fillText(this.currentHeadline, W / 2, 1615);

    if (this.currentSubline) {
      ctx.font = 'italic 400 32px "Fraunces", Georgia, serif';
      ctx.fillStyle = '#EFE3D6';
      ctx.fillText(this.currentSubline, W / 2, 1682);
    }

    ctx.strokeStyle = 'rgba(216, 178, 104, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 120, 1732);
    ctx.lineTo(W / 2 + 120, 1732);
    ctx.stroke();

    ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(243, 223, 177, 0.78)';
    ctx.fillText(`Warmest wishes, ${this.opts.senderName}`, W / 2, 1776);
    ctx.restore();
  }

  public stop(): void {
    if (!this.recording || !this.recorder) return;
    this.recording = false;
    this.stopTimer();
    try {
      if (this.recorder.state !== 'inactive') {
        this.recorder.stop();
      }
    } catch {
      this.cleanupTracks();
    }
  }

  private handleFinalize(): void {
    const resolvedType = this.recorder?.mimeType || this.mimeType || 'video/webm';
    const ext = resolvedType.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(this.chunks, { type: resolvedType });
    this.chunks = [];
    this.cleanupTracks();

    if (blob.size === 0) {
      this.opts.onError?.('Recorded video was empty. Please try again.');
      return;
    }

    const safeName = this.opts.recipientName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'birthday';
    const fileName = `happy-birthday-${safeName}-story.${ext}`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);

    this.opts.onComplete?.(fileName, resolvedType);
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private cleanupTracks(): void {
    if (this.stream) {
      this.stream.getVideoTracks().forEach((t) => t.stop());
      this.stream = null;
    }
  }

  public dispose(): void {
    this.stop();
    this.stopTimer();
    this.cleanupTracks();
    this.recorder = null;
  }
}
