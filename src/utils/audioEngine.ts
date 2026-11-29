export class AssistantAudioEngine {
  private audioContext: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private isPlaying = false;
  private onEndedCallback: (() => void) | null = null;

  private ensureContext(): AudioContext {
    if (!this.audioContext) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioContext = new AudioCtx();
    }
    if (this.audioContext.state === "suspended") {
      this.audioContext.resume().catch(() => {});
    }
    return this.audioContext;
  }

  public async playBase64Audio(base64Data: string, mimeType = "audio/mp3", onEnded?: () => void): Promise<void> {
    this.stop();
    this.onEndedCallback = onEnded || null;

    try {
      const ctx = this.ensureContext();
      const binaryString = atob(base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => {
        this.isPlaying = false;
        this.currentSource = null;
        if (this.onEndedCallback) {
          const cb = this.onEndedCallback;
          this.onEndedCallback = null;
          cb();
        }
      };

      this.currentSource = source;
      this.isPlaying = true;
      source.start(0);
    } catch {
      const audio = new Audio(`data:${mimeType};base64,${base64Data}`);
      this.isPlaying = true;
      audio.onended = () => {
        this.isPlaying = false;
        if (this.onEndedCallback) {
          const cb = this.onEndedCallback;
          this.onEndedCallback = null;
          cb();
        }
      };
      audio.onerror = () => {
        this.isPlaying = false;
        if (this.onEndedCallback) {
          const cb = this.onEndedCallback;
          this.onEndedCallback = null;
          cb();
        }
      };
      await audio.play().catch(() => {
        this.isPlaying = false;
      });
    }
  }

  public stop(): void {
    if (this.currentSource) {
      try {
        this.currentSource.onended = null;
        this.currentSource.stop();
        this.currentSource.disconnect();
      } catch {
        // Bỏ qua nếu source đã dừng
      }
      this.currentSource = null;
    }
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Bỏ qua lỗi trình duyệt
      }
    }
    this.isPlaying = false;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const assistantAudioEngine = new AssistantAudioEngine();
