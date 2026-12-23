// Mốc từng nhịp (giây) theo public/cbds_vd25/voice.wav (bản 2, 23/12/2026), lấy bằng faster-whisper (medium) word timestamps.
export const VD25_TIMING = {
  starts: { hook: 0, quyhoach: 6.4, vong: 15.7, nam: 19.32, tay: 26.1, bac: 30.68, dong: 34.06, loiich: 39.32, ketnoi: 44.88, haituyen: 53.38, gsl: 57.42, dichuyen: 59.12, keben: 63.75, xayxong: 66.6, veo: 73.1, cta: 77.36 },
  total: 85.0,
} as const;
