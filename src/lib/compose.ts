/**
 * 학생이 단계마다 정한 내용을 프롬프트의 조각으로 바꾸는 함수들.
 * AI를 부르지 않는다. "내가 작성하기"만으로도 최종 프롬프트가 완성되게 하는 부분이다.
 */
import { findMain, findPoint, hexOfName, type ColorOption } from "@/content/design";
import type { Feature } from "@/lib/llm/protocol";
import { assembleFinal, MOBILE_RULE } from "@/lib/llm/protocol";
import type { MakerData } from "@/lib/storage";

/** 받침이 있으면 "을", 없으면 "를". 한글이 아니면 "을(를)". */
function eulReul(word: string) {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (Number.isNaN(code) || code < 0xac00 || code > 0xd7a3) return "을(를)";
  return (code - 0xac00) % 28 === 0 ? "를" : "을";
}

/** 1단계 내용으로 만드는 앱 소개 문장 */
export function introFrom(who: string, problem: string) {
  const w = who.trim();
  const p = problem.trim();
  if (!w && !p) return "";
  const first = w ? `${w}${eulReul(w)} 위한 앱을 만들어줘.` : "앱을 만들어줘.";
  return p ? `${first} 해결하고 싶은 문제는 이거야: ${p}` : first;
}

/** AI가 제안한 기능 중 고른 것으로 프롬프트를 만든다 */
export function composeFromChosen(intro: string, chosen: Feature[]) {
  const lines = [intro.trim()];
  if (chosen.length) {
    lines.push("", "[기능]");
    for (const f of chosen) lines.push(`- ${f.name}${f.detail ? `: ${f.detail}` : ""}`);
  }
  return lines.join("\n").trim();
}

/** 2단계의 결과: 앱 소개와 기능 */
export function step2Prompt(d: MakerData) {
  if (d.mode2 === "ai") return d.prompt.trim();
  const features = d.selfFeatures.map((f) => f.trim()).filter(Boolean);
  const intro = introFrom(d.who, d.problem);
  if (!features.length) return "";
  return [intro, "", "[기능]", ...features.map((f) => `- ${f}`)].join("\n").trim();
}

/** 3단계의 결과: 앱을 쓰는 순서 */
export function flowText(d: MakerData) {
  if (d.mode3 === "ai") return d.flow.trim();
  return d.screens
    .filter((s) => s.name.trim() || s.content.trim())
    .map((s, i) => `${i + 1}. ${s.name.trim() || `화면 ${i + 1}`}${s.content.trim() ? `: ${s.content.trim()}` : ""}`)
    .join("\n");
}

/** 고른 색. hex가 비어 있으면 사전에 없는 이름이라 화면에 칠해 보여 줄 수 없다. */
export type Picked = { name: string; hex: string };

/** 직접 적은 색이 있으면 그것을, 없으면 보기에서 고른 색을 돌려준다. "#7ED957"처럼 색 코드를 적으면 칠할 수 있다. */
export function pickedColor(option: ColorOption | undefined, custom: string): Picked | undefined {
  const c = custom.trim();
  if (c) {
    const m = /^#?([0-9a-f]{6})$/i.exec(c);
    if (m) return { name: `#${m[1].toUpperCase()}`, hex: `#${m[1].toUpperCase()}` };
    return { name: c, hex: hexOfName(c) };
  }
  return option ? { name: option.name, hex: option.hex } : undefined;
}

export const mainPicked = (d: MakerData) => pickedColor(findMain(d.mainColor), d.mainCustom);
export const pointPicked = (d: MakerData) => pickedColor(findPoint(d.pointColor), d.pointCustom);

const colorText = (c: Picked) => (c.hex && c.hex !== c.name ? `${c.name} (${c.hex})` : c.name);

/** 색을 AI에게 맡겼을 때 최종 프롬프트에 들어가는 문장. 이 사이트에서는 AI를 부르지 않는다. */
export const COLOR_BY_AI = "- 색: 메인 색과 포인트 색은 네가 이 앱의 주제와 쓰는 사람에게 어울리게 골라 줘.";

/** 4단계의 결과: 학생이 고른 색과 분위기. "AI에게 맡기기"면 색을 맡긴다는 문장이 들어간다. */
export function designLines(d: MakerData) {
  const lines: string[] = [];
  if (d.mode4 === "ai") {
    lines.push(COLOR_BY_AI);
  } else {
    const main = mainPicked(d);
    const point = pointPicked(d);
    if (main) lines.push(`- 메인 색: ${colorText(main)}. 화면의 넓은 바탕에 쓴다.`);
    if (point) lines.push(`- 포인트 색: ${colorText(point)}. 버튼과 강조할 곳에 쓴다.`);
  }
  if (d.mood) lines.push(`- 분위기: ${d.mood} 느낌`);
  return lines;
}

/** AI 없이 최종 프롬프트를 조립한다. 앱 이름, 모바일 조건, 완성도 요구는 assembleFinal이 붙인다. */
export function selfFinal(d: MakerData) {
  const design = designLines(d);
  const body = [
    step2Prompt(d),
    "",
    "[화면과 이용 순서]",
    flowText(d),
    "",
    "[디자인]",
    ...(design.length ? design : ["- 색과 분위기는 네가 이 앱에 어울리게 정해 줘."]),
    "",
    "[조건]",
    `- ${MOBILE_RULE}`,
    "- 모든 버튼이 실제로 작동할 것",
    "- 한국어로 만들 것",
    "- 이름이나 연락처 같은 개인정보를 입력받지 않을 것",
  ].join("\n");
  return assembleFinal(body, d.appName);
}
