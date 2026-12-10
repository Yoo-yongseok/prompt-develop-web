/**
 * AI가 쓴 최종 프롬프트의 형식을 코드로 한 번 더 다듬는다.
 * 모델을 가벼운 것(Sonnet 등)으로 바꾸면 목록 표시를 빼먹거나 안내문 속 표현을 그대로 옮겨 적는 일이 생긴다.
 * 그런 실수는 모델에 다시 부탁하지 않고 여기서 고친다. 형식이 이미 맞으면 아무것도 바뀌지 않는다.
 */

const AI_MARK = "(AI 제안 기본값)";

/** 줄 앞의 목록 표시(-, •, *, 1., 1))를 떼어 낸다. */
function stripMarker(line: string) {
  return line.replace(/^\s*(?:[-•*·]|\d+[.)])\s+/, "").trim();
}

export function tidyFinalBody(body: string) {
  let section = "";
  const out: string[] = [];
  for (const raw of body.replace(/\r\n/g, "\n").split("\n")) {
    // 마크다운 기호는 쓰지 않기로 했다
    let line = raw.replace(/\*\*/g, "").replace(/^\s*#+\s*/, "").trimEnd();
    const head = /^\s*\[([^\]]+)\]\s*$/.exec(line);
    if (head) {
      section = head[1].trim();
      out.push(`[${section}]`);
      continue;
    }
    if (!line.trim()) {
      out.push("");
      continue;
    }
    if (section === "조건") {
      // "잘못된 입력 1:" 같은 머리말은 안내문의 표현이지 캔바에 줄 말이 아니다
      line = `- ${stripMarker(line).replace(/^잘못된\s*입력\s*\d*\s*[:：]\s*/, "")}`;
    } else if (section === "기능" || section === "디자인") {
      line = `- ${stripMarker(line)}`;
    }
    out.push(line);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** "AI가 채운 내용" 목록은 화면에서 이미 그 제목 아래에 보이므로 항목마다 표시를 되풀이하지 않는다. */
export function tidyAssumptions(items: string[]) {
  return items.map((s) => s.split(AI_MARK).join("").replace(/\s{2,}/g, " ").trim()).filter(Boolean);
}
