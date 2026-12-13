'use client';

import { useMemo, useState } from 'react';
import { CornerDownRight, MessageSquare, Reply } from 'lucide-react';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';

export interface ThreadComment {
  id: string;
  body: string;
  parentCommentId?: string | null;
  authorName?: string;
  authorHandle?: string | null;
  createdAt: string;
}

export function DiscussionThread({
  title = 'Peer Review & Discussion',
  placeholder = 'Challenge an assumption or add supporting evidence...',
  comments,
  onSubmitComment,
}: {
  title?: string;
  placeholder?: string;
  comments: ThreadComment[];
  onSubmitComment: (body: string, parentCommentId?: string | null) => Promise<boolean>;
}) {
  const { user, openAuthModal } = useScryAuth();
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [postingReply, setPostingReply] = useState(false);

  const { topLevel, repliesByParent } = useMemo(() => {
    const byParent = new Map<string, ThreadComment[]>();
    const roots: ThreadComment[] = [];
    const knownIds = new Set(comments.map((c) => c.id));

    for (const c of comments) {
      if (c.parentCommentId && knownIds.has(c.parentCommentId)) {
        const list = byParent.get(c.parentCommentId) ?? [];
        list.push(c);
        byParent.set(c.parentCommentId, list);
      } else {
        roots.push(c);
      }
    }
    return { topLevel: roots, repliesByParent: byParent };
  }, [comments]);

  const handleRootSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    if (body.trim().length < 2) return;
    setPosting(true);
    try {
      const ok = await onSubmitComment(body.trim(), null);
      if (ok) setBody('');
    } finally {
      setPosting(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    if (replyBody.trim().length < 2) return;
    setPostingReply(true);
    try {
      const ok = await onSubmitComment(replyBody.trim(), parentId);
      if (ok) {
        setReplyBody('');
        setReplyingToId(null);
      }
    } finally {
      setPostingReply(false);
    }
  };

  const renderCommentNode = (c: ThreadComment, depth = 0) => {
    const children = repliesByParent.get(c.id) ?? [];
    const isReplying = replyingToId === c.id;
    const canReply = depth < 3;

    return (
      <div key={c.id} className={depth > 0 ? 'mt-2.5 border-l-2 border-[#DCE8DF] pl-4' : ''}>
        <div className="rounded-[14px] border border-[#ECEFEF] bg-white p-3.5 text-[13.5px]">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <div className="flex items-center gap-2">
              {depth > 0 && <CornerDownRight className="h-3.5 w-3.5 text-[#16A34A]" />}
              <span className="font-semibold text-[#0D3B22]">{c.authorName || 'Researcher'}</span>
              {c.authorHandle && (
                <span className="font-mono text-[11px] text-[#7B8F83]">@{c.authorHandle}</span>
              )}
            </div>
            <span className="text-[11px] text-[#7B8F83]">
              {new Date(c.createdAt).toLocaleString()}
            </span>
          </div>

          <div className="leading-relaxed text-[#122119]">{c.body}</div>

          {canReply && (
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    openAuthModal('wallet');
                    return;
                  }
                  setReplyingToId(isReplying ? null : c.id);
                  setReplyBody('');
                }}
                className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-semibold text-[#556B5E] transition-colors hover:text-[#15803D]"
              >
                <Reply className="h-3.5 w-3.5" />
                <span>{isReplying ? 'Cancel' : 'Reply'}</span>
              </button>
              {children.length > 0 && (
                <span className="font-mono text-[11px] text-[#7B8F83]">
                  {children.length} {children.length === 1 ? 'reply' : 'replies'}
                </span>
              )}
            </div>
          )}

          {isReplying && (
            <form
              onSubmit={(e) => void handleReplySubmit(e, c.id)}
              className="mt-3 flex flex-col gap-2 sm:flex-row"
            >
              <input
                type="text"
                autoFocus
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder={`Reply to ${c.authorName || 'Researcher'}...`}
                className="flex-1 rounded-[12px] border border-[#E6EAE7] bg-[#F8F9F8] px-3.5 py-2 text-[13px] focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
              <ScryButton type="submit" variant="primary" size="sm" className="rounded-[12px]">
                <span>{postingReply ? 'Replying...' : 'Post Reply'}</span>
              </ScryButton>
            </form>
          )}
        </div>

        {children.map((child) => renderCommentNode(child, depth + 1))}
      </div>
    );
  };

  return (
    <ScryCard hoverable={false}>
      <div className="flex items-center gap-2 text-[16px] font-semibold text-[#0D3B22]">
        <MessageSquare className="h-4 w-4 text-[#16A34A]" />
        <span>
          {title} ({comments.length})
        </span>
      </div>

      <form onSubmit={(e) => void handleRootSubmit(e)} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={placeholder}
          className="flex-1 rounded-[14px] border border-[#E6EAE7] bg-[#F8F9F8] px-4 py-2.5 text-[13.5px] focus:border-[#16A34A] focus:bg-white focus:outline-none"
        />
        <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
          <span>{posting ? 'Posting...' : 'Post Comment'}</span>
        </ScryButton>
      </form>

      {topLevel.length > 0 ? (
        <div className="mt-5 space-y-3">{topLevel.map((c) => renderCommentNode(c, 0))}</div>
      ) : (
        <p className="mt-4 text-[13px] text-[#64786C]">
          No comments yet. Start the discussion by adding evidence, questions, or counterarguments.
        </p>
      )}
    </ScryCard>
  );
}
