'use client';

import { Bookmark, ThumbsUp } from 'lucide-react';

interface DossierEngagementStatsProps {
  reactionCount?: number | null;
  bookmarkCount?: number | null;
  className?: string;
}

export function DossierEngagementStats({
  reactionCount = 0,
  bookmarkCount = 0,
  className = '',
}: DossierEngagementStatsProps) {
  const likes = Math.max(0, Number(reactionCount ?? 0));
  const saves = Math.max(0, Number(bookmarkCount ?? 0));

  return (
    <div
      className={`inline-flex items-center gap-3 text-[12px] text-[#64786C] ${className}`}
    >
      <span
        title={`${likes} ${likes === 1 ? 'like' : 'likes'}`}
        aria-label={`${likes} ${likes === 1 ? 'like' : 'likes'}`}
        className="inline-flex items-center gap-1 font-mono text-[11.5px] tabular-nums"
      >
        <ThumbsUp className="h-3.5 w-3.5 text-[#7A8F82]" />
        <span>{likes}</span>
      </span>
      <span
        title={`${saves} ${saves === 1 ? 'bookmark' : 'bookmarks'}`}
        aria-label={`${saves} ${saves === 1 ? 'bookmark' : 'bookmarks'}`}
        className="inline-flex items-center gap-1 font-mono text-[11.5px] tabular-nums"
      >
        <Bookmark className="h-3.5 w-3.5 text-[#7A8F82]" />
        <span>{saves}</span>
      </span>
    </div>
  );
}
