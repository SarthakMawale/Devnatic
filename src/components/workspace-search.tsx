"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, BriefcaseBusiness, Clock3, Layers3, Search, Users, X } from "lucide-react";
import { Avatar } from "./brand";
import { LoadingState } from "./loading-state";

type SearchData = {
  people: { username: string; name: string; headline: string; image: string | null; skills: string[] }[];
  projects: { slug: string; name: string; category: string; memberCount: number }[];
  communities: { id: string; name: string; description: string; memberCount: number }[];
};
type SearchState = { query: string; data?: SearchData; error?: string };
const historyKey = (userId: string) => `devnatic:recent-searches:${userId}`;

function readRecent(userId?: string): string[] {
  if (!userId) return [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(historyKey(userId)) || "[]");
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length >= 2 && item.length <= 100).slice(0, 6) : [];
  } catch { return []; }
}

function SearchResults({ data, onSelect }: { data: SearchData; onSelect: () => void }) {
  const groups = [
    { name: "People", icon: Users, items: data.people.map((person) => ({ id: person.username, title: person.name, description: person.headline || person.skills.join(" · ") || `@${person.username}`, href: `/u/${encodeURIComponent(person.username)}`, image: person.image })) },
    { name: "Projects", icon: BriefcaseBusiness, items: data.projects.map((project) => ({ id: project.slug, title: project.name, description: `${project.category} · ${project.memberCount} ${project.memberCount === 1 ? "member" : "members"}`, href: `/projects/${encodeURIComponent(project.slug)}`, image: null })) },
    { name: "Communities", icon: Layers3, items: data.communities.map((community) => ({ id: community.id, title: community.name, description: community.description, href: `/communities?q=${encodeURIComponent(community.name)}`, image: null })) },
  ];
  const count = groups.reduce((total, group) => total + group.items.length, 0);
  if (!count) return <div className="search-empty"><Search size={24}/><h3>No matches yet.</h3><p>Try another name, skill, project, or community.</p></div>;
  return <div className="search-groups">{groups.filter((group) => group.items.length).map(({ name, icon: Icon, items }) => <section key={name} aria-label={name}>
    <h3 className="search-group-heading"><Icon size={13}/>{name}<span>{items.length}</span></h3>
    {items.map((item) => <Link href={item.href} key={item.id} className="search-result" data-search-item onClick={onSelect}>
      {name === "People" ? <Avatar name={item.title} src={item.image || undefined} size={37}/> : <span className="search-result-icon"><Icon size={18}/></span>}
      <span className="search-result-copy"><strong>{item.title}</strong><span>{item.description}</span></span><ArrowUpRight size={15}/>
    </Link>)}
  </section>)}</div>;
}

