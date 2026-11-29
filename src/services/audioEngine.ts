import { AssistantSettings } from "../types/assistant";
import { normalizeForSpeech } from "../utils/vietnameseNormalizer";

class BrowserAudioEngine {
  private synth: SpeechSynthesis | null =
    typeof window !== "undefined" && "speechSynthesis" in window
      ? window.speechSynthesis
      : null;
  private audioCtx: AudioContext | null = null;
  private speaking = false;

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  public playWakeTone(volume = 0.6): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.14); // A5

      const safeVol = Math.max(0.01, Math.min(0.25, volume * 0.2));
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(safeVol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } catch {
      // Bỏ qua nếu trình duyệt chặn audio trước khi tương tác
    }
  }

  public playAlertTone(volume = 0.8): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    try {
      const notes = [659.25, 783.99, 659.25];
      notes.forEach((freq, idx) => {
        const start = ctx.currentTime + idx * 0.13;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, start);

        const safeVol = Math.max(0.01, Math.min(0.3, volume * 0.22));
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(safeVol, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.13);
      });
    } catch {
      // Bỏ qua lỗi audio context
    }
  }

  private pickVietnameseVoice(gender: AssistantSettings["voiceGender"]): SpeechSynthesisVoice | null {
    if (!this.synth) return null;
    const voices = this.synth.getVoices();
    const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("vi"));
    if (!viVoices.length) return voices[0] ?? null;

    if (gender === "male") {
      return (
        viVoices.find((v) => /nam|male|minh|an/i.test(v.name)) ?? viVoices[0]
      );
    }
    return (
      viVoices.find((v) => /nu|female|linh|mai|hoa/i.test(v.name)) ?? viVoices[0]
    );
  }

  public speak(
    text: string,
    settings: AssistantSettings,
    channel: "assistant" | "alert" = "assistant",
    onDone?: () => void
  ): void {
    const cleanText = normalizeForSpeech(text);
    if (!cleanText) {
      onDone?.();
      return;
    }

    if (!this.synth) {
      onDone?.();
      return;
    }

    try {
      this.synth.cancel();
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = "vi-VN";

      const voice = this.pickVietnameseVoice(settings.voiceGender);
      if (voice) utter.voice = voice;

      const baseVol =
        channel === "alert" ? settings.alertVolume : settings.assistantVolume;
      const driveBoost = settings.drivingMode ? 1.12 : 1;
      utter.volume = Math.max(0, Math.min(1, baseVol * driveBoost));
      utter.rate = Math.max(
        0.6,
        Math.min(1.6, settings.speechRate * (settings.drivingMode ? 1.05 : 1))
      );
      utter.pitch = Math.max(0.6, Math.min(1.5, settings.pitch));

      this.speaking = true;
      utter.onend = () => {
        this.speaking = false;
        onDone?.();
      };
      utter.onerror = () => {
        this.speaking = false;
        onDone?.();
      };

      this.synth.speak(utter);
    } catch {
      this.speaking = false;
      onDone?.();
    }
  }

  public stopSpeaking(): void {
    if (!this.synth) return;
    try {
      this.synth.cancel();
    } catch {
      // Bỏ qua
    }
    this.speaking = false;
  }

  public isSpeaking(): boolean {
    return this.speaking || Boolean(this.synth?.speaking);
  }
}

export const audioEngine = new BrowserAudioEngine();
