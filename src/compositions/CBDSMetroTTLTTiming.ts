// Mốc từng nhịp (giây) theo public/cbds_ttlt/voice.wav, lấy bằng faster-whisper (small) word timestamps.
export const TTLT_TIMING = {
  starts: { hook: 0, lich: 4.55, visao: 9.75, thuthiem: 11.9, binhtrung: 15.05, phuhuu: 17.1, re: 20.15, vd3: 22.25, dongnai: 25.2, sanbay: 30.1, depot: 33.05, ga: 34.85, von: 37.6, vuong: 40.8, quydat: 45.55, hai: 51.3, haidp: 53.7, coche: 57.55, muctieu: 59.55, lui: 64.2, duongbo: 69.2, dem: 72.15, chon: 75.85, cta: 79.6 },
  total: 83.0,
  // [giây trong giọng bản 1, giây trong voice.wav hiện tại]
  moc: [[0, 0], [83, 83]],
} as const;
