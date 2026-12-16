export function mailConfigured() { return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM); }
export async function sendAuthEmail(to: string, subject: string, text: string) {
  if (!mailConfigured()) throw new Error("Transactional email is not configured.");
  const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text }), signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error("Transactional email delivery failed.");
}
