"use client";

import { useEffect, useState } from "react";

/**
 * AI의 답을 기다리는 동안 보여 주는 화면.
 * 통통 튀는 점, 단계별로 바뀌는 안내 문장, 차오르는 막대로 "지금 일하는 중"이라는 것을 알린다.
 *
 * 막대는 실제 진행률이 아니다. AI가 얼마나 남았는지 알려 주지 않기 때문에, 보통 걸리는 시간에 맞춰
 * 천천히 차오르다가 끝까지 가지 않고 멈춘다. 답이 오면 이 화면 자체가 사라진다.
 */
export function AiLoading({
  messages,
  expectedSeconds,
  note,
  compact = false,
}: {
  /** 순서대로 보여 줄 안내 문장 */
  messages: string[];
  /** 보통 걸리는 시간(초). 문장 전환과 막대 속도의 기준 */
  expectedSeconds: number;
  /** 아래에 작게 붙는 안내 */
  note?: string;
  /** 좁은 자리에서 쓰는 한 줄짜리 모양 */
  compact?: boolean;
}) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const t = window.setInterval(() => setElapsed((Date.now() - started) / 1000), 250);
    return () => window.clearInterval(t);
  }, []);

  // 예상 시간 동안 문장을 고르게 넘기고, 마지막 문장에서 멈춘다.
  const step = Math.min(messages.length - 1, Math.floor((elapsed / expectedSeconds) * messages.length));
  // 처음엔 빠르게, 갈수록 느리게 차오르고 92%를 넘지 않는다.
  const progress = Math.min(92, 100 * (1 - Math.exp((-1.8 * elapsed) / expectedSeconds)));

  return (
    <div
      role="status"
      aria-live="polite"
      className={
        compact
          ? "flex items-center gap-4 rounded-[20px] bg-accent px-5 py-4"
          : "rounded-[24px] bg-accent px-6 py-9 text-center sm:px-10 sm:py-12"
      }
    >
      <div className={compact ? "flex shrink-0 gap-1.5" : "flex justify-center gap-2.5"} aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={compact ? "ai-dot size-2.5 rounded-full bg-foreground" : "ai-dot size-4 rounded-full bg-foreground"}
            style={{ animationDelay: `${i * 0.16}s` }}
          />
        ))}
      </div>

      <div className={compact ? "min-w-0 flex-1" : ""}>
        {/* key를 바꿔 문장이 바뀔 때마다 살짝 떠오르게 한다 */}
        <p key={step} className={compact ? "ai-msg font-bold" : "ai-msg mt-6 text-xl font-extrabold tracking-[-0.01em] sm:text-2xl"}>
          {messages[step]}
        </p>

        {!compact && (
          <>
            <div className="mx-auto mt-6 h-2.5 max-w-[420px] overflow-hidden rounded-full bg-background" aria-hidden="true">
              <div
                className="h-full rounded-full bg-foreground transition-[width] duration-300 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>
            {note && <p className="mt-4 text-sm text-muted-foreground">{note}</p>}
          </>
        )}
      </div>
    </div>
  );
}
