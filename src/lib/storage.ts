/**
 * 브라우저 안에만 저장한다. 서버로 보내지 않는다.
 * 공용 PC에서는 지워질 수 있으므로 TXT 내려받기를 함께 제공한다.
 */
import type { Feature, FinalResult, Suggestion } from "@/lib/llm/protocol";

const KEY = "promptlab:v3";

/** 단계마다 고르는 방식. self: 내가 작성하기, ai: 도움 받기 */
export type Mode = "self" | "ai";

export type Screen = { name: string; content: string };

/**
 * AI 최종 정리를 할 수 있는 횟수. 비용의 대부분이 이 호출에서 나오기 때문에 막는다.
 * 브라우저에 저장하는 값이라 "저장된 내용 지우기"를 하면 다시 0이 된다(공용 PC에서 다음 학생이 막히지 않게).
 */
export const FINAL_AI_LIMIT = 3;

export type MakerData = {
  /** 지금 보고 있는 단계 (1~5) */
  step: number;

  // 1단계: 문제 찾기 (ai는 AI가 아니라 예시에서 고르기)
  mode1: Mode;
  fieldId: string;
  who: string;
  problem: string;

  // 2단계: 기능 정하기
  mode2: Mode;
  /** 내가 작성하기: 직접 적은 기능 세 칸 */
  selfFeatures: string[];
  /** AI 도움 받기: AI에게 보낸 글, 제안, 고른 기능, 그것으로 만든 프롬프트 */
  ask: string;
  suggestion: Suggestion | null;
  chosen: Feature[];
  prompt: string;

  // 3단계: 화면 순서 정하기
  mode3: Mode;
  /** 내가 작성하기: 화면 세 개 */
  screens: Screen[];
  /** AI 도움 받기: 순서를 적은 글 */
  flow: string;

  // 4단계: 디자인 정하기 (ai는 색을 앱을 만드는 AI에게 맡긴다는 뜻. 여기서 AI를 부르지 않는다)
  mode4: Mode;
  mainColor: string;
  pointColor: string;
  /** 보기에 없는 색을 직접 적은 것. 색 이름이나 #색코드. 적으면 위의 선택보다 우선한다 */
  mainCustom: string;
  pointCustom: string;
  mood: string;

  // 5단계: 완성하기
  mode5: Mode;
  appName: string;
  /** AI에게 최종 정리를 맡긴 횟수. FINAL_AI_LIMIT번까지만 할 수 있다 */
  finalCount: number;
  result: FinalResult | null;
  finalPrompt: string;
};

const emptyScreens = (): Screen[] => [
  { name: "", content: "" },
  { name: "", content: "" },
  { name: "", content: "" },
];

export const emptyMaker: MakerData = {
  step: 1,
  mode1: "self",
  fieldId: "",
  who: "",
  problem: "",
  mode2: "self",
  selfFeatures: ["", "", ""],
  ask: "",
  suggestion: null,
  chosen: [],
  prompt: "",
  mode3: "self",
  screens: emptyScreens(),
  flow: "",
  mode4: "self",
  mainColor: "",
  pointColor: "",
  mainCustom: "",
  pointCustom: "",
  mood: "",
  mode5: "self",
  appName: "",
  finalCount: 0,
  result: null,
  finalPrompt: "",
};

/** 학생이 아직 아무것도 쓰지 않았는지. 탭 선택만 바꾼 것은 쓴 것으로 치지 않는다. */
export function isEmpty(d: MakerData) {
  return (
    !d.fieldId &&
    !d.who &&
    !d.problem &&
    !d.ask &&
    !d.prompt &&
    !d.flow &&
    !d.appName &&
    !d.finalPrompt &&
    !d.mainColor &&
    !d.pointColor &&
    !d.mainCustom &&
    !d.pointCustom &&
    !d.mood &&
    d.selfFeatures.every((f) => !f) &&
    d.screens.every((s) => !s.name && !s.content)
  );
}

export function loadMaker(): MakerData {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return emptyMaker;
    const d = JSON.parse(raw) as Partial<MakerData>;
    const str = (v: unknown) => (typeof v === "string" ? v : "");
    const mode = (v: unknown): Mode => (v === "ai" ? "ai" : "self");
    const three = <T,>(v: unknown, make: (x: unknown) => T): T[] => {
      const a = Array.isArray(v) ? v : [];
      return [0, 1, 2].map((i) => make(a[i]));
    };
    return {
      step: typeof d.step === "number" && d.step >= 1 && d.step <= 5 ? Math.round(d.step) : 1,
      mode1: mode(d.mode1),
      fieldId: str(d.fieldId),
      who: str(d.who),
      problem: str(d.problem),
      mode2: mode(d.mode2),
      selfFeatures: three(d.selfFeatures, str),
      ask: str(d.ask),
      suggestion: d.suggestion && Array.isArray(d.suggestion.features) ? d.suggestion : null,
      chosen: Array.isArray(d.chosen) ? d.chosen : [],
      prompt: str(d.prompt),
      mode3: mode(d.mode3),
      screens: three(d.screens, (x) => {
        const s = (x ?? {}) as Partial<Screen>;
        return { name: str(s.name), content: str(s.content) };
      }),
      flow: str(d.flow),
      mode4: mode(d.mode4),
      mainColor: str(d.mainColor),
      pointColor: str(d.pointColor),
      mainCustom: str(d.mainCustom),
      pointCustom: str(d.pointCustom),
      mood: str(d.mood),
      mode5: mode(d.mode5),
      appName: str(d.appName),
      finalCount: typeof d.finalCount === "number" && d.finalCount > 0 ? Math.floor(d.finalCount) : 0,
      result: d.result && typeof d.result.finalPrompt === "string" ? d.result : null,
      finalPrompt: str(d.finalPrompt),
    };
  } catch {
    return emptyMaker;
  }
}

/** 저장에 성공하면 true. 저장소를 쓸 수 없는 브라우저에서는 false. */
export function saveMaker(data: MakerData): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearMaker() {
  try {
    for (const k of [KEY, "promptlab:v2", "promptlab:v1"]) window.localStorage.removeItem(k);
  } catch {
    /* 저장소를 쓸 수 없으면 지울 것도 없다 */
  }
}

export function downloadText(filename: string, text: string) {
  // 메모장에서 한글이 깨지지 않도록 BOM을 붙인다.
  const blob = new Blob(["﻿" + text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 학교 PC의 오래된 브라우저나 http 환경을 위한 대체 방법
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
