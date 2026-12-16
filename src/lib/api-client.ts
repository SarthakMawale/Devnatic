"use client";
import { useCallback, useEffect, useState } from "react";

export async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init, headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || result.message || `Request failed (${response.status}).`);
  return result.data as T;
}

export function useApi<T>(url: string, options: { keepPreviousData?: boolean } = {}) {
  const keepPreviousData = options.keepPreviousData ?? false;
  const [revision, setRevision] = useState(0);
  const key = `${url}:${revision}`;
  const [result, setResult] = useState<{ key: string; url: string; data: T | null; error: string }>({ key: "", url: "", data: null, error: "" });
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    apiRequest<T>(url, { signal: controller.signal }).then((data) => setResult({ key, url, data, error: "" })).catch((cause) => {
      if (!controller.signal.aborted) setResult((previous) => ({ key, url, data: keepPreviousData && previous.url === url ? previous.data : null, error: cause instanceof Error ? cause.message : "The request failed." }));
    });
    return () => controller.abort();
  }, [url, key, keepPreviousData]);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  return { data: url && (result.key === key || (keepPreviousData && result.url === url)) ? result.data : null, error: url && result.key === key ? result.error : "", loading: Boolean(url) && result.key !== key, refresh };
}
