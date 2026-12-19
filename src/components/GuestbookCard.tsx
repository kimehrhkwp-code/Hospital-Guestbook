import { formatGuestbookTimestamp, type GuestbookEntry } from '../lib/guestbook';

interface GuestbookCardProps {
  entry: GuestbookEntry;
}

export function GuestbookCard({ entry }: GuestbookCardProps) {
  const formattedTime = formatGuestbookTimestamp(entry.createdAt);

  return (
    <article className="animate-card-enter flex flex-col justify-between bg-white border border-[#E2E8E5] rounded-2xl p-5 sm:p-6 transition-colors hover:border-[#C8D4D0]">
      <p className="text-[15px] leading-[1.7] text-[#192421] whitespace-pre-wrap break-words">
        {entry.message}
      </p>

      <div className="mt-5 pt-3.5 border-t border-[#EDF1EF] flex items-center justify-between gap-3 text-[13px]">
        <span className="font-semibold text-[#2A3935] truncate">
          {entry.name}
        </span>
        <time
          dateTime={entry.createdAt ? entry.createdAt.toISOString() : undefined}
          className="font-time-mono text-[12px] text-[#647570] whitespace-nowrap shrink-0"
        >
          {formattedTime}
        </time>
      </div>
    </article>
  );
}
