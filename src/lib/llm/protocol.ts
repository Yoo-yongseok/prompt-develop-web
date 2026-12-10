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

/** 마지막 단계 결과: 최종 프롬프트 */
export type FinalResult = {
  finalPrompt: string;
  changes: string[];
  assumptions: string[];
};

/**
 * 최종 프롬프트에 반드시 들어가야 하는 조건.
 * 캔바에서 앱이 넓은 웹 화면이 아니라 휴대폰 화면으로, 휴대폰 모양 틀 안에 나오게 한다.
 * "화면 가장자리에 꾸밈을 넣는다"는 말을 캔바가 틀 바깥 여백으로 받아들여 그림이 틀 밖에 흩어진 적이 있어서,
 * 꾸밈도 틀 안에만 두라고 못 박는다.
 */
export const MOBILE_RULE =
  "모바일 화면으로 만들 것. 화면 가운데에 휴대폰 모양의 프레임(모서리가 둥근 세로형 기기 테두리)을 그리고, 앱의 모든 화면이 그 프레임 안에서만 보이게 할 것. 꾸밈 그림, 아이콘, 무늬도 모두 프레임 안에만 넣고, 프레임 바깥은 아무것도 없는 한 가지 색 배경으로 둘 것";

/** 최종 프롬프트에 모바일 조건이 빠져 있으면 [조건] 아래에 덧붙인다. */
export function ensureMobileRule(prompt: string) {
  if (prompt.includes("휴대폰 모양의 프레임")) return prompt;
  const text = prompt.trimEnd();
  return /\[조건\]/.test(text) ? `${text}\n- ${MOBILE_RULE}` : `${text}\n\n[조건]\n- ${MOBILE_RULE}`;
}

/**
 * 모든 최종 프롬프트 끝에 붙는 완성도 요구.
 * 대상이 중학생이라 기능의 많고 적음보다 겉모습이 예쁘고 멋있는 것이 더 중요하다.
 * 그래서 기능은 학생이 정한 것만 만들게 하되, 디자인과 움직임은 출시된 앱 수준으로 다듬게 한다.
 */
export const FINISH_BLOCK = `[완성도]
- 디자인이 가장 중요해. 중학생이 보고 예쁘다, 멋있다고 느낄 만큼 실제로 출시된 앱처럼 세련되게 꾸며 줘.
- 색 조합, 글자 크기, 여백, 아이콘과 그림을 정성껏 다듬고, 버튼을 누를 때의 반응과 화면이 바뀔 때의 부드러운 움직임(애니메이션)을 넣어 줘.
- 기능은 위에 적은 것만 만들고 새로운 기능을 더하지는 마. 대신 적힌 기능을 보기 좋고 쓰기 편하게 만드는 데 힘을 써 줘.
- 사진이나 그림이 필요한 곳에는 인터넷 이미지 주소를 쓰지 말고, 직접 그린 그림이나 이모지로 예쁘게 표현해 줘.
- 처음 열었을 때 화면이 비어 보이지 않도록 가상의 예시 내용을 3~4개 넣어 줘.
- 완성하면 내 기획을 어떻게 반영했는지 짧게 알려 줘.`;

/** 앱 이름 줄. 학생이 이름을 정하지 않았으면 AI에게 정해 달라고 한다. */
export function appNameLine(appName: string) {
  const name = appName.trim();
  return name ? `앱 이름은 “${name}”이야.` : "앱 이름은 네가 이 앱에 어울리게 정해서 넣어 줘.";
}

/**
 * 본문(앱 소개, 기능, 화면 순서, 디자인, 조건)에 앱 이름 줄과 고정 요구를 붙여 최종 프롬프트를 만든다.
 * AI가 쓴 본문이든 학생이 직접 합친 본문이든 똑같이 거치므로, 고정 요구는 빠지지 않는다.
 */
export function assembleFinal(body: string, appName: string) {
  return `${appNameLine(appName)}\n\n${ensureMobileRule(body.trim())}\n\n${FINISH_BLOCK}`;
}
