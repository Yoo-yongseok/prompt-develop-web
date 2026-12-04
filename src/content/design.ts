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

/**
 * 학생이 이름으로 적은 색을 칠해 보여 주기 위한 사전. AI를 부르지 않는다.
 * 이름은 띄어쓰기와 끝의 "색"을 뗀 모양으로 적는다. 여기에 없는 이름은 미리 보기 없이 이름만 프롬프트에 들어간다.
 */
const namedColors: Record<string, string> = {
  빨강: "#EF4452",
  빨간: "#EF4452",
  레드: "#EF4452",
  다홍: "#FF4B3A",
  진빨강: "#C81E2B",
  와인: "#8E2440",
  버건디: "#7A1F3D",
  자주: "#A0256F",
  주황: "#FF8A3D",
  오렌지: "#FF8A3D",
  귤: "#FF9F2E",
  코랄: "#FF7B6B",
  살구: "#FFD6BF",
  복숭아: "#FFC9B0",
  피치: "#FFC9B0",
  노랑: "#FFC93C",
  노란: "#FFC93C",
  옐로: "#FFC93C",
  옐로우: "#FFC93C",
  레몬: "#FFE84D",
  연노랑: "#FFF1A8",
  금: "#D4A62A",
  황금: "#D4A62A",
  겨자: "#D9A520",
  황토: "#C58B3A",
  연두: "#A8D94A",
  라임: "#B6E32E",
  초록: "#1FB573",
  녹: "#1FB573",
  그린: "#1FB573",
  연초록: "#9FE0B5",
  진초록: "#17443A",
  짙은초록: "#17443A",
  풀: "#5DBB4A",
  올리브: "#7C8B3A",
  카키: "#8A8556",
  에메랄드: "#12B886",
  민트: "#C6EEDC",
  청록: "#12B5A6",
  터쿼이즈: "#19C2C2",
  옥: "#7FD1C0",
  하늘: "#C9E6FF",
  스카이블루: "#8CCBFF",
  연파랑: "#A9D4FF",
  파랑: "#3B82F6",
  파란: "#3B82F6",
  블루: "#3B82F6",
  청: "#2F6FE0",
  진파랑: "#1E4FC2",
  남: "#1D2752",
  네이비: "#1D2752",
  곤: "#1D2752",
  군청: "#27408B",
  보라: "#8B5CF6",
  퍼플: "#8B5CF6",
  연보라: "#E0D8FF",
  라벤더: "#CDBEFF",
  진보라: "#5B2DB8",
  바이올렛: "#7C4DDB",
  분홍: "#FF5F9E",
  핑크: "#FF5F9E",
  연분홍: "#FFDCE5",
  진분홍: "#F0297A",
  핫핑크: "#F0297A",
  벚꽃: "#FFC7D6",
  장미: "#E8436E",
  갈: "#7A5237",
  브라운: "#7A5237",
  밤: "#6B4226",
  고동: "#5A3A28",
  초콜릿: "#5C3A21",
  커피: "#6F4E37",
  베이지: "#EAD9BF",
  크림: "#FFF4DD",
  아이보리: "#FFF8E7",
  상아: "#FFF8E7",
  모래: "#E3CFA4",
  흰: "#FFFFFF",
  하얀: "#FFFFFF",
  하양: "#FFFFFF",
  화이트: "#FFFFFF",
  검정: "#17181C",
  검은: "#17181C",
  까만: "#17181C",
  까망: "#17181C",
  블랙: "#17181C",
  회: "#9AA3B3",
  그레이: "#9AA3B3",
  연회: "#ECEFF3",
  진회: "#4E5968",
  쥐: "#7D8591",
  은: "#C4CAD3",
  실버: "#C4CAD3",
};

/** 이름으로 적은 색의 색 코드를 찾는다. 모르는 이름이면 빈 글자. */
export function hexOfName(name: string) {
  const n = name.replace(/\s/g, "");
  return namedColors[n] ?? namedColors[n.replace(/색$/, "")] ?? "";
}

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
