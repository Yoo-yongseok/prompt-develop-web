import type { Metadata } from "next";
import { PromptMaker } from "@/components/prompt-maker";

export const metadata: Metadata = { title: "프롬프트 만들기" };

export default function StudioPage() {
  return (
    <div className="mx-auto w-full max-w-[920px] px-5 pb-[72px] sm:px-8 lg:pb-[120px]">
      <h1 className="sr-only">프롬프트 만들기</h1>
      <PromptMaker />
    </div>
  );
}
