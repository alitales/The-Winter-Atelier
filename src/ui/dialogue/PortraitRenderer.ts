import type { PortraitMood } from '../../data/dialogue/DialogueData';

export class PortraitRenderer {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly image: HTMLImageElement;
  private loaded = false;
  private currentMood: PortraitMood = 'warm';

  constructor(assetPath = '/assets/portraits/ali-portrait.png') {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 512;
    this.canvas.className = 'atelier-portrait-canvas';

    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for portrait.');
    }

    this.ctx = ctx;
    this.drawFallback(this.currentMood);

    this.image = new Image();
    this.image.onload = () => {
      this.loaded = true;
      this.render(this.currentMood);
    };
    this.image.onerror = () => {
      console.warn(
        '[PORTRAIT] Portre görseli yüklenemedi, yedek çizim aktif:',
        assetPath,
      );
      this.loaded = false;
      this.drawFallback(this.currentMood);
    };
    this.image.src = assetPath;
  }

  private drawFallback(mood: PortraitMood): void {
    const size = this.canvas.width;
    this.ctx.clearRect(0, 0, size, size);

    const grad = this.ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#362115');
    grad.addColorStop(1, '#170e09');
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, size, size);

    this.ctx.fillStyle = mood === 'excited' ? '#ffd480' : '#ebc27e';
    this.ctx.font = 'bold 36px Georgia, serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText('ALİ', size / 2, size / 2);
  }

  private drawCoverImage(): void {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const iw = this.image.naturalWidth || cw;
    const ih = this.image.naturalHeight || ch;

    const scale = Math.max(cw / iw, ch / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    const offsetX = (cw - drawW) / 2;
    const offsetY = (ch - drawH) / 2;

    this.ctx.save();
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.ctx.drawImage(this.image, offsetX, offsetY, drawW, drawH);
    this.ctx.restore();
  }

  render(mood: PortraitMood): void {
    this.currentMood = mood;
    const size = this.canvas.width;

    if (!this.loaded) {
      this.drawFallback(mood);
      return;
    }

    this.ctx.clearRect(0, 0, size, size);
    this.drawCoverImage();

    this.ctx.save();
    if (mood === 'shy') {
      this.ctx.fillStyle = 'rgba(235, 115, 115, 0.13)';
      this.ctx.fillRect(0, 0, size, size);
    } else if (mood === 'excited') {
      this.ctx.fillStyle = 'rgba(255, 185, 85, 0.12)';
      this.ctx.fillRect(0, 0, size, size);
    } else if (mood === 'happy') {
      this.ctx.fillStyle = 'rgba(255, 210, 125, 0.06)';
      this.ctx.fillRect(0, 0, size, size);
    }
    this.ctx.restore();
  }
}