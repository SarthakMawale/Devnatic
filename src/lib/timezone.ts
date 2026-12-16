/** Current UTC offset including daylight saving time and fractional-hour zones. */
export function utcOffsetForZone(timezone: string, date = new Date()) {
  const name = new Intl.DateTimeFormat("en", { timeZone: timezone, timeZoneName: "shortOffset" }).formatToParts(date).find((part) => part.type === "timeZoneName")?.value;
  const match = name?.match(/^GMT([+-])(\d{1,2})(?::(\d{2}))?$/);
  return match ? (match[1] === "-" ? -1 : 1) * (Number(match[2]) + Number(match[3] || 0) / 60) : 0;
}
