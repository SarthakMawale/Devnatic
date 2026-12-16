"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Check, MessageCircle, Send, UserPlus } from "lucide-react";
import { useState } from "react";
import { apiRequest, useApi } from "@/lib/api-client";
import { LoadingIndicator } from "./loading-state";

export function ConnectButton({ username }: { username: string }) {
  const { data, loading, refresh } = useApi<{ relationship: "NONE" | "ACCEPTED" | "INCOMING" | "OUTGOING" }>(`/api/connections?username=${encodeURIComponent(username)}`);
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  const state = data?.relationship || "NONE";
  async function request() { setPending(true); setError(""); try { await apiRequest("/api/connections", { method: "POST", body: JSON.stringify({ targetUsername: username }) }); refresh(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not send request."); } finally { setPending(false); } }
  return <div className="action-wrap">{state === "INCOMING" ? <Link className="outline-small" href="/network">Review request</Link> : <button className="outline-small" aria-busy={pending || loading} disabled={pending || loading || state !== "NONE"} onClick={request}>{loading || pending ? <><LoadingIndicator className="loading-indicator-inline"/>{loading ? "Checking..." : "Sending..."}</> : state === "ACCEPTED" ? <><Check size={12}/> Connected</> : state === "OUTGOING" ? <><Check size={12}/> Requested</> : <><UserPlus size={12}/> Connect</>}</button>}{error && <span className="action-error" role="alert">{error}</span>}</div>;
}
export function MessageButton({ username }: { username: string }) {
  const router = useRouter(); const [pending, setPending] = useState(false); const [error, setError] = useState("");
  return <div className="action-wrap"><button className="outline-small" aria-busy={pending} disabled={pending} onClick={async () => { setPending(true); setError(""); try { const result = await apiRequest<{ id: string }>("/api/conversations", { method: "POST", body: JSON.stringify({ username }) }); router.push(`/messages?conversation=${encodeURIComponent(result.id)}`); } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not start conversation."); } finally { setPending(false); } }}><MessageCircle size={12}/>{pending ? <><LoadingIndicator className="loading-indicator-inline"/>Opening...</> : "Message"}</button>{error && <span className="action-error" role="alert">{error}</span>}</div>;
}
export function SaveButton({ id, initialSaved }: { id: string; initialSaved?: boolean }) {
  const { data, loading, refresh } = useApi<{ saved: boolean }>(`/api/saved/${encodeURIComponent(id)}`);
  const saved = data?.saved ?? initialSaved ?? false;
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  async function save() { setPending(true); setError(""); try { await apiRequest(`/api/saved/${encodeURIComponent(id)}`, { method: saved ? "DELETE" : "POST" }); refresh(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update profile."); } finally { setPending(false); } }
  return <div className="save-control"><button disabled={pending || loading} className={`icon-button developer-card-save ${saved ? "saved" : ""}`} onClick={save} aria-busy={pending || loading} aria-pressed={saved} aria-label={saved ? "Remove saved profile" : "Save profile"}>{pending || loading ? <LoadingIndicator className="loading-indicator-inline"/> : <Bookmark size={14} fill={saved ? "currentColor" : "none"}/>}</button>{error && <span className="action-error" role="alert">{error}</span>}</div>;
}
export function PostComposer({ onPosted }: { onPosted: () => void }) {
  const [body, setBody] = useState(""); const [category, setCategory] = useState("BUILD_IN_PUBLIC"); const [error, setError] = useState(""); const [pending, setPending] = useState(false);
  return <form className="feed-composer" onSubmit={async (event) => { event.preventDefault(); setPending(true); setError(""); try { await apiRequest("/api/posts", { method: "POST", body: JSON.stringify({ body, category }) }); setBody(""); onPosted(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create post."); } finally { setPending(false); } }}><textarea aria-label="Post text" value={body} onChange={(event) => setBody(event.target.value)} placeholder="Share what you’re building, learning, or thinking about..." maxLength={5000} required/><div className="feed-composer-footer"><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Post category">{["PROJECT_SHOWCASE", "BUILD_IN_PUBLIC", "QUESTION", "LEARNING", "OPEN_SOURCE", "TECHNICAL_DISCUSSION", "ANNOUNCEMENT"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select><button disabled={!body.trim() || pending} aria-busy={pending}>{pending ? <><LoadingIndicator className="loading-indicator-inline"/>Publishing...</> : <><Send size={12}/>Publish post</>}</button></div>{error && <p className="field-error" role="alert">{error}</p>}</form>;
}
