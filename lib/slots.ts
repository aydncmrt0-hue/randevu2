// Saat dilimi: Türkiye (UTC+03:00). Sunucu hangi saat diliminde çalışırsa çalışsın tutarlı olsun diye sabit offset kullanılır.
export const TZ_OFFSET = "+03:00";
export const SLOT_STEP_MIN = 30;

export type Booked = { starts_at: Date; ends_at: Date };

/** "2026-12-31" + 14 -> Date (İstanbul saatiyle 14:00) */
export function localToDate(day: string, hour: number, minute = 0): Date {
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return new Date(`${day}T${hh}:${mm}:00${TZ_OFFSET}`);
}

/**
 * Verilen gün ve hizmet süresi için boş başlangıç saatlerini döndürür.
 * - Dükkan açılış/kapanış saatleri arasında, SLOT_STEP_MIN aralıklarla bakar.
 * - Hizmet bitişi kapanıştan sonra kalacak saatleri atlar.
 * - Mevcut randevularla çakışanları atlar.
 * - Geçmiş saatleri atlar.
 */
export function availableSlots(opts: {
  day: string;
  openHour: number;
  closeHour: number;
  durationMin: number;
  booked: Booked[];
  now?: Date;
}): string[] {
  const { day, openHour, closeHour, durationMin, booked } = opts;
  const now = opts.now ?? new Date();
  const result: string[] = [];

  const dayStart = localToDate(day, openHour);
  const closeAt = localToDate(day, closeHour);

  for (
    let start = dayStart.getTime();
    start + durationMin * 60_000 <= closeAt.getTime();
    start += SLOT_STEP_MIN * 60_000
  ) {
    const s = start;
    const e = start + durationMin * 60_000;

    if (s <= now.getTime()) continue;

    const clashes = booked.some(
      (b) => b.starts_at.getTime() < e && b.ends_at.getTime() > s
    );
    if (clashes) continue;

    result.push(
      new Date(s).toLocaleTimeString("tr-TR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Istanbul",
      })
    );
  }
  return result;
}
