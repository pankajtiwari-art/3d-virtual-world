import React, { useState } from 'react';
import {
  Brain,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Sparkles,
  TrainFront,
  X,
} from 'lucide-react';
import { CitizenRecord, SocialPost } from '../game/types';

interface CityGramDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  posts: SocialPost[];
  citizens: CitizenRecord[];
  isWorldPulseLoading: boolean;
  onTriggerFreeWillPulse: () => void;
  onCreateMayorPost: (text: string) => void;
  onLikePost: (postId: string) => void;
  onCommentPost: (postId: string, text: string) => void;
  onJumpToCitizen: (citizenId: string) => void;
}

export const CityGramDrawer: React.FC<CityGramDrawerProps> = ({
  isOpen,
  onClose,
  posts,
  citizens,
  isWorldPulseLoading,
  onTriggerFreeWillPulse,
  onCreateMayorPost,
  onLikePost,
  onCommentPost,
  onJumpToCitizen,
}) => {
  const [composerText, setComposerText] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [expandedReplyId, setExpandedReplyId] = useState<string | null>(null);
  const [filterRegion, setFilterRegion] = useState<'all' | 'city' | 'village'>('all');

  if (!isOpen) return null;

  const citizenMap = new Map(citizens.map((c) => [c.id, c]));

  const filteredPosts = posts.filter((p) => {
    if (filterRegion === 'all') return true;
    const loc = p.locationTag.toLowerCase();
    const isVillagePost =
      loc.includes('kisanpur') ||
      loc.includes('farm') ||
      loc.includes('chaupal') ||
      loc.includes('mandi') ||
      loc.includes('dairy') ||
      loc.includes('field');
    return filterRegion === 'village' ? isVillagePost : !isVillagePost;
  });

  const handleMayorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = composerText.trim();
    if (!clean) return;
    onCreateMayorPost(clean);
    setComposerText('');
  };

  const handleReplySubmit = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = (replyDrafts[postId] ?? '').trim();
    if (!text) return;
    onCommentPost(postId, text);
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    setExpandedReplyId(null);
  };

  const formatAgo = (ts: number) => {
    const sec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    return `${Math.floor(min / 60)}h ago`;
  };

  return (
    <div
      className="fixed inset-y-0 left-0 z-40 w-full max-w-[385px] bg-[#0b1220] border-r border-white/15 shadow-2xl flex flex-col text-white"
      data-testid="citygram-drawer"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/12 bg-gradient-to-r from-[#131d33] to-[#1a1333] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-black tracking-wide text-white truncate">
                CityGram Live
              </h2>
              <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/20 border border-fuchsia-400/40 text-[9px] font-extrabold text-fuchsia-200 uppercase">
                Free Will AI
              </span>
            </div>
            <p className="text-[11px] text-slate-300 truncate">
              Shahar &amp; Kisanpur Citizens Talking Live
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
          aria-label="Close CityGram"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Live AI Free-Will Pulse Bar + Region Filter */}
      <div className="px-3.5 py-2.5 border-b border-white/10 bg-[#0f172a] space-y-2">
        <button
          type="button"
          onClick={onTriggerFreeWillPulse}
          disabled={isWorldPulseLoading}
          data-testid="trigger-world-pulse-btn"
          className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-fuchsia-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 disabled:opacity-60 text-xs font-extrabold text-white flex items-center justify-center gap-2 cursor-pointer"
        >
          <Brain className="w-4 h-4" />
          {isWorldPulseLoading
            ? 'Citizens Thinking & Posting via Gemini AI...'
            : 'Trigger Autonomous Free-Will Pulse Now'}
        </button>

        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              ['all', `All (${posts.length})`],
              ['city', 'Live City'],
              ['village', 'Kisanpur Gaon'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterRegion(key)}
              className={`py-1 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                filterRegion === key
                  ? 'bg-sky-500/25 border-sky-400/60 text-sky-100'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Mayor Broadcast Composer */}
      <form
        onSubmit={handleMayorSubmit}
        className="px-3.5 py-2.5 border-b border-white/10 bg-[#0d1526] flex items-center gap-2"
      >
        <input
          type="text"
          value={composerText}
          onChange={(e) => setComposerText(e.target.value)}
          placeholder="Post on CityGram as @pankaj_tiwari.0..."
          maxLength={180}
          data-testid="citygram-mayor-input"
          className="flex-1 bg-slate-900 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          data-testid="citygram-mayor-post-btn"
          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          Post
        </button>
      </form>

      {/* Scrollable Feed */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
        {filteredPosts.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400">
            No posts in this feed yet. Trigger a Free-Will Pulse!
          </div>
        ) : (
          filteredPosts.map((post) => {
            const authorCitizen = citizenMap.get(post.authorId);
            const isMayor = post.authorUsername === '@pankaj_tiwari.0';
            return (
              <article
                key={post.id}
                className={`rounded-xl border p-3 space-y-2 ${
                  isMayor
                    ? 'bg-amber-950/25 border-amber-400/35'
                    : 'bg-[#121c30] border-white/10'
                }`}
              >
                {/* Author Row */}
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => authorCitizen && onJumpToCitizen(authorCitizen.id)}
                    className="flex items-center gap-2 text-left group cursor-pointer min-w-0"
                    title="Fly camera to citizen"
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                        isMayor
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-sky-500/25 border border-sky-400/40 text-sky-200'
                      }`}
                    >
                      {post.authorUsername.replace('@', '').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-white group-hover:text-sky-300 truncate">
                          {post.authorUsername}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-200 font-semibold shrink-0">
                          {post.authorMood}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {post.authorJobTitle}
                      </div>
                    </div>
                  </button>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {formatAgo(post.timestamp)}
                  </span>
                </div>

                {/* Location Tag */}
                <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                  {post.locationTag.toLowerCase().includes('express') ||
                  post.locationTag.toLowerCase().includes('station') ? (
                    <TrainFront className="w-3 h-3 shrink-0" />
                  ) : (
                    <MapPin className="w-3 h-3 shrink-0" />
                  )}
                  <span className="truncate">{post.locationTag}</span>
                </div>

                {/* Post Body */}
                <p className="text-xs leading-relaxed text-slate-100 whitespace-pre-wrap">
                  {post.text}
                </p>

                {/* Actions Row */}
                <div className="flex items-center gap-3 pt-1 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => onLikePost(post.id)}
                    className={`flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
                      post.likedByMayor ? 'text-rose-400' : 'text-slate-300 hover:text-rose-300'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${post.likedByMayor ? 'fill-rose-400' : ''}`}
                    />
                    {post.likes}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedReplyId(expandedReplyId === post.id ? null : post.id)
                    }
                    className="flex items-center gap-1 text-[11px] font-bold text-slate-300 hover:text-sky-300 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    {post.comments.length} {post.comments.length === 1 ? 'Reply' : 'Replies'}
                  </button>
                  {authorCitizen && (
                    <button
                      type="button"
                      onClick={() => onJumpToCitizen(authorCitizen.id)}
                      className="ml-auto text-[10px] font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
                    >
                      Track in 3D →
                    </button>
                  )}
                </div>

                {/* Comments Thread */}
                {post.comments.length > 0 && (
                  <div className="space-y-1.5 pt-1.5 border-t border-white/5">
                    {post.comments.map((cm) => (
                      <div
                        key={cm.id}
                        className="rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="font-extrabold text-amber-300 mr-1.5">
                          {cm.authorUsername}
                        </span>
                        <span className="text-slate-200">{cm.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Inline Mayor Reply Box */}
                {expandedReplyId === post.id && (
                  <form
                    onSubmit={(e) => handleReplySubmit(post.id, e)}
                    className="flex items-center gap-1.5 pt-1"
                  >
                    <input
                      type="text"
                      value={replyDrafts[post.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      placeholder="Reply as Mayor Pankaj..."
                      maxLength={140}
                      className="flex-1 bg-slate-950 border border-white/15 rounded-md px-2.5 py-1 text-[11px] text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-black cursor-pointer"
                    >
                      Reply
                    </button>
                  </form>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
