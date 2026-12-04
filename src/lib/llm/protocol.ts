/** 서버와 브라우저가 함께 쓰는 타입. 서버 전용 코드를 넣지 않는다. */

/** AI가 제안한 기능 하나 */
export type Feature = {
  /** 짧은 이름 */
  name: string;
  /** 무엇을 하면 무엇이 보이는지 */
  detail: string;
  /** 이 기능이 문제를 어떻게 푸는지 */
  reason: string;
};

/** 2단계 결과: 앱 소개와 기능 제안 */
export type Suggestion = {
  intro: string;
  features: Feature[];
  praise: string;
};

/** 3단계 결과: 최종 프롬프트 */
export type FinalResult = {
  finalPrompt: string;
  changes: string[];
  assumptions: string[];
};

/**
 * 최종 프롬프트에 반드시 들어가야 하는 조건.
 * 캔바에서 앱이 넓은 웹 화면이 아니라 휴대폰 화면으로, 휴대폰 모양 틀 안에 나오게 한다.
 */
export const MOBILE_RULE =
  "모바일 화면으로 만들 것. 화면 가운데에 휴대폰 모양의 프레임(모서리가 둥근 세로형 기기 테두리)을 그리고, 앱의 모든 화면이 그 프레임 안에서만 보이게 할 것";

/** 최종 프롬프트에 모바일 조건이 빠져 있으면 [조건] 아래에 덧붙인다. */
export function ensureMobileRule(prompt: string) {
  if (prompt.includes("휴대폰 모양의 프레임")) return prompt;
  const text = prompt.trimEnd();
  return /\[조건\]/.test(text) ? `${text}\n- ${MOBILE_RULE}` : `${text}\n\n[조건]\n- ${MOBILE_RULE}`;
}
