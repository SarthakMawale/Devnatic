"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, ArrowUpRight, Bookmark, BriefcaseBusiness, Check, ChevronLeft, Code2, Compass, ExternalLink, FileText, Folder, FolderGit, GitBranch, Globe2, Layers3, Link as LinkIcon, MessageCircle, Plus, RefreshCw, Search, Send, Sparkles, SquarePen, Users, Zap } from "lucide-react";
import { Avatar } from "./brand";
import { ConnectButton, MessageButton, PostComposer, SaveButton } from "./actions";
import { apiRequest, useApi } from "@/lib/api-client";
import { useAccount } from "@/lib/use-account";
import { defaultWeights, type MatchWeights, compatibility } from "@/lib/matching";
import type { Developer } from "@/lib/types";
import { LoadingState } from "./loading-state";
import { ProfileMediaUpload } from "./profile-media-upload";

function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div className="empty-state"><span><Users size={21} /></span><h3>{title}</h3><p>{text}</p>{action}</div>;
}
function Busy({ label = "Loading...", compact = false }: { label?: string; compact?: boolean }) { return <LoadingState label={label} variant={compact ? "compact" : "container"} />; }
function ErrorState({ error, retry }: { error: string; retry: () => void }) {
  return <div className="service-state" role="alert"><h3>We couldn’t load this yet.</h3><p>{error}</p><button className="button button-outline" onClick={retry}>Try again</button></div>;
}
function PersonCard({ person, saved = false }: { person: Developer; saved?: boolean }) {
  return <article className="developer-card"><div className="developer-card-cover cover-violet"><span className="cover-code">{person.roles.join(" · ")}</span></div><div className="developer-card-body"><Avatar name={person.name} src={person.avatarUrl} size={46} /><SaveButton id={person.id} initialSaved={saved} /><h3>{person.name}</h3><p className="developer-card-headline">{person.headline || "DEVNATIC member"}</p><div className="developer-location"><Globe2 size={11} />{person.location || "Location not shared"}</div><div className="card-availability">{person.openToWork && <span className="online-dot" />}{person.openToWork ? person.availability : "Not currently available"}</div><div className="tag-row">{person.skills.slice(0, 3).map((skill) => <span key={skill.name}>{skill.name}</span>)}</div><div className="developer-card-bottom"><span>{person.experience} years</span><Link href={`/u/${person.username}`}>View profile <ArrowUpRight size={12} /></Link><ConnectButton username={person.username} /></div></div></article>;
}

export function DashboardView() {
  const { data, loading, error, refresh } = useApi<{ profile: Developer | null; recommendations: Developer[]; openProjects: number; unreadMessages: number }>("/api/dashboard");
  if (loading) return <Busy label="Loading your workspace..." />;
  if (error) return <ErrorState error={error} retry={refresh} />;
  return <><section className="workspace-panel welcome-panel"><div className="welcome-copy"><span className="section-kicker">YOUR BUILDING SPACE</span><h2>Good to see you, {data?.profile?.name.split(" ")[0] || "builder"} <span>✦</span></h2><p>Meet the people, projects, and ideas shaping your next step.</p></div><div className="welcome-actions">
    <Link href="/matches" className="button button-white"><Sparkles size={14} /> View your matches</Link><Link href="/projects/new" className="button button-ghost"><Plus size={13} /> Start a project</Link></div></section><div className="dashboard-stats"><Link href="/projects"><BriefcaseBusiness size={16} /><span><strong>{data?.openProjects ?? 0}</strong> open projects</span></Link><Link href="/messages"><MessageCircle size={16} /><span><strong>{data?.unreadMessages ?? 0}</strong> unread messages</span></Link><Link href="/profile"><Users size={16} /><span><strong>{data?.profile ? "Complete" : "Not set"}</strong> profile status</span></Link></div><div className="workspace-section-title"><h2>Recommended builders</h2><Link href="/matches">Explore matches <ArrowRight size={12} /></Link></div>{data?.recommendations.length ? <div className="discovery-grid">{data.recommendations.map((person) => <PersonCard person={person} key={person.id} />)}</div> : <Empty title="Your next connection starts here." text={data?.profile ? "Recommendations will appear when other members publish their profiles." : "Complete your skills, interests, and availability so people can discover you."} action={<Link className="button button-outline" href="/onboarding">Edit your profile <ArrowRight size={13} /></Link>} />}</>;
}

export function DiscoverView() {
  const search = useSearchParams();
  const [query, setQuery] = useState(search.get("q") || "");
  const [role, setRole] = useState(""); const [skill, setSkill] = useState("");
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim()); if (role) params.set("role", role); if (skill) params.set("skill", skill);
  const { data, loading, error, refresh } = useApi<{ developers: Developer[]; roles: string[]; skills: string[] }>(`/api/developers?${params}`);
  return <><div className="discovery-toolbar"><label className="workspace-search"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or skill" aria-label="Search builders" /></label><select className="filter-select" value={role} onChange={(event) => setRole(event.target.value)} aria-label="Filter by role"><option value="">All roles</option>{data?.roles.map((item) => <option key={item}>{item}</option>)}</select><select className="filter-select" value={skill} onChange={(event) => setSkill(event.target.value)} aria-label="Filter by skill"><option value="">All skills</option>{data?.skills.map((item) => <option key={item}>{item}</option>)}</select></div>{loading ? <Busy label="Searching public profiles..." /> : error ? <ErrorState error={error} retry={refresh} /> : data?.developers.length ? <div className="discovery-grid">{data.developers.map((person) => <PersonCard person={person} key={person.id} />)}</div> : <Empty title="No profiles match yet." text="Members who publish discoverable profiles will appear here. Try another filter or complete your profile." action={<Link href="/onboarding" className="button button-outline">Edit your profile <ArrowRight size={13} /></Link>} />}</>;
}


