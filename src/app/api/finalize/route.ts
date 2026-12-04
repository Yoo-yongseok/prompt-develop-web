import { z } from "zod";
import { findPersonalInfo, guard, jsonError } from "@/lib/guard";
import { describeError, hasApiKey } from "@/lib/llm/client";
import { finalizePrompt } from "@/lib/llm/finalize";

export const maxDuration = 120;

const Body = z.object({
  prompt: z.string().trim().min(10).max(4000),
  flow: z.string().trim().min(10).max(1500),
  appName: z.string().trim().max(30).optional(),
  design: z.string().trim().max(600).optional(),
});

/** 3단계: 정한 기능과 이용 순서를 받아 최종 프롬프트로 정리한다. */
export async function POST(request: Request) {
  if (!hasApiKey()) return jsonError(503, "AI가 아직 연결되지 않았어요.");

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "프롬프트와 이용 순서를 각각 10자 이상 써 주세요.");

  const personal = findPersonalInfo(parsed.data.prompt + "\n" + parsed.data.flow + "\n" + (parsed.data.appName ?? ""));
  if (personal) {
    return jsonError(400, `${personal}로 보이는 내용이 있어요. 개인정보는 지우고 다시 시도해 주세요.`);
  }

  const allowed = guard(request, "finalize");
  if (!allowed.ok) return jsonError(allowed.status, allowed.message);

  try {
    // 학생의 글은 로그나 저장소에 남기지 않는다.
    const result = await finalizePrompt(
      parsed.data.prompt,
      parsed.data.flow,
      parsed.data.appName ?? "",
      parsed.data.design ?? "",
    );
    if (!result.ok) {
      return jsonError(
        502,
        result.reason === "refused"
          ? "AI가 이 내용으로는 도와줄 수 없다고 답했어요. 내용을 확인해 주세요."
          : "AI의 답을 끝까지 받지 못했어요. 다시 시도해 주세요.",
        result.reason !== "refused",
      );
    }
    return Response.json(result.data);
  } catch (error) {
    const { status, message, retryable } = describeError(error);
    return jsonError(status, message, retryable);
  }
}
