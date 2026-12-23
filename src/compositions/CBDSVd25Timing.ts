// Mốc từng nhịp (giây) theo public/cbds_vd25/voice.wav, lấy bằng faster-whisper (medium) word timestamps.
export const VD25_TIMING = {
  starts: { hook: 0, quyhoach: 6.4, vong: 16.4, nam: 19.95, tay: 27.0, bac: 31.3, dong: 34.85, loiich: 40.1, gsl: 44.8, bangiao: 55.3, cta: 57.65 },
  total: 64.32,
} as const;