export function WorkspaceSearch({ userId }: { userId?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [result, setResult] = useState<SearchState | null>(null);
  const normalized = query.trim().replace(/\s+/g, " ");
  const loading = normalized.length >= 2 && result?.query !== normalized;

  const show = useCallback(() => {
    setRecent(readRecent(userId));
    setQuery("");
    setResult(null);
    setInitialized(true);
    setOpen(true);
    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
      input.current?.focus();
    }
  }, [userId]);

  const remember = useCallback((value: string) => {
    const term = value.trim().replace(/\s+/g, " ").slice(0, 100);
    if (term.length < 2 || !userId) return;
    const next = [term, ...recent.filter((item) => item.toLowerCase() !== term.toLowerCase())].slice(0, 6);
    setRecent(next);
    try { localStorage.setItem(historyKey(userId), JSON.stringify(next)); } catch { /* Search remains available when storage is disabled. */ }
  }, [recent, userId]);

  const close = useCallback(() => {
    remember(normalized);
    dialog.current?.close();
    setOpen(false);
  }, [normalized, remember]);

  useEffect(() => {
    if (open && !dialog.current?.open) {
      dialog.current?.showModal();
      input.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.current?.open) close(); else show();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, close, show]);

  useEffect(() => {
    if (!open || normalized.length < 2) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(normalized)}`, { cache: "no-store", signal: controller.signal });
        const payload = await response.json() as { data?: SearchData; error?: string };
        if (!response.ok || !payload.data) throw new Error(payload.error || "Search is unavailable. Please try again.");
        if (!controller.signal.aborted) setResult({ query: normalized, data: payload.data });
      } catch (cause) {
        if (!controller.signal.aborted) setResult({ query: normalized, error: cause instanceof Error ? cause.message : "Search is unavailable. Please try again." });
      }
    }, 250);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [open, normalized]);

  function updateQuery(value: string) {
    setResult(null);
    setQuery(value);
    input.current?.focus();
  }

  function removeRecent(term?: string) {
    const next = term ? recent.filter((item) => item !== term) : [];
    setRecent(next);
    try {
      if (userId) {
        if (next.length) localStorage.setItem(historyKey(userId), JSON.stringify(next));
        else localStorage.removeItem(historyKey(userId));
      }
    } catch { /* The current dialog still updates if storage is unavailable. */ }
  }

  return <>
    <button type="button" className="workspace-search workspace-search-trigger" aria-label="Search Devnatic" aria-haspopup="dialog" aria-expanded={open} onClick={show}>
      <Search size={15}/><span>Search Devnatic</span><kbd>Ctrl K</kbd>
    </button>
    {initialized && typeof document !== "undefined" ? createPortal(<dialog ref={dialog} className="workspace-search-dialog" aria-labelledby="workspace-search-title" aria-describedby="workspace-search-hint"
      onClose={() => { if (!dialog.current?.open) setOpen(false); }} onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      onKeyDown={(event) => {
        const items = Array.from(dialog.current?.querySelectorAll<HTMLElement>("[data-search-item]") || []);
        const current = items.indexOf(document.activeElement as HTMLElement);
        if (event.key === "ArrowDown" && (current >= 0 || document.activeElement === input.current)) {
          event.preventDefault(); items[(current + 1) % items.length]?.focus();
        } else if (event.key === "ArrowUp" && current >= 0) {
          event.preventDefault(); if (current === 0) input.current?.focus(); else items[current - 1]?.focus();
        }
      }}>
      <div className="search-dialog-inner">
        <div className="search-dialog-heading"><span id="workspace-search-title">Search Devnatic</span><button type="button" onClick={close} aria-label="Close search"><X size={18}/></button></div>
        <form className="search-dialog-form" role="search" onSubmit={(event) => { event.preventDefault(); remember(normalized); }}>
          <Search size={20}/><input ref={input} value={query} onChange={(event) => updateQuery(event.target.value)} aria-label="Search people, projects and communities" placeholder="People, skills, projects, communities…" maxLength={100} autoComplete="off" spellCheck={false}/>
          {query && <button type="button" onClick={() => updateQuery("")} aria-label="Clear search"><X size={15}/></button>}
        </form>
        <div className="search-dialog-results" aria-live="polite" aria-busy={loading}>
          {normalized.length < 2 ? <div className="search-recent">
            <div className="search-group-heading"><h3>Recent searches</h3>{recent.length > 0 && <button type="button" onClick={() => removeRecent()}>Clear all</button>}</div>
            {recent.length ? recent.map((term) => <div className="search-recent-row" key={term}>
              <button type="button" data-search-item onClick={() => updateQuery(term)}><Clock3 size={16}/><span>{term}</span><ArrowUpRight size={14}/></button><button type="button" aria-label={`Remove ${term} from recent searches`} onClick={() => removeRecent(term)}><X size={13}/></button>
            </div>) : <div className="search-empty"><Clock3 size={23}/><h3>Your next discovery starts here.</h3><p>Your recent searches will appear here.</p></div>}
          </div> : loading ? <LoadingState label="Finding people and possibilities…" variant="compact" className="search-empty loading-state-search"/> : result?.error ? <div className="search-empty" role="alert"><h3>Couldn’t complete this search.</h3><p>{result.error}</p><button type="button" onClick={() => { setResult(null); setQuery(""); input.current?.focus(); }}>Try another search</button></div> : result?.data ? <SearchResults data={result.data} onSelect={close}/> : null}
        </div>
        <div className="search-dialog-footer" id="workspace-search-hint"><span>People, projects & communities</span><span><kbd>↑</kbd><kbd>↓</kbd> browse <kbd>esc</kbd> close</span></div>
      </div>
    </dialog>, document.body) : null}
  </>;
}
