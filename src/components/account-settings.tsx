"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Download, ExternalLink, FolderGit, LogOut, Shield, Trash2 } from "lucide-react";
import { apiRequest, useApi } from "@/lib/api-client";
import { LoadingIndicator, LoadingState } from "./loading-state";

export function AccountSettings() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [error, setError] = useState("");
  async function run(action: () => Promise<void>) {
    setPending(true); setError(""); setMessage("");
    try { await action(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Account action failed."); }
    finally { setPending(false); }
  }
  async function exportAccount() {
    const response = await fetch("/api/account/export", { cache: "no-store" });
    if (!response.ok) { const result = await response.json(); throw new Error(result.error || "Could not export account."); }
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a"); link.href = url; link.download = "devnatic-account-export.json";
    document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    setMessage("Your account export downloaded.");
  }
  async function signOut() {
    const response = await fetch("/api/auth/sign-out", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    if (!response.ok) throw new Error("Could not sign out.");
    router.replace("/login"); router.refresh();
  }
  async function deleteAccount() {
    await apiRequest("/api/account", { method: "DELETE", body: JSON.stringify({ confirmation: confirmDelete }) });
    router.replace("/"); router.refresh();
  }
  return <div className="settings-form">
    <div><span className="section-kicker"><Shield size={13}/> ACCOUNT CONTROLS</span><h2>Your information is yours.</h2><p>Manage your profile, download your data, or delete your account.</p></div>
    <div className="settings-row"><span><strong>Profile and visibility</strong><p>Edit your skills, availability, and whether members can discover your profile.</p></span><Link className="button button-outline" href="/onboarding">Edit profile <ArrowRight size={13}/></Link></div>
    <div className="settings-row"><span><strong>GitHub connection</strong><p>Connect your GitHub account to show your repositories and files on your profile.</p></span><button className="button button-ghost" onClick={() => { window.location.href = "/api/auth/sign-in/github"; }}><FolderGit size={13}/> Connect GitHub account</button></div>
    <div className="settings-row"><span><strong>Password</strong><p>Request a secure link to set or reset an email password for this account.</p></span><Link className="button button-outline" href="/forgot-password">Reset password</Link></div>
    <div className="settings-row"><span><strong>Export account data</strong><p>Download your profile, contributions, memberships, and connections.</p></span><button disabled={pending} aria-busy={pending} className="button button-outline" onClick={() => run(exportAccount)}>{pending ? <LoadingIndicator className="loading-indicator-inline"/> : <Download size={13}/>} Export data</button></div>
    <div className="settings-row"><span><strong>Sign out</strong><p>Sign in again before deleting an account if your session is over five minutes old.</p></span><button disabled={pending} aria-busy={pending} className="button button-outline" onClick={() => run(signOut)}>{pending ? <LoadingIndicator className="loading-indicator-inline"/> : <LogOut size={13}/>} Sign out</button></div>
    <div className="danger-zone"><strong>Delete account</strong><p>This permanently deletes your account, contributions, owned projects and owned communities, including their shared workspace data. Other members lose access to those workspaces. Export your data first.</p><label className="form-field"><span>Type <code>DELETE MY ACCOUNT</code> to confirm</span><input value={confirmDelete} onChange={(event) => setConfirmDelete(event.target.value)} autoComplete="off"/></label><button className="button danger-button" aria-busy={pending} onClick={() => run(deleteAccount)} disabled={pending || confirmDelete !== "DELETE MY ACCOUNT"}><Trash2 size={13}/>{pending ? <><LoadingIndicator className="loading-indicator-inline"/>Working...</> : "Delete my account"}</button></div>
    {error && <p className="field-error" role="alert">{error}</p>}{message && <p className="inline-feedback" role="status"><Check size={13}/>{message}</p>}
    <Link href="/privacy" className="text-link">Read the privacy notice <ArrowRight size={13}/></Link>
  </div>;
}

export function NotificationsView() {
  const { data, loading, error, refresh } = useApi<{ notifications: { id: string; title: string; body: string; href: string | null; createdAt: string; readAt: string | null }[] }>("/api/notifications");
  const [notice, setNotice] = useState(""); const [pending, setPending] = useState(false);
  async function markRead(id?: string) { setPending(true); setNotice(""); try { await apiRequest("/api/notifications", { method: "PATCH", body: JSON.stringify(id ? { id } : {}) }); refresh(); } catch (cause) { setNotice(cause instanceof Error ? cause.message : "Could not update notifications."); } finally { setPending(false); } }
  if (loading) return <LoadingState label="Loading notifications..."/>;
  if (error) return <div className="service-state" role="alert"><p>{error}</p><button className="button button-outline" onClick={refresh}>Retry</button></div>;
  return <>{notice && <p className="field-error" role="alert">{notice}</p>}{data?.notifications.length ? <><div className="workspace-section-title"><h2>Recent updates</h2><button className="outline-small" aria-busy={pending} disabled={pending} onClick={() => markRead()}>{pending && <LoadingIndicator className="loading-indicator-inline"/>}Mark all read</button></div><div className="pending-list">{data.notifications.map((item) => <div className="pending-row" key={item.id}><div><Link href={item.href?.startsWith("/") && !item.href.startsWith("//") ? item.href : "/dashboard"}><strong>{item.title}</strong></Link><span>{item.body} · {new Date(item.createdAt).toLocaleString()}</span></div>{!item.readAt && <button className="outline-small" aria-busy={pending} disabled={pending} onClick={() => markRead(item.id)}>{pending && <LoadingIndicator className="loading-indicator-inline"/>}Mark read</button>}</div>)}</div></> : <div className="empty-state"><span><Check size={18}/></span><h3>You’re all caught up.</h3><p>Connection, project, and message updates appear here.</p></div>}</>;
}
