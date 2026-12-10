"use client";

import { useEffect, useRef, useState } from "react";
import { Check, type LucideIcon, Clapperboard, Coffee, Copy, Download, Dumbbell, ExternalLink, Gamepad2, GraduationCap, Leaf, Lightbulb, Music, PawPrint, PiggyBank, Plane, Shirt, Sofa, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AiLoading } from "@/components/ai-loading";
import { careers, noCareerYet } from "@/content/careers";
import { mainColors, moods, pointColors, textOn, type ColorOption } from "@/content/design";
import { featureIdeas, screenTemplates } from "@/content/templates";
import {
  composeFromChosen,
  designLines,
  flowText,
  introFrom,
  mainPicked,
  pickedColor,
  pointPicked,
  selfFinal,
  step2Prompt,
  type Picked,
} from "@/lib/compose";
import type { Feature } from "@/lib/llm/protocol";
import {
  clearMaker,
  copyText,
  downloadText,
  emptyMaker,
  FINAL_AI_LIMIT,
  isEmpty,
  loadMaker,
  saveMaker,
  type MakerData,
  type Mode,
} from "@/lib/storage";
import {
  fetchStatus,
  getClassCode,
  requestFinalize,
  requestFlow,
  requestSuggest,
  setClassCode,
  StudioApiError,
} from "@/lib/studio-api";
import { cn } from "@/lib/utils";

const CANVA_AI_URL = "https://www.canva.com/ai";

const icons: Record<string, LucideIcon> = {
  Dumbbell,
  Gamepad2,
  PawPrint,
  Coffee,
  PiggyBank,
  Shirt,
  Music,
  GraduationCap,
  Sofa,
  Leaf,
  Plane,
  Clapperboard,
};

const inputClass = "input h-14 w-full";

function askTemplate(who: string, problem: string) {
  return `이 앱을 쓸 사람: ${who.trim()}\n해결하고 싶은 문제: ${problem.trim()}\n\n이 문제를 해결하려면 어떤 기능이 있으면 좋을지 제안해 줘.`;
}

function buildTxt(d: MakerData) {
  const field = careers.find((c) => c.id === d.fieldId)?.field;
  const day = new Date().toLocaleDateString("ko-KR");
  const design = designLines(d);
  return [
    `Prompt Lab 기록 (${day})`,
    "",
    "■ 1단계: 내가 찾은 문제",
    ...(field ? [`분야: ${field}`] : []),
    `누가 쓰는 앱: ${d.who.trim() || "(쓰지 않음)"}`,
    `해결할 문제: ${d.problem.trim() || "(쓰지 않음)"}`,
    "",
    "■ 2단계: 내가 정한 기능",
    step2Prompt(d) || "(정하지 않음)",
    "",
    "■ 3단계: 앱을 쓰는 순서",
    flowText(d) || "(쓰지 않음)",
    "",
    "■ 4단계: 디자인",
    ...(design.length ? design : ["(AI에게 맡김)"]),
    "",
    `앱 이름: ${d.appName.trim() || "(AI가 정하도록 맡김)"}`,
    "",
    "■ 최종 프롬프트 (Canva Code에 붙여 넣기)",
    d.finalPrompt.trim() || "(아직 없음)",
    "",
  ].join("\n");
}

/* ───────────── 작은 부품들 ───────────── */

function StepHead({ n, title, sub }: { n: number; title: string; sub: string }) {
  return (
    <div>
      <p className="step-tag">{n}단계</p>
      <h2 id={`step${n}`} className="step-title">
        {title}
      </h2>
      <p className="mt-3 text-lg text-muted-foreground">{sub}</p>
    </div>
  );
}

const stepNames = ["문제 찾기", "기능 정하기", "화면 순서", "디자인", "완성하기"];

