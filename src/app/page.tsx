import Link from "next/link";

/** 오늘 수업에서 하는 다섯 단계. /studio의 단계와 같은 순서다. */
const steps = [
  { title: "문제 찾기", body: "누가, 무엇 때문에 불편한지 정해요. 떠올리기 어려우면 진로 분야별 예시에서 골라요." },
  { title: "기능 정하기", body: "문제를 해결할 기능을 직접 적거나, AI가 제안한 기능 중에서 골라요." },
  { title: "화면 순서 정하기", body: "앱을 열어서 무엇을 차례로 하는지 화면별로 적어요." },
  { title: "디자인 정하기", body: "메인 색과 포인트 색, 분위기를 골라요. 고른 색이 어떻게 보이는지 바로 확인해요." },
  { title: "완성하기", body: "정한 것을 하나로 합쳐 캔바에 넣을 최종 프롬프트를 만들어요." },
];

/** 첫 화면에 보여 주는 진행 예시. 실제 학생의 글이 아니라 설명을 위해 만든 것이다. */
const example = {
  problem: "용돈이 어디에 쓰였는지 몰라서 월말이면 항상 모자란다.",
  features: ["쓴 돈 기록하기", "분류별로 얼마 썼는지 보기", "남은 용돈 보여 주기"],
  flow: ["앱을 열면 남은 용돈이 보인다", "기록하기를 누르고 금액과 분류를 넣는다", "저장하면 목록과 합계가 바뀐다"],
};

export default function Home() {
  return (
    <>
      <section className="wrap grid gap-12 pb-[72px] pt-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-16 lg:pb-[120px] lg:pt-24">
        <div>
          <h1 className="h-hero">
            내가 풀고 싶은 문제를,
            <br />
            AI가 알아듣는 말로.
          </h1>
          <p className="lead mt-6 max-w-[30ch] text-foreground/85 lg:mt-8">
            오늘 다섯 단계로 프롬프트를 완성하고, 다음 시간에 캔바에서 앱으로 만들어요.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/studio" className="btn-primary">
              시작하기
            </Link>
            <Link href="#steps" className="btn-quiet">
              오늘 할 일 보기
            </Link>
          </div>
        </div>

        <div className="rounded-[28px] bg-card p-6 lg:p-9">
          <p className="text-sm font-semibold text-muted-foreground">이렇게 진행돼요 (예시)</p>
          <dl className="mt-5 space-y-6">
            <div>
              <dt className="text-sm font-bold text-sky">1. 찾은 문제</dt>
              <dd className="mt-1.5 text-lg leading-[1.55]">{example.problem}</dd>
            </div>
            <div>
              <dt className="text-sm font-bold text-sky">2. 고른 기능</dt>
              <dd className="mt-2 flex flex-wrap gap-2">
                {example.features.map((f) => (
                  <span key={f} className="rounded-lg bg-accent px-3 py-1.5 font-semibold text-sky">
                    {f}
                  </span>
                ))}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-bold text-sky">3. 적은 화면 순서</dt>
              <dd className="mt-1.5">
                <ol className="list-decimal space-y-1 pl-5 leading-[1.55]">
                  {example.flow.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ol>
              </dd>
            </div>
          </dl>
          <p className="mt-6 border-t border-input pt-5 font-semibold">
            여기에 고른 색을 더하면 캔바에 넣을 최종 프롬프트가 돼요.
          </p>
        </div>
      </section>

      <section id="steps" aria-labelledby="steps-h" className="scroll-mt-16 bg-card">
        <div className="wrap section">
          <h2 id="steps-h" className="h-section">
            오늘 할 일은 다섯 가지예요
          </h2>
          <ol className="mt-10 lg:mt-14">
            {steps.map((s, i) => (
              <li
                key={s.title}
                className="grid gap-3 border-t border-input py-8 last:border-b lg:grid-cols-[80px_minmax(0,4fr)_minmax(0,7fr)] lg:items-baseline lg:gap-10 lg:py-10"
              >
                <span className="grid size-12 place-items-center rounded-full bg-primary text-xl font-bold text-primary-foreground" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="text-2xl font-bold tracking-[-0.015em] lg:text-[2rem]">{s.title}</h3>
                <p className="leading-[1.7] text-muted-foreground lg:text-lg">{s.body}</p>
              </li>
            ))}
          </ol>
          <Link href="/studio" className="btn-primary mt-10 w-full sm:w-auto">
            시작하기
          </Link>
        </div>
      </section>
    </>
  );
}
