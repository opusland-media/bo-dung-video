// Mốc nhịp (giây) theo whisper trên public/cbds_m4/voice.wav (73,3 giây).
export const M4_TIMING = {
  starts: {
    hook: 0, tong: 7.66, von: 11.06, nam: 13.2, bac: 17.76, ngam: 26.72, tsn: 31.02, pn: 34.9, tt: 38.42,
    nht: 45.12, nam9: 51.62, loiich: 57.38, ai: 62.58, cta: 67.62,
  },
  // lúc giọng đọc nhắc tên từng ga (giây); ga không đọc tên thì hiện lần lượt trước ga cuối
  ga: {
    "Đông Thạnh": 19.72, "Cầu Sáng": 20.48, "Bùi Công Trừng": 21.12, "Vòng Cung Tây Bắc": 21.86, "Thạnh Xuân": 22.68, "Ngã Tư Ga": 23.58, "An Lộc": 26.0,
    "An Nhơn": 28.34, "Phan Văn Trị": 29.08, "Tân Sơn Nhất": 31.18, "CV Hoàng Văn Thụ": 35.06, "Mai Văn Ngọc": 36.08, "Huỳnh Văn Bánh": 36.66,
    "CV Lê Văn Tám": 38.6, "NVH Thanh Niên": 40.8, "Bến Thành": 42.78, "CV Khánh Hội": 45.24, "Nguyễn Thị Thập": 48.04, "Nguyễn Văn Linh": 48.64,
    "Rạch Đỉa": 49.48, "Cầu Số 1": 50.08, "Vĩnh Phước": 50.72, "Kho B": 53.28, "Nhơn Đức": 53.88, "Bà Chiêm": 54.46, "Long Thới": 55.08,
    "Phan Văn Bảy": 55.36, "CV Thể Thao": 55.58, "TT Hiệp Phước": 55.8, "Bàu Le": 56.02, "Hiệp Phước": 56.28,
  } as Record<string, number>,
  total: 73.28,
} as const;