/** 화면 위에 붙어 있는 단계 표시. 지금 어디인지 보여 주고, 눌러서 다른 단계로 갈 수 있다. */
function Stepper({ step, onGo }: { step: number; onGo: (n: number) => void }) {
  return (
    <nav aria-label="단계" className="sticky top-[60px] z-30 -mx-5 bg-background px-5 pb-3 pt-4 sm:top-[68px] sm:-mx-8 sm:px-8">
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {stepNames.map((name, i) => {
          const n = i + 1;
          const now = n === step;
          return (
            <li key={name}>
              <button
                type="button"
                aria-current={now ? "step" : undefined}
                onClick={() => onGo(n)}
                className="group block w-full rounded-lg pb-1 text-left"
              >
                <span
                  className={cn("block h-1.5 rounded-full transition-colors duration-200", n <= step ? "bg-sky" : "bg-border")}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "mt-2 block truncate text-sm font-bold transition-colors duration-150",
                    now ? "text-foreground" : "text-[#8b95a1] group-hover:text-foreground",
                  )}
                >
                  <span className="sm:hidden">{n}</span>
                  <span className="hidden sm:inline">
                    {n}. {name}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** 단계마다 있는 두 개의 버튼: 내가 작성하기 / 도움 받기 */
function ModeTabs({
  value,
  onChange,
  helpLabel = "AI 도움 받기",
}: {
  value: Mode;
  onChange: (m: Mode) => void;
  helpLabel?: string;
}) {
  const tabs: [Mode, string][] = [
    ["self", "내가 작성하기"],
    ["ai", helpLabel],
  ];
  return (
    <div role="tablist" aria-label="작성 방법" className="seg mt-8 max-w-[440px]">
      {tabs.map(([mode, label]) => (
        <button key={mode} role="tab" type="button" aria-selected={value === mode} onClick={() => onChange(mode)}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** 프롬프트 쓰는 법을 알려 주는 짧은 도움말. 아쉬운 예와 좋은 예를 나란히 보여 준다. */
function Tip({ rule, weak, good }: { rule: string; weak: string; good: string }) {
  // 읽는 곳은 옅은 파란 면, 쓰는 곳은 회색 틀에 흰 칸. 안에 상자를 두지 않아 입력 칸으로 보이지 않게 한다.
  return (
    <div className="mt-7 rounded-[24px] bg-accent p-6 sm:p-7">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-background px-3 py-1 text-sm font-bold text-sky">
        <Lightbulb className="size-4" strokeWidth={2.5} aria-hidden="true" />
        쓰는 법
      </p>
      <p className="mt-3 text-xl font-bold leading-snug">{rule}</p>
      <dl className="mt-5 space-y-3 border-t border-sky/15 pt-5">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-3">
          <dt className="w-fit shrink-0 rounded-md text-center sm:w-[4.75rem] bg-background px-2 py-0.5 text-sm font-bold text-muted-foreground">
            아쉬운 예
          </dt>
          <dd className="text-muted-foreground line-through decoration-muted-foreground/60">{weak}</dd>
        </div>
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-3">
          <dt className="w-fit shrink-0 rounded-md text-center sm:w-[4.75rem] bg-sky px-2 py-0.5 text-sm font-bold text-white">좋은 예</dt>
          <dd className="font-semibold">{good}</dd>
        </div>
      </dl>
    </div>
  );
}

function SubTitle({ children, htmlFor, className }: { children: React.ReactNode; htmlFor?: string; className?: string }) {
  const Tag = htmlFor ? "label" : "h3";
  return (
    <Tag htmlFor={htmlFor} className={cn("sub-title block", className)}>
      <span>{children}</span>
    </Tag>
  );
}

function AiOff() {
  return (
    <p className="mt-6 rounded-[20px] bg-card px-6 py-5 leading-relaxed">
      지금은 AI가 연결되어 있지 않아요. <b>내가 작성하기</b>로 진행해 주세요.
    </p>
  );
}

/** 색 하나를 고르는 버튼. 실제 색을 칠해서 보여 준다. */
function Swatches({
  label,
  hint,
  options,
  value,
  onPick,
  custom,
  onCustom,
}: {
  label: string;
  hint: string;
  options: ColorOption[];
  value: string;
  onPick: (id: string) => void;
  /** 보기에 없는 색을 직접 적은 글 */
  custom: string;
  onCustom: (v: string) => void;
}) {
  const id = `custom-${label.replace(/\s/g, "")}`;
  const shown = pickedColor(undefined, custom)?.hex ?? "";
  return (
    <div>
      <p className="text-lg font-bold">{label}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>
      <div role="group" aria-label={label} className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
        {options.map((c) => {
          const on = c.id === value;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(on ? "" : c.id)}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-xl border-2 p-2 transition-colors duration-150",
                on ? "border-sky bg-accent" : "border-transparent hover:bg-card",
              )}
            >
              <span
                className="grid h-12 w-full place-items-center rounded-lg border border-black/15"
                style={{ background: c.hex, color: textOn(c.hex) }}
              >
                {on && <Check className="size-6" strokeWidth={3} aria-hidden="true" />}
              </span>
              <span className="text-sm font-semibold">{c.name}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label htmlFor={id} className="text-sm font-bold">
          보기에 없는 색
        </label>
        <input
          id={id}
          value={custom}
          onChange={(e) => onCustom(e.target.value)}
          maxLength={20}
          placeholder="예: 연두색"
          className="input h-12 w-44"
        />
        <label className="chip flex h-12 cursor-pointer items-center gap-2 text-sm">
          <span
            className="size-5 rounded-full border border-black/15"
            style={{ background: shown || "#FFFFFF" }}
            aria-hidden="true"
          />
          색상표에서 고르기
          <input
            type="color"
            value={shown ? shown.toLowerCase() : "#ffffff"}
            onChange={(e) => onCustom(e.target.value.toUpperCase())}
            className="sr-only"
            aria-label={`${label} 색상표`}
          />
        </label>
      </div>
    </div>
  );
}

/** 고른 두 색이 앱에서 어떻게 보일지 간단히 보여 준다. 실제 앱 화면이 아니라 색 조합 미리 보기다. */
function DesignPreview({ main, point, mood }: { main?: Picked; point?: Picked; mood: string }) {
  const describe = (c?: Picked) =>
    !c ? "아직 고르지 않음" : !c.hex ? `${c.name} (미리 보기 없음)` : c.hex === c.name ? c.hex : `${c.name} ${c.hex}`;
  const bg = main?.hex || "#FFFFFF";
  const fg = textOn(bg);
  const pt = point?.hex || "#9AA3B3";
  const dark = fg === "#FFFFFF";
  return (
    <div className="rounded-[24px] bg-card p-5 sm:p-6">
      <p className="text-sm font-bold text-muted-foreground">색 조합 미리 보기</p>
      <div
        className="mx-auto mt-4 w-full max-w-[250px] rounded-[30px] border-[6px] border-[#17181C] p-4"
        style={{ background: bg, color: fg }}
        aria-hidden="true"
      >
        <p className="text-lg font-extrabold">내 앱</p>
        <p className="text-sm opacity-75">{mood ? `${mood} 느낌` : "분위기는 아직 고르지 않았어요"}</p>
        <div
          className="mt-3 rounded-2xl p-3"
          style={{
            background: dark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.75)",
            border: `1px solid ${dark ? "rgba(255,255,255,0.18)" : "rgba(14,23,48,0.1)"}`,
          }}
        >
          <p className="text-sm font-bold">오늘의 기록</p>
          <div
            className="mt-2 h-2 w-full rounded-full"
            style={{ background: dark ? "rgba(255,255,255,0.2)" : "rgba(14,23,48,0.1)" }}
          >
            <div className="h-2 w-3/5 rounded-full" style={{ background: pt }} />
          </div>
        </div>
        <div className="mt-3 rounded-full py-2.5 text-center text-sm font-bold" style={{ background: pt, color: textOn(pt) }}>
          버튼
        </div>
      </div>
      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex items-start gap-2">
          <span className="mt-1 size-4 shrink-0 rounded border border-black/15" style={{ background: bg }} aria-hidden="true" />
          <dt className="shrink-0 whitespace-nowrap font-bold">메인 색</dt>
          <dd className="text-muted-foreground">{describe(main)}</dd>
        </div>
        <div className="flex items-start gap-2">
          <span className="mt-1 size-4 shrink-0 rounded border border-black/15" style={{ background: pt }} aria-hidden="true" />
          <dt className="shrink-0 whitespace-nowrap font-bold">포인트 색</dt>
          <dd className="text-muted-foreground">{describe(point)}</dd>
        </div>
      </dl>
    </div>
  );
}

/* ───────────── 본체 ───────────── */

export function PromptMaker() {
  const [data, setData] = useState<MakerData>(emptyMaker);
  const [ready, setReady] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "failed">("idle");

  const [ai, setAi] = useState<{ aiReady: boolean; codeRequired: boolean } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"" | "suggest" | "flow" | "final">("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [custom, setCustom] = useState("");
  const [confirm, setConfirm] = useState<"" | "fill" | "draft" | "clear" | "reset">("");

  const aborter = useRef<AbortController | null>(null);
  const finalRef = useRef<HTMLTextAreaElement>(null);

  // 브라우저에 저장된 내용 불러오기, AI 사용 가능 여부 확인
  useEffect(() => {
    setData(loadMaker());
    setCode(getClassCode());
    setReady(true);
    fetchStatus().then(setAi);
    aborter.current = new AbortController();
    return () => aborter.current?.abort();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => {
      if (isEmpty(data)) {
        clearMaker();
        setSaveState("idle");
        return;
      }
      setSaveState(saveMaker(data) ? "saved" : "failed");
    }, 500);
    return () => window.clearTimeout(t);
  }, [data, ready]);

  const patch = (p: Partial<MakerData>) => setData((d) => ({ ...d, ...p }));

  // 단계가 바뀔 때 새 화면이 들어오는 방향. 앞으로 가면 오른쪽에서, 뒤로 가면 왼쪽에서 들어온다.
  const [dir, setDir] = useState<"" | "next" | "prev">("");

  /**
   * 2단계 "AI에게 보낼 글"이 비어 있으면 1단계 내용을 미리 넣어 준다.
   * 학생이 이미 쓴 글이 있으면 건드리지 않는다. 다시 불러오려면 "1단계 내용 가져오기"를 누른다.
   */
  function autoAsk(): Partial<MakerData> {
    const ready = data.who.trim().length >= 2 && data.problem.trim().length >= 5;
    return ready && !data.ask.trim() ? { ask: askTemplate(data.who, data.problem) } : {};
  }

  function go(n: number) {
    const to = Math.min(5, Math.max(1, n));
    if (to === data.step) return;
    setDir(to > data.step ? "next" : "prev");
    patch({ step: to, ...(to === 2 && data.mode2 === "ai" ? autoAsk() : {}) });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  /** 이전·다음 버튼: 눌린 모양이 보인 뒤에 화면이 넘어가도록 아주 잠깐 기다린다. */
  function pressGo(n: number) {
    window.setTimeout(() => go(n), 110);
  }

  const aiReady = ai?.aiReady ?? false;
  const needCode = Boolean(ai?.codeRequired) && !code.trim();
  // 수업 코드를 넣지 않아 AI 버튼이 꺼져 있을 때, 버튼 옆에 이유를 알려 준다.
  const codeNote = needCode ? (
    <p className="text-sm font-semibold text-sky">화면 맨 위에 수업 코드를 입력해 주세요.</p>
  ) : null;
  const career = careers.find((c) => c.id === data.fieldId);
  const step1Done = data.who.trim().length >= 2 && data.problem.trim().length >= 5;
  const prompt2 = step2Prompt(data);
  const flow3 = flowText(data);
  const main = mainPicked(data);
  const point = pointPicked(data);
  const canFinish = prompt2.length >= 10 && flow3.length >= 10;
  const signal = () => aborter.current?.signal;

  /** AI 호출의 공통 처리: 동시에 하나만, 오류는 그 단계 아래에 보여 준다. */
  async function run(kind: "suggest" | "flow" | "final", job: () => Promise<void>) {
    if (busy) return;
    setBusy(kind);
    setErrors((e) => ({ ...e, [kind]: "" }));
    try {
      setClassCode(code.trim());
      await job();
    } catch (e) {
      if (e instanceof StudioApiError && e.status === 401) {
        setCode("");
        setClassCode("");
      }
      setErrors((x) => ({ ...x, [kind]: e instanceof Error ? e.message : "다시 시도해 주세요." }));
    } finally {
      setBusy("");
    }
  }

  /* 2단계 */
  function fillAsk(force = false) {
    if (!force && data.ask.trim()) return setConfirm("fill");
    setConfirm("");
    patch({ ask: askTemplate(data.who, data.problem) });
  }

  const suggest = () =>
    run("suggest", async () => {
      const s = await requestSuggest(data.ask.trim(), code.trim(), signal());
      setData((d) => ({ ...d, suggestion: s, chosen: [], prompt: composeFromChosen(s.intro, []) }));
    });

  function toggle(f: Feature) {
    setData((d) => {
      const on = d.chosen.some((c) => c.name === f.name);
      const chosen = on ? d.chosen.filter((c) => c.name !== f.name) : [...d.chosen, f];
      return { ...d, chosen, prompt: composeFromChosen(d.suggestion?.intro ?? introFrom(d.who, d.problem), chosen) };
    });
  }

  function addCustom() {
    const name = custom.trim();
    if (!name) return;
    setCustom("");
    if (!data.chosen.some((c) => c.name === name)) toggle({ name, detail: "", reason: "" });
  }

  function setSelfFeature(i: number, value: string) {
    setData((d) => ({ ...d, selfFeatures: d.selfFeatures.map((f, k) => (k === i ? value : f)) }));
  }

  function addIdea(idea: string) {
    const i = data.selfFeatures.findIndex((f) => !f.trim());
    if (i === -1) {
      toast.info("기능 칸 세 개가 모두 찼어요. 바꿀 칸을 비우고 다시 눌러 주세요.");
      return;
    }
    setSelfFeature(i, idea);
  }

  /* 3단계 */
  function setScreen(i: number, key: "name" | "content", value: string) {
    setData((d) => ({ ...d, screens: d.screens.map((s, k) => (k === i ? { ...s, [key]: value } : s)) }));
  }

  function applyTemplate(id: string) {
    const t = screenTemplates.find((x) => x.id === id);
    if (t) patch({ screens: t.screens.map(([name, content]) => ({ name, content })) });
  }

  const screensEmpty = data.screens.every((x) => !x.name.trim() && !x.content.trim());

  function clearScreens() {
    setConfirm("");
    patch({ screens: data.screens.map(() => ({ name: "", content: "" })) });
  }

  function draftFlow(force = false) {
    if (!force && data.flow.trim()) return setConfirm("draft");
    setConfirm("");
    return run("flow", async () => {
      const { steps } = await requestFlow(prompt2, code.trim(), signal());
      patch({ flow: steps.map((s, i) => `${i + 1}. ${s}`).join("\n") });
    });
  }

  /* 5단계 */
  function showFinal() {
    window.setTimeout(() => finalRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  }

  function finishSelf() {
    patch({ result: null, finalPrompt: selfFinal(data) });
    showFinal();
  }

  const finalLeft = Math.max(0, FINAL_AI_LIMIT - data.finalCount);

  const finishAi = () =>
    run("final", async () => {
      if (finalLeft <= 0) return;
      const r = await requestFinalize(
        { prompt: prompt2, flow: flow3, appName: data.appName.trim(), design: designLines(data).join("\n") },
        code.trim(),
        signal(),
      );
      // 성공했을 때만 횟수를 센다. 오류로 실패한 시도는 세지 않는다.
      setData((d) => ({ ...d, result: r, finalPrompt: r.finalPrompt, finalCount: d.finalCount + 1 }));
      showFinal();
    });

  async function copyFinal() {
    const ok = await copyText(data.finalPrompt);
    if (ok) toast.success("최종 프롬프트를 복사했어요");
    else toast.error("복사하지 못했어요. 글을 직접 선택해 Ctrl+C로 복사해 주세요.");
  }

  function download() {
    downloadText("prompt-lab-내-프롬프트.txt", buildTxt(data));
    toast.success("TXT 파일을 내려받았어요");
  }

  function reset() {
    clearMaker();
    setData(emptyMaker);
    setConfirm("");
    setSaveState("idle");
    setErrors({});
    toast.success("이 브라우저에 저장된 내용을 지웠어요");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const customChosen = data.chosen.filter((c) => !data.suggestion?.features.some((f) => f.name === c.name));
  const errorBox = (kind: string) =>
    errors[kind] ? (
      <p role="alert" className="mt-4 rounded-xl border border-destructive/60 px-5 py-4 leading-relaxed">
        {errors[kind]}
      </p>
    ) : null;

  return (
    <div>
      <Stepper step={data.step} onGo={go} />
      <div className="pt-8 lg:pt-12">
      {aiReady && ai?.codeRequired && (
        <div className="mb-10 flex flex-wrap items-center gap-3 rounded-[20px] bg-card p-5">
          <label htmlFor="class-code" className="font-semibold">
            수업 접속 코드
          </label>
          <input
            id="class-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            placeholder="선생님이 알려 준 코드"
            className="input h-12 w-64 bg-background"
          />
          <span className="text-sm text-muted-foreground">AI 도움 받기를 쓸 때 필요해요.</span>
        </div>
      )}

      {/* ───── 1단계: 문제 찾기 ───── */}
      <section aria-labelledby="step1" hidden={data.step !== 1} className="step-page" data-dir={dir}>
        <StepHead n={1} title="문제 찾기" sub="누가, 무엇 때문에 불편한지 정해요." />
        <ModeTabs value={data.mode1} onChange={(m) => patch({ mode1: m })} helpLabel="예시에서 고르기" />

        {data.mode1 === "self" ? (
          <Tip
            rule="누가, 어떤 상황에서, 무엇 때문에 불편한지를 한 문장에 담아요."
            weak="공부 앱"
            good="시험 전에 외운 내용을 확인하고 싶은데 혼자서는 문제를 내기 어렵다."
          />
        ) : (
          <>
            <div
              role="group"
              aria-label="진로 분야"
              className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 "
            >
              {careers.map((c) => {
                const Icon = icons[c.icon];
                const on = c.id === data.fieldId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => patch({ fieldId: on ? "" : c.id })}
                    className={cn(
                      "press flex items-center gap-2.5 rounded-2xl px-4 py-4 text-left font-semibold transition-colors duration-150",
                      on ? "bg-primary text-primary-foreground" : "bg-card hover:bg-border",
                    )}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    {c.field}
                  </button>
                );
              })}
            </div>

            {career ? (
              // 예시는 옅은 파란 바탕의 구역에 흰 카드로 올려, 아래 입력칸과 한눈에 구분되게 한다.
              <div className="mt-6 rounded-[24px] bg-accent p-5 sm:p-7 lg:p-8">
                <h3 className="text-2xl font-extrabold tracking-[-0.015em] lg:text-[1.75rem]">
                  {career.field}에서 이런 문제는 어때요?
                </h3>
                <p className="mt-1.5">
                  하나를 누르면 아래 칸에 들어가요. 다시 누르면 취소돼요. 관련 직업: {career.jobs.join(", ")}
                </p>
                <div className="mt-5 grid gap-3 lg:grid-cols-3 lg:gap-4">
                  {career.situations.map((s) => {
                    const on = data.who === s.who && data.problem === s.problem;
                    return (
                      <button
                        key={s.problem}
                        type="button"
                        aria-pressed={on}
                        // 고른 예시를 한 번 더 누르면 선택이 풀리고 아래 칸도 비워진다.
                        onClick={() => patch(on ? { who: "", problem: "" } : { who: s.who, problem: s.problem })}
                        className={cn(
                          "flex h-full flex-col rounded-[20px] border-2 bg-background p-5 text-left transition-colors duration-150 lg:p-6",
                          on ? "border-sky" : "border-transparent hover:border-input",
                        )}
                      >
                        <span className="flex items-center justify-between gap-3">
                          <span className="rounded-lg bg-accent px-2.5 py-1 text-sm font-bold text-sky">{s.who}</span>
                          <span
                            className={cn(
                              "grid size-7 shrink-0 place-items-center rounded-full border-2",
                              on ? "border-sky bg-sky text-white" : "border-input",
                            )}
                            aria-hidden="true"
                          >
                            {on && <Check className="size-4" strokeWidth={3.5} />}
                          </span>
                        </span>
                        <span className="mt-4 block text-lg font-semibold leading-[1.55]">{s.problem}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="mt-6 text-muted-foreground">
                분야를 고르면 예시가 나와요. 되고 싶은 직업이 아직 없다면 이것부터 떠올려 보세요:{" "}
                {noCareerYet.join(", ")}.
              </p>
            )}
          </>
        )}

        <SubTitle className="mt-12">내 앱은 이렇게 정해요</SubTitle>
        <div className="write-box mt-5 grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div>
            <label htmlFor="who" className="font-bold">
              누가 쓰는 앱인가요?
            </label>
            <input
              id="who"
              value={data.who}
              onChange={(e) => patch({ who: e.target.value })}
              maxLength={80}
              placeholder="예: 운동을 막 시작한 학생"
              className={cn(inputClass, "mt-2")}
            />
          </div>
          <div>
            <label htmlFor="problem" className="font-bold">
              어떤 문제를 해결하나요?
            </label>
            <textarea
              id="problem"
              value={data.problem}
              onChange={(e) => patch({ problem: e.target.value })}
              rows={3}
              maxLength={300}
              placeholder="예: 운동을 시작해도 얼마나 했는지 눈에 보이지 않아 금방 그만두게 된다."
              className="field mt-2"
            />
          </div>
        </div>
        <p className="mt-2 flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
          <span>이름, 연락처 같은 개인정보는 쓰지 마세요.</span>
          <span aria-live="polite">
            {saveState === "saved" && "자동 저장됨"}
            {saveState === "failed" && "자동 저장이 안 돼요. 끝나면 TXT로 내려받으세요."}
          </span>
        </p>
      </section>

      {/* ───── 2단계: 기능 정하기 ───── */}
      <section aria-labelledby="step2" hidden={data.step !== 2} className="step-page" data-dir={dir}>
        <StepHead n={2} title="기능 정하기" sub="문제를 해결하려면 앱이 무엇을 할 수 있어야 하는지 정해요." />
        <ModeTabs value={data.mode2} onChange={(m) => patch({ mode2: m, ...(m === "ai" ? autoAsk() : {}) })} />

        {data.mode2 === "self" ? (
          <>
            <Tip
              rule="기능은 ‘무엇을 하면 무엇이 보이는지’까지 써요."
              weak="기록"
              good="금액을 입력하고 기록하기를 누르면 아래 목록에 추가된다."
            />
            <SubTitle className="mt-10">꼭 필요한 기능을 적어 보세요</SubTitle>
            <p className="mt-1.5 text-muted-foreground">한 개만 적어도 돼요. 두세 개면 충분해요.</p>
            <div className="write-box mt-4">
            <div className="space-y-3">
              {data.selfFeatures.map((f, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <label htmlFor={`sf${i}`} className="sr-only">
                    기능 {i + 1}
                  </label>
                  <input
                    id={`sf${i}`}
                    value={f}
                    onChange={(e) => setSelfFeature(i, e.target.value)}
                    maxLength={120}
                    placeholder={
                      i === 0 ? "예: 금액을 입력하고 기록하기를 누르면 목록에 추가된다" : "(선택) 기능을 하나 더 적어도 돼요"
                    }
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
            <p className="mt-6 font-bold">무엇을 쓸지 모르겠다면 눌러 보세요</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {featureIdeas.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => addIdea(idea)}
                  className="chip"
                >
                  {idea}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">빈 칸에 들어가요. 들어간 뒤 내 앱에 맞게 고쳐 쓰세요.</p>
            </div>
          </>
        ) : !aiReady && ai ? (
          <AiOff />
        ) : (
          <>
            <div className="write-box mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <label htmlFor="ask" className="font-bold">
                AI에게 보낼 글
              </label>
              <button type="button" onClick={() => fillAsk()} disabled={!step1Done} className="btn-quiet btn-sm">
                1단계 내용 가져오기
              </button>
            </div>
            {confirm === "fill" && (
              <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-accent px-4 py-3 text-sm">
                <span>지금 쓴 글이 1단계 내용으로 바뀌어요.</span>
                <button type="button" className="font-bold underline" onClick={() => fillAsk(true)}>
                  바꾸기
                </button>
                <button type="button" className="underline" onClick={() => setConfirm("")}>
                  취소
                </button>
              </div>
            )}
            <textarea
              id="ask"
              value={data.ask}
              onChange={(e) => patch({ ask: e.target.value })}
              rows={6}
              maxLength={1500}
              placeholder="누가 쓰는 앱인지, 어떤 문제를 해결하고 싶은지 써 주세요."
              className="field mt-3"
            />
            <p className="mt-2 text-sm text-muted-foreground">
              지금은 어떻게 하고 있는지, 왜 불편한지를 한두 문장 더 쓰면 더 잘 맞는 기능을 제안받아요.
            </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={suggest}
              disabled={data.ask.trim().length < 10 || Boolean(busy) || needCode}
              className="btn-primary"
            >
              {busy === "suggest" ? "AI가 읽는 중…" : data.suggestion ? "다시 제안받기" : "기능 제안받기"}
            </button>
              {codeNote}
            </div>
            {errorBox("suggest")}

            {busy === "suggest" && (
              <div className="mt-6">
                <AiLoading
                  expectedSeconds={15}
                  messages={[
                    "AI가 내 글을 읽고 있어요",
                    "문제를 해결할 기능을 떠올리는 중이에요",
                    "기능을 다섯 가지로 정리하고 있어요",
                    "거의 다 됐어요",
                  ]}
                  note="보통 10~20초 걸려요. 여럿이 함께 누르면 조금 더 걸려요."
                />
              </div>
            )}

            {busy !== "suggest" && data.suggestion && (
              <>
                <p className="mt-8 rounded-[20px] bg-accent px-6 py-5 text-lg leading-[1.6]">{data.suggestion.praise}</p>
                <SubTitle className="mt-10">쓸 기능을 골라 보세요</SubTitle>
                <p className="mt-1.5 text-muted-foreground">
                  전부 고르지 않아도 돼요. 두세 개에 집중하면 만들기 쉬워요. 지금 {data.chosen.length}개 골랐어요.
                </p>
                <ul className="mt-4 space-y-3">
                  {data.suggestion.features.map((f) => {
                    const on = data.chosen.some((c) => c.name === f.name);
                    return (
                      <li key={f.name}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          onClick={() => toggle(f)}
                          className={cn(
                            "flex w-full items-start gap-4 rounded-[20px] border-2 p-5 text-left transition-colors duration-150",
                            on ? "border-sky bg-accent" : "border-transparent bg-card hover:bg-border",
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border-2",
                              on ? "border-sky bg-sky text-white" : "border-input bg-background",
                            )}
                            aria-hidden="true"
                          >
                            {on && <Check className="size-5" strokeWidth={3} />}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-lg font-bold">{f.name}</span>
                            <span className="mt-1 block leading-[1.6]">{f.detail}</span>
                            <span className="mt-1.5 block text-sm leading-[1.6] text-muted-foreground">{f.reason}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                  {customChosen.map((f) => (
                    <li
                      key={f.name}
                      className="flex items-center justify-between gap-4 rounded-[20px] border-2 border-sky bg-accent p-5"
                    >
                      <span className="text-lg font-bold">{f.name}</span>
                      <button type="button" onClick={() => toggle(f)} className="shrink-0 text-sm font-semibold underline">
                        빼기
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <label htmlFor="custom" className="sr-only">
                    내가 생각한 기능
                  </label>
                  <input
                    id="custom"
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addCustom()}
                    maxLength={80}
                    placeholder="내가 생각한 기능이 있다면 여기에"
                    className="h-12 flex-1 input"
                  />
                  <button type="button" onClick={addCustom} disabled={!custom.trim()} className="btn-quiet btn-sm">
                    기능 추가
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {prompt2 && busy !== "suggest" && (
          <div className="mt-10">
            <SubTitle htmlFor={data.mode2 === "ai" ? "prompt" : undefined}>여기까지의 프롬프트</SubTitle>
            <p className="mt-1.5 text-muted-foreground">
              {data.mode2 === "ai"
                ? "기능을 고르면 반영돼요. 직접 고쳐도 되지만, 기능을 다시 고르면 새로 쓰여요."
                : "1단계의 문제와 방금 적은 기능이 이렇게 이어져요."}
            </p>
            {data.mode2 === "ai" ? (
              <div className="write-box mt-3 !p-3 sm:!p-4">
              <textarea
                id="prompt"
                value={data.prompt}
                onChange={(e) => patch({ prompt: e.target.value })}
                rows={7}
                maxLength={4000}
                className="field"
              />
              </div>
            ) : (
              <pre className="mt-3 whitespace-pre-wrap rounded-[20px] bg-card p-5 font-sans leading-[1.7]">{prompt2}</pre>
            )}
          </div>
        )}
      </section>

      {/* ───── 3단계: 화면 순서 정하기 ───── */}
      <section aria-labelledby="step3" hidden={data.step !== 3} className="step-page" data-dir={dir}>
        <StepHead n={3} title="화면 순서 정하기" sub="사용자가 앱을 열어서 무엇을 차례로 하는지 정해요." />
        <ModeTabs value={data.mode3} onChange={(m) => patch({ mode3: m })} />

        {data.mode3 === "self" ? (
          <>
            <Tip
              rule="앱을 처음 열었을 때부터 차례대로, 화면마다 보이는 것과 누르는 것을 써요."
              weak="기록 화면"
              good="기록하기를 누르면 금액을 넣는 화면이 나오고, 저장하면 처음 화면으로 돌아온다."
            />
            <p className="mt-8 font-bold">내 앱과 비슷한 틀을 골라 시작해도 돼요</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {screenTemplates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTemplate(t.id)}
                  className="chip"
                >
                  {t.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setConfirm("clear")}
                disabled={screensEmpty}
                className="press inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-semibold text-muted-foreground hover:bg-card disabled:cursor-not-allowed disabled:text-[#b0b8c1] disabled:hover:bg-transparent sm:ml-auto"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                전체 지우기
              </button>
            </div>
            {confirm === "clear" && (
              <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-accent px-4 py-3 text-sm">
                <span>화면 세 칸에 쓴 내용이 모두 지워져요.</span>
                <button type="button" className="font-bold underline" onClick={clearScreens}>
                  지우기
                </button>
                <button type="button" className="underline" onClick={() => setConfirm("")}>
                  취소
                </button>
              </div>
            )}
            <p className="mt-2 text-sm text-muted-foreground">화면 세 칸이 채워져요. 내 앱에 맞게 고쳐 쓰세요.</p>
            <div className="mt-5 space-y-4">
              {data.screens.map((s, i) => (
                <div key={i} className="write-box">
                  <p className="flex items-center gap-3 text-lg font-bold">
                    <span className="grid size-9 place-items-center rounded-full bg-primary text-base text-primary-foreground" aria-hidden="true">
                      {i + 1}
                    </span>
                    화면 {i + 1}
                  </p>
                  <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                    <div>
                      <label htmlFor={`sn${i}`} className="text-sm font-bold text-muted-foreground">
                        화면 이름
                      </label>
                      <input
                        id={`sn${i}`}
                        value={s.name}
                        onChange={(e) => setScreen(i, "name", e.target.value)}
                        maxLength={30}
                        placeholder={["예: 첫 화면", "예: 기록하기", "예: 결과"][i]}
                        className={cn(inputClass, "mt-2")}
                      />
                    </div>
                    <div>
                      <label htmlFor={`sc${i}`} className="text-sm font-bold text-muted-foreground">
                        이 화면에 보이는 것, 누르는 것
                      </label>
                      <textarea
                        id={`sc${i}`}
                        value={s.content}
                        onChange={(e) => setScreen(i, "content", e.target.value)}
                        rows={3}
                        maxLength={200}
                        placeholder={
                          [
                            "예: 오늘 쓴 돈 목록과 기록하기 버튼이 보인다",
                            "예: 금액을 넣고 저장을 누른다",
                            "예: 저장하면 첫 화면으로 돌아오고 목록에 추가된다",
                          ][i]
                        }
                        className="field mt-2"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : !aiReady && ai ? (
          <AiOff />
        ) : (
          <>
            <p className="mt-6 leading-relaxed">
              2단계에서 정한 기능을 보고 AI가 순서를 먼저 써 줘요. 받은 뒤 내 생각대로 고쳐 쓰세요.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() => draftFlow()}
              disabled={Boolean(busy) || needCode || prompt2.length < 10}
              className="btn-primary"
            >
              {busy === "flow" ? "AI가 쓰는 중…" : data.flow.trim() ? "다시 제안받기" : "AI가 제안한 순서 받기"}
            </button>
              {codeNote}
            </div>
            {prompt2.length < 10 && <p className="mt-2 text-sm text-muted-foreground">2단계를 먼저 마쳐 주세요.</p>}
            {confirm === "draft" && (
              <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-accent px-4 py-3 text-sm">
                <span>지금 쓴 순서가 AI의 제안으로 바뀌어요.</span>
                <button type="button" className="font-bold underline" onClick={() => draftFlow(true)}>
                  바꾸기
                </button>
                <button type="button" className="underline" onClick={() => setConfirm("")}>
                  취소
                </button>
              </div>
            )}
            {busy === "flow" && (
              <div className="mt-4">
                <AiLoading
                  compact
                  expectedSeconds={7}
                  messages={["정한 기능을 살펴보는 중이에요", "앱을 쓰는 순서를 적고 있어요"]}
                />
              </div>
            )}
            {errorBox("flow")}
            <div className="write-box mt-6">
            <label htmlFor="flow" className="block font-bold">
              앱을 쓰는 순서
            </label>
            <textarea
              id="flow"
              disabled={busy === "flow"}
              value={data.flow}
              onChange={(e) => patch({ flow: e.target.value })}
              rows={7}
              maxLength={1500}
              placeholder={
                "1. 앱을 열면 오늘 기록이 보인다\n2. 기록하기를 누르면 금액을 넣는 화면이 나온다\n3. 저장하면 처음 화면으로 돌아오고 목록에 추가된다"
              }
              className="field mt-2"
            />
            </div>
          </>
        )}
      </section>

      {/* ───── 4단계: 디자인 정하기 ───── */}
      <section aria-labelledby="step4" hidden={data.step !== 4} className="step-page" data-dir={dir}>
        <StepHead n={4} title="디자인 정하기" sub="내 앱의 색 두 가지와 분위기를 정해요." />
        <ModeTabs value={data.mode4} onChange={(m) => patch({ mode4: m })} helpLabel="AI에게 맡기기" />

        <div className={cn("mt-6 grid gap-8 lg:gap-10", data.mode4 === "self" && "lg:grid-cols-[minmax(0,1fr)_320px]")}>
          <div>
            {data.mode4 === "self" ? (
              <>
                <p className="rounded-[20px] bg-accent px-6 py-5 text-lg font-bold">
                  색은 두 가지면 충분해요. 넓은 바탕에 쓸 메인 색 하나, 버튼과 강조에 쓸 포인트 색 하나.
                </p>
                <div className="mt-7 space-y-8">
                  <Swatches
                    label="메인 색"
                    hint="화면의 넓은 바탕에 쓰는 색"
                    options={mainColors}
                    value={data.mainCustom.trim() ? "" : data.mainColor}
                    onPick={(id) => patch({ mainColor: id, mainCustom: "" })}
                    custom={data.mainCustom}
                    onCustom={(v) => patch({ mainCustom: v })}
                  />
                  <Swatches
                    label="포인트 색"
                    hint="버튼과 강조할 곳에 쓰는 색"
                    options={pointColors}
                    value={data.pointCustom.trim() ? "" : data.pointColor}
                    onPick={(id) => patch({ pointColor: id, pointCustom: "" })}
                    custom={data.pointCustom}
                    onCustom={(v) => patch({ pointCustom: v })}
                  />
                </div>
              </>
            ) : (
              <div className="rounded-[20px] bg-accent p-6">
                <p className="text-lg font-bold">색은 캔바 AI가 골라요</p>
                <p className="mt-1.5 leading-relaxed">
                  최종 프롬프트에 “이 앱에 어울리는 색을 네가 골라 줘”라고 적혀요. 어떤 색이 나올지는 캔바에서 앱을 만들 때 알 수
                  있어요.
                </p>
              </div>
            )}

            <div className="mt-8">
              <p className="text-lg font-bold">분위기</p>
              <p className="mt-0.5 text-sm text-muted-foreground">고르지 않아도 돼요.</p>
              <div role="group" aria-label="분위기" className="mt-3 flex flex-wrap gap-2">
                {moods.map((m) => {
                  const on = data.mood === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={on}
                      onClick={() => patch({ mood: on ? "" : m })}
                      className={cn(
                        "press rounded-full px-5 py-2.5 font-bold transition-colors duration-150",
                        on ? "bg-primary text-primary-foreground" : "bg-card hover:bg-border",
                      )}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {data.mode4 === "self" && (
            <div className="lg:sticky lg:top-40 lg:self-start">
              <DesignPreview main={main} point={point} mood={data.mood} />
            </div>
          )}
        </div>
      </section>

      {/* ───── 5단계: 완성하기 ───── */}
      <section aria-labelledby="step5" hidden={data.step !== 5} className="step-page" data-dir={dir}>
        <StepHead n={5} title="완성하기" sub="지금까지 정한 것을 하나의 프롬프트로 합쳐요." />

        <div className="write-box mt-8 max-w-[560px]">
          <label htmlFor="appName" className="font-bold">
            앱 이름
          </label>
          <input
            id="appName"
            value={data.appName}
            onChange={(e) => patch({ appName: e.target.value })}
            maxLength={30}
            placeholder="예: 용돈 지킴이"
            className={cn(inputClass, "mt-2")}
          />
          <p className="mt-2 text-sm text-muted-foreground">비워 두면 AI가 어울리는 이름을 정해 줘요.</p>
        </div>

        <ModeTabs value={data.mode5} onChange={(m) => patch({ mode5: m })} />

        {data.mode5 === "self" ? (
          <>
            <p className="mt-6 leading-relaxed">
              내가 적은 글을 그대로 이어 붙여 프롬프트를 완성해요. 문장은 바뀌지 않아요.
            </p>
            <button type="button" onClick={finishSelf} disabled={!canFinish || Boolean(busy)} className="btn-primary mt-4">
              {data.finalPrompt ? "다시 합치기" : "내 글로 프롬프트 완성하기"}
            </button>
          </>
        ) : !aiReady && ai ? (
          <AiOff />
        ) : (
          <>
            <p className="mt-6 leading-relaxed">
              AI가 내 글을 읽고, 무엇을 누르면 무엇이 보이는지와 잘못 입력했을 때의 안내까지 더 자세하게 정리해 줘요.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={finishAi}
              disabled={!canFinish || Boolean(busy) || needCode || finalLeft <= 0}
              className="btn-primary"
            >
              {busy === "final" ? "AI가 정리하는 중…" : data.result ? "다시 정리하기" : "AI와 함께 프롬프트 완성하기"}
            </button>
              {codeNote}
            </div>
            <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
              {finalLeft > 0
                ? `AI 정리는 ${FINAL_AI_LIMIT}번까지 할 수 있어요. ${finalLeft}번 남았어요.`
                : `AI 정리 ${FINAL_AI_LIMIT}번을 모두 썼어요. 아래 최종 프롬프트를 직접 고쳐서 완성해 보세요.`}
            </p>
            {errorBox("final")}
            {busy === "final" && (
              <div className="mt-6">
                <AiLoading
                  expectedSeconds={30}
                  messages={[
                    "정한 기능과 화면 순서를 합치고 있어요",
                    "어떤 디자인이 어울릴지 고르는 중이에요",
                    "최종 프롬프트로 정리하고 있어요",
                    "거의 다 됐어요",
                  ]}
                  note="보통 20~40초 걸려요. 기다리는 동안 다시 누르지 않아도 돼요."
                />
              </div>
            )}
          </>
        )}
        {!canFinish && (
          <p className="mt-3 text-sm text-muted-foreground">
            {prompt2.length < 10 ? "2단계에서 기능을 먼저 정해 주세요." : "3단계에서 화면 순서를 먼저 정해 주세요."}
          </p>
        )}

        {busy !== "final" && data.finalPrompt.trim() && (
          <div className="mt-12">
            <SubTitle htmlFor="final">최종 프롬프트</SubTitle>
            <p className="mt-1.5 text-muted-foreground">
              다음 시간에 Canva Code에 붙여 넣을 글이에요. 마음에 들지 않는 부분은 직접 고쳐도 돼요.
            </p>
            <div className="write-box mt-3 !p-3 sm:!p-4">
            <textarea
              id="final"
              ref={finalRef}
              value={data.finalPrompt}
              onChange={(e) => patch({ finalPrompt: e.target.value })}
              rows={18}
              maxLength={6000}
              className="field"
            />
            </div>

            {data.result && (data.result.changes.length > 0 || data.result.assumptions.length > 0) && (
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                {data.result.changes.length > 0 && (
                  <div className="rounded-[20px] bg-card p-6">
                    <h3 className="font-bold">AI가 정리한 것</h3>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-[1.65]">
                      {data.result.changes.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {data.result.assumptions.length > 0 && (
                  <div className="rounded-[20px] bg-card p-6">
                    <h3 className="font-bold">AI가 채운 기본값</h3>
                    <p className="mt-1 text-sm text-muted-foreground">정답이 아니에요. 바꿔도 돼요.</p>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-[1.65]">
                      {data.result.assumptions.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button type="button" onClick={copyFinal} className="btn-primary">
                <Copy className="size-5" aria-hidden="true" />
                최종 프롬프트 복사
              </button>
              <button type="button" onClick={download} className="btn-quiet">
                <Download className="size-5" aria-hidden="true" />
                TXT로 내려받기
              </button>
              <a href={CANVA_AI_URL} target="_blank" rel="noopener noreferrer" className="btn-quiet">
                Canva 열기
                <ExternalLink className="size-5" aria-hidden="true" />
              </a>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              이 컴퓨터에만 저장돼요. 다음 시간을 위해 TXT로도 내려받아 두세요.
            </p>
          </div>
        )}
      </section>

      <div className="mt-14 flex gap-3">
        {data.step > 1 && (
          <button type="button" onClick={() => pressGo(data.step - 1)} className="btn-quiet btn-step">
            이전
          </button>
        )}
        {data.step < 5 && (
          <button type="button" onClick={() => pressGo(data.step + 1)} className="btn-step btn-primary flex-1 sm:flex-none sm:px-12">
            다음
          </button>
        )}
      </div>

      <section aria-labelledby="reset" className="mt-20 border-t border-border pt-8">
        <h2 id="reset" className="font-bold">
          공용 컴퓨터라면
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">수업이 끝나면 저장된 내용을 지워 주세요.</p>
        {confirm === "reset" ? (
          <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span>모두 지워져요. TXT로 내려받았나요?</span>
            <button type="button" onClick={reset} className="font-bold text-destructive underline">
              모두 지우기
            </button>
            <button type="button" onClick={() => setConfirm("")} className="underline">
              취소
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirm("reset")}
            disabled={isEmpty(data)}
            className="btn-quiet btn-sm mt-3"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            저장된 내용 지우기
          </button>
        )}
      </section>
      </div>
    </div>
  );
}
