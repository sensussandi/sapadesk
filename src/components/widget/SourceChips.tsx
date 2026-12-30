import { BookOpenText } from "@phosphor-icons/react";
import type { ChatSource } from "./types";

export function SourceChips({ sources }: { sources: ChatSource[] }) {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Sumber jawaban">
      {sources.map((source) => (
        <span
          key={`${source.documentId}-${source.title}`}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[12px] font-medium leading-snug text-ink-secondary"
        >
          <BookOpenText size={13} weight="regular" aria-hidden="true" className="shrink-0" />
          <span className="truncate">Sumber: {source.title}</span>
        </span>
      ))}
    </div>
  );
}

export default SourceChips;
