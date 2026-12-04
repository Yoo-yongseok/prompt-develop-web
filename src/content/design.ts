/**
 * 4단계(디자인 정하기)에서 고를 수 있는 색과 분위기.
 * 서버(AI가 고를 때)와 브라우저(학생이 고를 때)가 같은 목록을 쓴다.
 */
export type ColorOption = { id: string; name: string; hex: string };

/** 메인 색: 화면의 넓은 바탕에 쓰는 색 */
export const mainColors: ColorOption[] = [
  { id: "white", name: "흰색", hex: "#FFFFFF" },
  { id: "cream", name: "크림색", hex: "#FFF4DD" },
  { id: "pink", name: "연분홍", hex: "#FFDCE5" },
  { id: "peach", name: "살구색", hex: "#FFD6BF" },
  { id: "lemon", name: "연노랑", hex: "#FFF1A8" },
  { id: "mint", name: "민트", hex: "#C6EEDC" },
  { id: "sky", name: "하늘색", hex: "#C9E6FF" },
  { id: "lavender", name: "연보라", hex: "#E0D8FF" },
  { id: "gray", name: "연회색", hex: "#ECEFF3" },
  { id: "navy", name: "남색", hex: "#1D2752" },
  { id: "forest", name: "짙은 초록", hex: "#17443A" },
  { id: "black", name: "검정", hex: "#17181C" },
];

/** 포인트 색: 버튼과 강조에 쓰는 색 */
export const pointColors: ColorOption[] = [
  { id: "red", name: "빨강", hex: "#EF4452" },
  { id: "orange", name: "주황", hex: "#FF8A3D" },
  { id: "yellow", name: "노랑", hex: "#FFC93C" },
  { id: "green", name: "초록", hex: "#1FB573" },
  { id: "teal", name: "청록", hex: "#12B5A6" },
  { id: "blue", name: "파랑", hex: "#3B82F6" },
  { id: "purple", name: "보라", hex: "#8B5CF6" },
  { id: "hotpink", name: "분홍", hex: "#FF5F9E" },
  { id: "brown", name: "갈색", hex: "#7A5237" },
  { id: "ink", name: "남색", hex: "#1D2752" },
  { id: "pblack", name: "검정", hex: "#17181C" },
  { id: "pwhite", name: "흰색", hex: "#FFFFFF" },
];

export const moods = ["귀여운", "깔끔한", "차분한", "활기찬", "고급스러운"];

export const findMain = (id: string) => mainColors.find((c) => c.id === id);
export const findPoint = (id: string) => pointColors.find((c) => c.id === id);

/** 바탕색 위에 올릴 글자색. 밝은 바탕에는 짙은 글자, 어두운 바탕에는 흰 글자. */
export function textOn(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? "#0E1730" : "#FFFFFF";
}