export function MatchesView() {
  const [weights, setWeights] = useState<MatchWeights>(defaultWeights);

  const { data, loading, error, refresh } = useApi<{
    viewer: Developer | null;
    matches: Developer[];
  }>("/api/matches");

  const matches = useMemo(
    () =>
      data?.viewer
        ? data.matches
          .map((person) => ({
            person,
            result: compatibility(data.viewer as Developer, person, weights),
          }))
          .sort((a, b) => b.result.score - a.result.score)
        : [],
    [data, weights]
  );

  return (
    <div className="matches-page">
      <div className="product-notice">
        <Sparkles size={14} />
        <span>
          Recommendations use discoverable profile fields and explainable scoring.
        </span>
      </div>

      <details className="matching-controls">
        <summary>
          <span className="matching-summary-icon">
            <Sparkles size={16} />
          </span>
          <span className="matching-summary-text">
            <strong>Adjust scoring weights</strong>
            <small>Customize what matters most in your matches.</small>
          </span>
          <span className="matching-summary-action">Customize</span>
        </summary>

        <div className="matching-controls-content">
          <div className="matching-controls-heading">
            <div>
              <h3>Matching preferences</h3>
              <p>Adjust the importance of each compatibility factor.</p>
            </div>
            <button
              className="outline-small"
              onClick={() => setWeights(defaultWeights)}
              type="button"
            >
              <RefreshCw size={12} />
              Restore defaults
            </button>
          </div>

          <div className="match-weight-grid">
            {Object.entries(weights).map(([key, value]) => (
              <label className="match-weight-item" key={key}>
                <span className="match-weight-heading">
                  <span className="match-weight-name">
                    {key.replace(/([A-Z])/g, " $1")}
                  </span>
                  <strong>{value}%</strong>
                </span>

                <input
                  type="range"
                  min="0"
                  max="60"
                  value={value}
                  aria-label={`${key} matching weight`}
                  onChange={(event) => {
                    const next = {
                      ...weights,
                      [key]: Number(event.target.value),
                    };

                    if (Object.values(next).some((item) => item > 0)) {
                      setWeights(next);
                    }
                  }}
                />
              </label>
            ))}
          </div>

          <p className="matching-controls-note">
            Changes apply immediately to your recommendations.
            {" "}
            <Link href="/matching">How scoring works</Link>
          </p>
        </div>
      </details>

      {loading ? (
        <Busy label="Finding compatible builders..." />
      ) : error ? (
        <ErrorState error={error} retry={refresh} />
      ) : matches.length ? (
        <div className="match-results">
          <div className="match-results-header">
            <div>
              <span className="section-kicker">YOUR COMMUNITY</span>
              <h2>Recommended Builders</h2>
              <p>People who complement your skills and interests.</p>
            </div>
            <span className="match-count">
              {matches.length} matches found
            </span>
          </div>


          <div className="match-cards-grid">
            {matches.map(({ person, result }) => {
              const headline =
                typeof person.headline === "string" &&
                  person.headline.trim() &&
                  !/^\s*[\[{]/.test(person.headline)
                  ? person.headline
                  : person.roles?.join(" · ") || "DEVNATIC Builder";

              return (
                <article className="match-card" key={person.id}>
                  <div className="match-card-top">
                    <div className="match-card-identity">
                      <Avatar
                        name={person.name}
                        src={person.avatarUrl}
                        size={64}
                      />
                      <div>
                        <h3>{person.name}</h3>
                        <p>{headline}</p>
                        <span className="match-card-username">
                          @{person.username}
                        </span>
                      </div>
                    </div>

                    <div className="match-card-score">
                      <strong>{result.score}%</strong>
                      <span>Match</span>
                    </div>
                  </div>

                  <div className="match-card-divider" />

                  <div className="match-card-section">
                    <span className="match-card-label">TECH STACK</span>
                    <div className="match-card-tags">
                      {person.skills.slice(0, 5).map((skill) => (
                        <span key={skill.name}>{skill.name}</span>
                      ))}
                      {person.skills.length > 5 && (
                        <span>+{person.skills.length - 5}</span>
                      )}
                    </div>
                  </div>

                  <div className="match-card-section">
                    <span className="match-card-label">WHY YOU MATCH</span>
                    <div className="match-card-reasons">
                      {result.reasons.map((reason) => (
                        <div key={reason}>
                          <span className="match-reason-icon">✦</span>
                          <p>{reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="match-card-footer">
                    <div className="match-card-status">
                      <span className={person.openToWork ? "status-active" : "status-inactive"} />
                      {person.openToWork
                        ? person.availability
                        : "Not currently available"}
                    </div>

                    <div className="match-card-actions">
                      <Link
                        href={`/u/${person.username}`}
                        className="button button-white"
                      >
                        View profile <ArrowUpRight size={14} />
                      </Link>
                      <ConnectButton username={person.username} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

        </div>
      ) : (
        <Empty
          title="No matches to rank yet."
          text="Matching starts when you complete your profile and other discoverable members join."
          action={
            <Link href="/onboarding" className="button button-outline">
              Edit your profile <ArrowRight size={13} />
            </Link>
          }
        />
      )}
    </div>
  );
}


type Project = { id: string; slug: string; name: string; description: string; category: string; status: string; stack: string[]; requiredRoles: string[]; capacity: number; memberCount: number };
export function ProjectsView() {
  const [status, setStatus] = useState("");
  const { data, loading, error, refresh } = useApi<{ projects: Project[] }>(`/api/projects${status ? `?status=${status}` : ""}`);
  return <><div className="filter-chips">{["", "IDEA", "PLANNING", "RECRUITING", "IN_PROGRESS", "COMPLETED"].map((item) => <button key={item} className={`filter-chip ${status === item ? "active" : ""}`} onClick={() => setStatus(item)}>{item ? item.replaceAll("_", " ") : "All projects"}</button>)}</div>{loading ? <Busy label="Loading projects..." /> : error ? <ErrorState error={error} retry={refresh} /> : data?.projects.length ? <div className="project-grid">{data.projects.map((project) => <article className="project-card" key={project.id}><div className="project-card-banner"><span className="project-emblem">◈</span><span className="project-status">{project.status.replaceAll("_", " ")}</span></div><div className="project-card-body"><div className="project-card-head"><h3>{project.name}</h3><span className="project-category">{project.category}</span></div><p>{project.description}</p><div className="suggestion-tags">{project.stack.map((item) => <span key={item}>{item}</span>)}</div><div className="project-roles">{project.requiredRoles.map((item) => <span key={item}>{item}</span>)}</div><div className="project-card-footer"><span>{project.memberCount} of {project.capacity} members</span><Link href={`/projects/${project.slug}`}>View project <ArrowRight size={12} /></Link></div></div></article>)}</div> : <Empty title="Your project board starts here." text="No projects match this view. Publish your idea and the skills your team needs." action={<Link className="button button-white" href="/projects/new"><Plus size={13} /> Create a project</Link>} />}</>;
}

export function NetworkView() {
  const { data, loading, error, refresh } = useApi<{ incoming: { id: string; person: Developer }[]; outgoing: { id: string; person: Developer }[]; connections: Developer[] }>("/api/connections");
  const [notice, setNotice] = useState(""); const [pending, setPending] = useState("");
  async function act(id: string, action: string) {
    setPending(id); setNotice("");
    try { await apiRequest("/api/connections", { method: "PATCH", body: JSON.stringify({ id, action }) }); refresh(); }
    catch (cause) { setNotice(cause instanceof Error ? cause.message : "Request failed."); }
    finally { setPending(""); }
  }
  if (loading) return <Busy label="Loading your connections..." />;
  if (error) return <ErrorState error={error} retry={refresh} />;
  return <><div className="network-summary"><div><strong>{data?.connections.length || 0}</strong><span>Connections</span></div><div><strong>{data?.incoming.length || 0}</strong><span>Incoming requests</span></div><div><strong>{data?.outgoing.length || 0}</strong><span>Requests sent</span></div></div>{notice && <p className="field-error" role="alert">{notice}</p>}<div className="workspace-section-title"><h2>Your network</h2><Link href="/discover">Find people <ArrowRight size={12} /></Link></div>{data?.connections.length ? <div className="pending-list">{data.connections.map((person) => <div className="pending-row" key={person.id}><Avatar name={person.name} src={person.avatarUrl} size={38} /><div><Link href={`/u/${person.username}`}><strong>{person.name}</strong></Link><span>{person.headline}</span></div><MessageButton username={person.username} /></div>)}</div> : <Empty title="Your network is just getting started." text="Discover builders and send a thoughtful connection request." />}<div className="workspace-section-title request-heading"><h2>Incoming requests</h2></div>{data?.incoming.length ? <div className="pending-list">{data.incoming.map(({ id, person }) => <div className="pending-row" key={id}><Avatar name={person.name} src={person.avatarUrl} size={38} /><div><strong>{person.name}</strong><span>{person.headline}</span></div><div className="request-actions"><button disabled={pending === id} onClick={() => act(id, "ACCEPT")}>Accept</button><button disabled={pending === id} onClick={() => act(id, "REJECT")}>Decline</button></div></div>)}</div> : <p className="storage-note">No incoming requests.</p>}{Boolean(data?.outgoing.length) && <><div className="workspace-section-title request-heading"><h2>Sent requests</h2></div><div className="pending-list">{data?.outgoing.map(({ id, person }) => <div className="pending-row" key={id}><Avatar name={person.name} src={person.avatarUrl} size={36} /><div><strong>{person.name}</strong><span>Awaiting response</span></div><button disabled={pending === id} className="outline-small" onClick={() => act(id, "CANCEL")}>Cancel</button></div>)}</div></>}</>;
}

type Post = { id: string; category: string; body: string; createdAt: string; liked: boolean; bookmarked: boolean; likeCount: number; commentCount: number; author: { name: string; image: string | null; profile: { username: string; headline: string } | null } };
export function FeedView() {
  const [category, setCategory] = useState("");
  const { data, loading, error, refresh } = useApi<{ posts: Post[] }>(`/api/posts${category ? `?category=${category}` : ""}`);
  return <div className="feed-layout"><div className="workspace-primary"><PostComposer onPosted={refresh} /><div className="filter-chips">{["", "PROJECT_SHOWCASE", "BUILD_IN_PUBLIC", "QUESTION", "LEARNING", "OPEN_SOURCE", "SAVED"].map((item) => <button className={`filter-chip ${category === item ? "active" : ""}`} key={item} onClick={() => setCategory(item)}>{item ? item.replaceAll("_", " ") : "All posts"}</button>)}</div>{loading ? <Busy label="Loading the community feed..." /> : error ? <ErrorState error={error} retry={refresh} /> : data?.posts.length ? <div className="feed-list">{data.posts.map((post) => <PostCard key={post.id} post={post} onChange={refresh} />)}</div> : <Empty title="A quiet feed, ready for an idea." text="Share a project, a question, or something you learned." />}</div><aside className="dashboard-right"><section className="side-widget"><h3>Community, thoughtfully.</h3><p>Share real work. Ask a clear question. Give useful feedback. Your posts are visible to members.</p></section></aside></div>;
}
function PostCard({ post, onChange }: { post: Post; onChange: () => void }) {
  const [open, setOpen] = useState(false); const [pending, setPending] = useState(false); const [error, setError] = useState("");
  async function act(kind: "reactions" | "bookmark") { setPending(true); setError(""); try { await apiRequest(`/api/posts/${post.id}/${kind}`, { method: "POST" }); onChange(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Request failed."); } finally { setPending(false); } }
  return <article className="feed-post"><div className="feed-post-head"><Avatar name={post.author.name} src={post.author.image || undefined} size={32} /><div><strong>{post.author.name}</strong><span>{post.author.profile?.headline || "DEVNATIC member"} · {new Date(post.createdAt).toLocaleDateString()}</span></div><span className="post-kind">{post.category.replaceAll("_", " ")}</span></div><p className="feed-post-body">{post.body}</p><div className="feed-post-actions"><button disabled={pending} aria-pressed={post.liked} onClick={() => act("reactions")} className={post.liked ? "liked" : ""}>♥ {post.likeCount} {post.liked ? "Liked" : "Like"}</button><button aria-expanded={open} onClick={() => setOpen(!open)}><MessageCircle size={13} /> {post.commentCount} comments</button><button disabled={pending} aria-pressed={post.bookmarked} onClick={() => act("bookmark")}><Bookmark size={13} /> {post.bookmarked ? "Saved" : "Save"}</button></div>{error && <p className="field-error" role="alert">{error}</p>}{open && <CommentThread postId={post.id} />}</article>;
}
function CommentThread({ postId }: { postId: string }) {
  const { data, loading, error, refresh } = useApi<{ comments: { id: string; body: string; author: { name: string } }[] }>(`/api/posts/${postId}/comments`);
  const [body, setBody] = useState(""); const [notice, setNotice] = useState(""); const [pending, setPending] = useState(false);
  return <div className="comment-thread">{loading ? <Busy compact /> : error ? <ErrorState error={error} retry={refresh} /> : data?.comments.map((comment) => <div className="comment" key={comment.id}><strong>{comment.author.name}</strong><p>{comment.body}</p></div>)}<form onSubmit={async (event) => { event.preventDefault(); setPending(true); setNotice(""); try { await apiRequest(`/api/posts/${postId}/comments`, { method: "POST", body: JSON.stringify({ body }) }); setBody(""); refresh(); } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Could not post comment."); } finally { setPending(false); } }}><label className="form-field"><span>Your comment</span><textarea value={body} onChange={(event) => setBody(event.target.value)} required maxLength={2000} /></label><button className="outline-small" disabled={pending || !body.trim()}>{pending ? "Posting..." : "Post comment"}</button></form>{notice && <p className="field-error" role="alert">{notice}</p>}</div>;
}

export function CommunitiesView() {
  const searchParams = useSearchParams();
  const sourceQuery = searchParams.get("q") || "";
  const [filter, setFilter] = useState({ source: sourceQuery, value: sourceQuery });
  const query = filter.source === sourceQuery ? filter.value : sourceQuery;
  const setQuery = (value: string) => setFilter({ source: sourceQuery, value });
  const { data, loading, error, refresh } = useApi<{ communities: { id: string; name: string; description: string; visibility: string; memberCount: number; joined: boolean }[] }>(`/api/communities${query ? `?q=${encodeURIComponent(query)}` : ""}`);
  const [name, setName] = useState(""); const [description, setDescription] = useState(""); const [notice, setNotice] = useState(""); const [pending, setPending] = useState(false);
  async function mutate(url: string, method: string, body?: object) { setPending(true); setNotice(""); try { await apiRequest(url, { method, ...(body ? { body: JSON.stringify(body) } : {}) }); setName(""); setDescription(""); refresh(); } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Could not update community."); } finally { setPending(false); } }
  const filtered = data?.communities.filter((item) => `${item.name} ${item.description}`.toLowerCase().includes(query.toLowerCase())) || [];
  return <><details className="matching-controls"><summary>Create a community</summary><form className="onboarding-form" onSubmit={(event) => { event.preventDefault(); void mutate("/api/communities", "POST", { name, description }); }}><label className="form-field"><span>Community name</span><input value={name} onChange={(event) => setName(event.target.value)} minLength={3} maxLength={80} required /></label><label className="form-field"><span>Description</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} minLength={20} maxLength={1000} required /></label><button className="button button-white" disabled={pending}>Create public community <Plus size={13} /></button></form></details>{notice && <p className="field-error" role="alert">{notice}</p>}<label className="workspace-search community-search"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search communities" aria-label="Search communities" /></label>{loading ? <Busy label="Loading communities..." /> : error ? <ErrorState error={error} retry={refresh} /> : filtered.length ? <div className="community-grid">{filtered.map((community) => <article className="community-card" key={community.id}><span><Layers3 size={17} /></span><h3>{community.name}</h3><p>{community.description}</p><div className="community-card-footer"><span>{community.memberCount} members · {community.visibility.toLowerCase()}</span><button disabled={pending} onClick={() => mutate(`/api/communities/${community.id}/membership`, community.joined ? "DELETE" : "POST")}>{community.joined ? "Leave" : "Join"}</button></div></article>)}</div> : <Empty title="No communities match this view." text="Create a community around a shared interest, or try another search." />}</>;
}

export function VibeView() {
  const { data, loading, error, refresh } = useApi<{ developers: Developer[] }>("/api/developers?role=Vibe%20Coder");
  return <><div className="vibe-intro"><div><span className="section-kicker"><Zap size={13} /> THE VIBE CODING ZONE</span><h2>Different ways to build.<br /><span>One place to find your people.</span></h2><p>Discover creators and coders who enjoy experimenting with AI and low-code tools.</p></div><span className="vibe-emblem"><Sparkles size={32} /></span></div>{loading ? <Busy /> : error ? <ErrorState error={error} retry={refresh} /> : data?.developers.length ? <div className="discovery-grid">{data.developers.map((person) => <PersonCard key={person.id} person={person} />)}</div> : <Empty title="Find the first vibe coders here." text="Creators who select the Vibe Coder role and publish a profile will appear here." action={<Link href="/discover">Explore developers <ArrowRight size={13} /></Link>} />}</>;
}

type Conversation = { id: string; name: string; image: string | null; updatedAt: string; lastMessage: { body: string; createdAt: string } | null };
type ChatMessage = { id: string; body: string; createdAt: string; senderId: string; local?: boolean };

function chatDayKey(value: string) {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function chatDayLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  if (chatDayKey(value) === chatDayKey(today.toISOString())) return "Today";
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (chatDayKey(value) === chatDayKey(yesterday.toISOString())) return "Yesterday";
  return new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(date);
}

function chatClock(value: string) {
  return new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function conversationClock(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  if (date.toDateString() === new Date().toDateString()) return chatClock(value);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

export function MessagesView() {
  const search = useSearchParams(); const [active, setActive] = useState(search.get("conversation") || "");
  const [draft, setDraft] = useState(""); const [notice, setNotice] = useState(""); const [pending, setPending] = useState(false);
  const [filter, setFilter] = useState(""); const [mobileView, setMobileView] = useState<"list" | "chat">("chat");
  const [localMessages, setLocalMessages] = useState<Record<string, ChatMessage[]>>({});
  const [localPreviews, setLocalPreviews] = useState<Record<string, { body: string; createdAt: string }>>({});
  const historyRef = useRef<HTMLDivElement>(null); const composerRef = useRef<HTMLTextAreaElement>(null);
  const account = useAccount();
  const { data, loading, error, refresh } = useApi<{ conversations: Conversation[] }>("/api/conversations", { keepPreviousData: true });
  const conversationRecords = useMemo(() => data?.conversations ?? [], [data?.conversations]);
  const current = conversationRecords.find((item) => item.id === active) || conversationRecords[0];
  const currentId = current?.id;
  const thread = useApi<{ messages: ChatMessage[] }>(currentId ? `/api/conversations/${currentId}/messages` : "", { keepPreviousData: true });
  const refreshThread = thread.refresh;
  const remoteMessages = thread.data?.messages ?? [];
  const remoteMessageIds = new Set(remoteMessages.map((message) => message.id));
  const messages = [...remoteMessages, ...(currentId ? localMessages[currentId] || [] : []).filter((message) => !remoteMessageIds.has(message.id))];
  const latestMessage = messages[messages.length - 1];
  const latestMessageId = latestMessage?.id;
  const conversations = useMemo(() => conversationRecords.map((item) => localPreviews[item.id] ? { ...item, updatedAt: localPreviews[item.id].createdAt, lastMessage: localPreviews[item.id] } : item).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()), [conversationRecords, localPreviews]);
  const filteredConversations = useMemo(() => conversations.filter((item) => `${item.name} ${item.lastMessage?.body || ""}`.toLowerCase().includes(filter.trim().toLowerCase())), [conversations, filter]);

  useEffect(() => { if (currentId) void apiRequest(`/api/conversations/${currentId}/messages`, { method: "PATCH" }).catch(() => { }); }, [currentId]);
  useEffect(() => {
    if (currentId && latestMessageId && latestMessage?.senderId !== account?.user.id) {
      void apiRequest(`/api/conversations/${currentId}/messages`, { method: "PATCH" }).catch(() => { });
    }
  }, [account?.user.id, currentId, latestMessage?.senderId, latestMessageId]);
  useEffect(() => { if (latestMessageId) { const history = historyRef.current; if (history && history.scrollHeight - history.scrollTop - history.clientHeight < 180) history.scrollTo({ top: history.scrollHeight, behavior: "smooth" }); } }, [currentId, latestMessageId]);
  useEffect(() => {
    if (!currentId) return;
    const interval = window.setInterval(() => { if (document.visibilityState === "visible") refreshThread(); }, 3000);
    return () => window.clearInterval(interval);
  }, [currentId, refreshThread]);
  useEffect(() => {
    const interval = window.setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 30000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (!current || !body) return;
    setPending(true); setNotice("");
    try {
      const created = await apiRequest<{ id: string }>(`/api/conversations/${current.id}/messages`, { method: "POST", body: JSON.stringify({ body }) });
      const createdAt = new Date().toISOString();
      const message: ChatMessage = { id: created.id, body, createdAt, senderId: account?.user.id || "", local: true };
      setLocalMessages((previous) => ({ ...previous, [current.id]: [...(previous[current.id] || []), message] }));
      setLocalPreviews((previous) => ({ ...previous, [current.id]: { body, createdAt } }));
      setDraft("");
      if (composerRef.current) composerRef.current.style.height = "auto";
      thread.refresh();
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "Could not send message.");
    } finally {
      setPending(false);
    }
  }

  if (loading && !conversationRecords.length) return <Busy label="Loading conversations..." />;
  if (error && !conversationRecords.length) return <ErrorState error={error} retry={refresh} />;

  return (
    <div className="message-screen" data-mobile-view={current ? mobileView : "list"}>
      <aside className="message-sidebar" aria-label="Your chats">
        <div className="message-sidebar-head">
          <div className="message-sidebar-title"><h2>Chats</h2><Link href="/discover" className="message-new-chat" aria-label="Find someone to message" title="Find someone to message"><SquarePen size={19} /></Link></div>
          <label className="message-search"><Search size={16} /><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Search chats" aria-label="Search chats" /></label>
        </div>
        <div className="message-chat-list">
          {filteredConversations.length ? filteredConversations.map((conversation) => {
            const preview = localPreviews[conversation.id] || conversation.lastMessage;
            const timestamp = preview?.createdAt || conversation.updatedAt;
            return (
              <button key={conversation.id} onClick={() => { setActive(conversation.id); setDraft(""); setNotice(""); setMobileView("chat"); }} className={`conversation message-chat-row ${current?.id === conversation.id ? "conversation-active" : ""}`} aria-current={current?.id === conversation.id ? "true" : undefined}>
                <Avatar name={conversation.name} src={conversation.image || undefined} size={46} />
                <span className="conversation-content"><strong>{conversation.name}</strong><span>{preview?.body || "Start a conversation"}</span></span>
                <time dateTime={timestamp}>{conversationClock(timestamp)}</time>
              </button>
            );
          }) : <div className="message-list-empty">{filter ? "No chats match that search." : "Your conversations will show up here."}</div>}
          {!conversations.length && !filter && <Link className="message-list-discover" href="/discover">Find people to message <ArrowRight size={14} /></Link>}
        </div>
      </aside>

      <section className={`message-main ${current ? "" : "message-main-empty"}`} aria-label={current ? `Conversation with ${current.name}` : "No conversation selected"}>
        {current ? <>
          <header className="message-thread-head">
            <button className="message-thread-back" onClick={() => setMobileView("list")} aria-label="Back to chats"><ChevronLeft size={21} /></button>
            <Avatar name={current.name} src={current.image || undefined} size={42} />
            <div className="message-contact"><strong>{current.name}</strong><span>Private conversation</span></div>
            <button className="message-refresh" onClick={thread.refresh} aria-label="Refresh messages" title="Refresh messages"><RefreshCw size={17} /></button>
          </header>
          {thread.error && !messages.length ? <div className="message-load-error"><p>{thread.error}</p><button onClick={thread.refresh}>Try again</button></div> : (
            <div className="message-history" ref={historyRef} aria-live="polite" aria-relevant="additions text">
              {thread.loading && !messages.length ? <Busy label="Loading messages..." compact /> : messages.length ? messages.map((message, index) => {
                const previous = messages[index - 1];
                const newDay = !previous || chatDayKey(previous.createdAt) !== chatDayKey(message.createdAt);
                const sent = message.local || Boolean(account?.user.id && message.senderId === account.user.id);
                return <div className="message-group" key={message.id}>{newDay && <div className="message-day"><span>{chatDayLabel(message.createdAt)}</span></div>}<div className={`message-row ${sent ? "message-row-sent" : "message-row-received"}`}><div className={`message-bubble ${sent ? "sent" : "received"}`}><p>{message.body}</p><span className="message-meta"><time dateTime={message.createdAt}>{chatClock(message.createdAt)}</time>{sent && <Check size={13} aria-label="Sent" />}</span></div></div></div>;
              }) : <div className="message-first-note"><MessageCircle size={21} /><span>This is the start of your conversation with {current.name}.</span></div>}
            </div>
          )}
          <div className="message-composer-wrap">
            {notice && <p className="message-send-error" role="alert">{notice}</p>}
            <form className="message-input" onSubmit={send}>
              <textarea ref={composerRef} value={draft} onChange={(event) => { setDraft(event.currentTarget.value); event.currentTarget.style.height = "auto"; event.currentTarget.style.height = `${Math.min(event.currentTarget.scrollHeight, 120)}px`; }} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder="Type a message" aria-label="Message" maxLength={5000} rows={1} />
              <button disabled={pending || !draft.trim()} aria-label="Send message" title="Send message"><Send size={17} /></button>
            </form>
            <p className="message-composer-hint">Enter to send · Shift+Enter for a new line</p>
          </div>
        </> : (
          <div className="message-welcome"><span><MessageCircle size={29} /></span><h2>Your chats, all in one place</h2><p>Select a conversation to pick up where you left off, or find a connected developer to start a new one.</p><Link href="/discover" className="button button-outline">Find people <ArrowRight size={14} /></Link></div>
        )}
      </section>
    </div>
  );
}

export function ProfileView({ username }: { username?: string }) {
  const { data, loading, error, refresh } = useApi<{ profile: Developer | null; isOwn: boolean }>(username ? `/api/developers/${encodeURIComponent(username)}` : "/api/profile");
  const [searchUsername, setSearchUsername] = useState("");
  const [githubRepos, setGithubRepos] = useState<{ name: string; fullName: string; owner: string; defaultBranch: string }[]>([]);
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubError, setGithubError] = useState("");
  const [selectedRepo, setSelectedRepo] = useState<{ name: string; fullName: string; owner: string; defaultBranch: string } | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  const [repoContents, setRepoContents] = useState<{ name: string; path: string; type: string; size: number | null; downloadUrl: string | null; htmlUrl: string }[]>([]);
  const [repoBranches, setRepoBranches] = useState<string[]>([]);

  const person = data?.profile;
  const isOwn = data?.isOwn;

  // Auto-load logged-in user's GitHub repos (top 5) when profile loads
  useEffect(() => {
    if (!isOwn || !person?.github) return;
    loadGitHubReposFromAuth();
  }, [isOwn, person?.github]);

  async function loadGitHubReposFromAuth() {
    setGithubLoading(true); setGithubError("");
    try {
      const response = await fetch("/api/github", { cache: "no-store" });
      if (!response.ok) {
        const err = await response.json();
        if (err.connectUrl) {
          setGithubError("");
          return; // GitHub not connected, silently skip
        }
        throw new Error(err.error || "Failed to load GitHub repos.");
      }
      const result = await response.json();
      const top5 = (result.data?.repos || []).slice(0, 5);
      setGithubRepos(top5);
    } catch (cause) {
      setGithubError(cause instanceof Error ? cause.message : "Could not load GitHub repositories.");
    } finally {
      setGithubLoading(false);
    }
  }

  // Load public repos for any GitHub username — no login required
  async function loadGitHubRepos(user: string) {
    setGithubLoading(true); setGithubError("");
    setSelectedRepo(null); setSelectedBranch(null); setRepoContents([]); setRepoBranches([]);
    try {
      const response = await fetch(`/api/github?username=${encodeURIComponent(user)}`, { cache: "no-store" });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to load GitHub repos.");
      }
      const result = await response.json();
      setGithubRepos(result.data?.repos || []);
    } catch (cause) {
      setGithubError(cause instanceof Error ? cause.message : "Could not load GitHub repositories.");
    } finally {
      setGithubLoading(false);
    }
  }

  async function loadRepoBranches(repo: { name: string; fullName: string; owner: string; defaultBranch: string }) {
    setSelectedRepo(repo);
    setSelectedBranch(null);
    setRepoContents([]);
    try {
      const response = await fetch(`/api/github?owner=${encodeURIComponent(repo.owner)}&repo=${encodeURIComponent(repo.name)}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to load branches.");
      const result = await response.json();
      setRepoBranches(result.data?.branches || []);
      setSelectedBranch(repo.defaultBranch);
    } catch (cause) {
      setGithubError(cause instanceof Error ? cause.message : "Could not load branches.");
    }
  }

  async function loadRepoContents(owner: string, repo: string, ref: string, path: string) {
    try {
      const response = await fetch(`/api/github/${encodeURIComponent(path)}?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}&ref=${encodeURIComponent(ref)}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to load repository contents.");
      const result = await response.json();
      setRepoContents(result.data?.contents || []);
    } catch (cause) {
      setGithubError(cause instanceof Error ? cause.message : "Could not load repository contents.");
    }
  }

  function onBranchChange(event: React.ChangeEvent<HTMLSelectElement>) {
    setSelectedBranch(event.target.value);
    setRepoContents([]);
    if (selectedRepo) {
      loadRepoContents(selectedRepo.owner, selectedRepo.name, event.target.value, "");
    }
  }

  function githubSection() {
    const hasRepos = githubRepos.length > 0;
    const showConnect = isOwn && !person?.github && !hasRepos;

    return (
      <>
        {showConnect ? (
          <button className="button button-outline" onClick={() => window.location.href = "/api/auth/sign-in/github"}>
            Connect GitHub to see your repositories
          </button>
        ) : (
          <>
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
              <label className="workspace-search" style={{ width: "auto", minWidth: "200px", marginBottom: 0 }}>
                <Search size={14} />
                <input
                  value={searchUsername}
                  onChange={(event) => setSearchUsername(event.target.value)}
                  onKeyDown={(event) => { if (event.key === "Enter" && searchUsername.trim()) loadGitHubRepos(searchUsername.trim()); }}
                  placeholder="GitHub username"
                  aria-label="Search GitHub username"
                />
              </label>
              <button className="button button-ghost" onClick={() => { if (searchUsername.trim()) loadGitHubRepos(searchUsername.trim()); }} disabled={githubLoading}>
                Search
              </button>
              {isOwn && person?.github && <button className="button button-outline" onClick={loadGitHubReposFromAuth}>Refresh <RefreshCw size={12} /></button>}
            </div>
            {githubLoading ? <span>Loading repositories...</span> : null}
            {!githubLoading && githubRepos.length === 0 && !showConnect && <p>No repositories found.</p>}
            {githubRepos.map((repo) => (
              <button key={repo.fullName} onClick={() => loadRepoBranches(repo)} className={`repo-pill ${selectedRepo?.fullName === repo.fullName ? "active" : ""}`}>{repo.name}</button>
            ))}
            {githubError && <p className="field-error" role="alert">{githubError}</p>}
            {selectedRepo && (
              <div className="profile-github-repo">
                <div className="repo-header">
                  <span><GitBranch size={12} />{selectedRepo.owner}/{selectedRepo.name}</span>
                  <select value={selectedBranch || ""} onChange={onBranchChange} className="branch-select">
                    {repoBranches.map((branch) => <option key={branch} value={branch}>{branch}</option>)}
                  </select>
                </div>
                <div className="file-tree">
                  {repoContents.length === 0 && !githubLoading && <p>No files in this directory.</p>}
                  {repoContents.map((item) => (
                    <div key={item.path} className="file-row">
                      <span>{item.type === "directory" ? <Folder size={13} /> : <FileText size={13} />}</span>
                      <span className={item.type === "directory" ? "dir-name" : "file-name"}>{item.name}</span>
                      {item.type === "file" && item.downloadUrl && <a href={item.downloadUrl} target="_blank" rel="noopener noreferrer" className="file-view-link" title="View file"><ExternalLink size={12} /></a>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </>
    );
  }

  if (loading) return <Busy label="Loading profile..." />;
  if (error) return <ErrorState error={error} retry={refresh} />;
  if (!person) return <Empty title="Make your first impression." text="Your profile appears when you finish onboarding." action={<Link href="/onboarding" className="button button-white">Create your profile <ArrowRight size={13} /></Link>} />;

  return (
    <div className="profile-summary">
      <div className="profile-main-card">
        <div className={`profile-cover ${person.bannerUrl ? "profile-cover-custom" : ""}`} style={person.bannerUrl ? { backgroundImage: `linear-gradient(90deg, #09080bc2 0%, #09080b24 70%), url("${person.bannerUrl}")` } : undefined}>{isOwn && <ProfileMediaUpload kind="banner" value={person.bannerUrl} compact onChange={() => refresh()} />}</div>
        <div className="profile-summary-body">
          <div className="profile-avatar-wrap"><Avatar name={person.name} src={person.avatarUrl} size={76} />{isOwn && <ProfileMediaUpload kind="avatar" value={person.avatarUrl} compact onChange={() => refresh()} />}</div>
          <span className="available-tag">{person.openToWork ? person.availability : "Not available"}</span>
          <h1>{person.name}</h1>
          <p>{person.headline}</p>
          <div className="profile-quickfacts"><span><Globe2 size={12} />{person.location}</span><span><Code2 size={12} />{person.experience} years experience</span><span><Users size={12} />{person.roles.join(" · ")}</span></div>
          <p className="profile-bio">{person.bio}</p>
          <div className="workspace-section-title"><h2>Skill DNA</h2><span className="skill-proof-legend"><i /> Self-reported</span></div>
          <div className="profile-skills">{person.skills.map((item) => <span className="profile-skill" key={item.name}>{item.name}<small>{item.level}</small></span>)}</div>

          {/* GitHub Section */}
          <div className="workspace-section-title" style={{ marginTop: 24 }}>
            <h2>GitHub Repositories <GitBranch size={14} /></h2>
            {githubSection()}
          </div>

          <div className="profile-actions">{isOwn ? <Link href="/onboarding" className="button button-white">Edit profile <ArrowRight size={13} /></Link> : <><ConnectButton username={person.username} /><MessageButton username={person.username} /></>}</div>{person.portfolio && <a className="text-link" href={person.portfolio} target="_blank" rel="noopener noreferrer">Portfolio <ArrowUpRight size={13} /></a>}</div>
      </div>
      <aside className="profile-side-card">
        <h3>Looking for</h3>{person.goals.map((goal) => <p key={goal}>↗ {goal}</p>)}
        <h3 className="availability-title">Availability</h3>
        <p>{person.availability} · {person.hoursPerWeek} hours / week</p>
        <p>{person.workingStyle} collaboration</p>
        <p>{person.timezone}</p>
        <p className="evidence-disclaimer">Skills are self-reported.</p>
      </aside>
    </div>
  );
}

export function SavedView() {
  const { data, loading, error, refresh } = useApi<{ developers: Developer[] }>("/api/saved");
  if (loading) return <Busy />; if (error) return <ErrorState error={error} retry={refresh} />;
  return data?.developers.length ? <div className="discovery-grid">{data.developers.map((person) => <PersonCard saved person={person} key={person.id} />)}</div> : <Empty title="Save a profile to find it here later." text="Use the bookmark control on a developer profile to build your saved list." action={<Link href="/discover">Discover developers <ArrowRight size={13} /></Link>} />;
}
export function MarketplaceView() {
  return <div className="coming-soon workspace-panel"><span><Compass size={21} /></span><span className="section-kicker">NOT AVAILABLE YET</span><h2>Marketplace is a future milestone.</h2><p>Freelance work, hiring, and paid collaborations are not active.</p><Link className="text-link" href="/discover">Meet collaborators in Discover <ArrowRight size={13} /></Link></div>;
}
