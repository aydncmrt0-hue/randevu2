import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { availableSlots, localToDate } from "@/lib/slots";
import { bookAppointment } from "./actions";


export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    service?: string;
    date?: string;
    booked?: string;
    error?: string;
  }>;
};

function todayIstanbul(): string {
  // "sv-SE" biçimi YYYY-MM-DD verir
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
}

export default async function BookingPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;

  const shopRes = await pool.query(
    "SELECT id, name, open_hour, close_hour FROM shops WHERE slug = $1",
    [slug]
  );
  const shop = shopRes.rows[0];
  if (!shop) notFound();

  const servicesRes = await pool.query(
    "SELECT id, name, duration_min, price_try FROM services WHERE shop_id = $1 ORDER BY id",
    [shop.id]
  );
  const services = servicesRes.rows as {
    id: number;
    name: string;
    duration_min: number;
    price_try: number;
  }[];

  const day = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayIstanbul();
  const selected = services.find((s) => String(s.id) === sp.service);

  let slots: string[] = [];
  if (selected) {
    const dayStart = localToDate(day, shop.open_hour);
    const dayEnd = localToDate(day, shop.close_hour);
    const bookedRes = await pool.query(
      `SELECT starts_at, ends_at FROM appointments
       WHERE shop_id = $1 AND status = 'booked'
         AND starts_at < $3 AND ends_at > $2`,
      [shop.id, dayStart, dayEnd]
    );
    slots = availableSlots({
      day,
      openHour: shop.open_hour,
      closeHour: shop.close_hour,
      durationMin: selected.duration_min,
      booked: bookedRes.rows.map((r) => ({
        starts_at: new Date(r.starts_at),
        ends_at: new Date(r.ends_at),
      })),
    });
  }

  return (
    <main style={{ maxWidth: 560, margin: "40px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1>{shop.name}</h1>
      <p>Randevu al</p>

      {sp.booked && <p style={{ color: "green" }}>Randevunuz alındı.</p>}
      {sp.error && <p style={{ color: "crimson" }}>{sp.error}</p>}

      <form method="get" style={{ display: "grid", gap: 8, marginBottom: 24 }}>
        <label>
          Hizmet
          <select name="service" defaultValue={sp.service ?? ""} required style={{ display: "block", width: "100%" }}>
            <option value="" disabled>Seçin</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.duration_min} dk, {s.price_try} TL)
              </option>
            ))}
          </select>
        </label>
        <label>
          Tarih
          <input type="date" name="date" defaultValue={day} min={todayIstanbul()} required style={{ display: "block", width: "100%" }} />
        </label>
        <button type="submit">Saatleri göster</button>
      </form>

      {selected && (
        <section>
          <h2>Boş saatler ({day})</h2>
          {slots.length === 0 ? (
            <p>Bu gün için boş saat yok.</p>
          ) : (
            <form action={bookAppointment} style={{ display: "grid", gap: 8 }}>
              <input type="hidden" name="slug" value={slug} />
              <input type="hidden" name="service" value={selected.id} />
              <input type="hidden" name="date" value={day} />

              <label>
                Saat
                <select name="time" required style={{ display: "block", width: "100%" }}>
                  {slots.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Ad Soyad
                <input name="name" required style={{ display: "block", width: "100%" }} />
              </label>
              <label>
                Telefon
                <input name="phone" type="tel" required style={{ display: "block", width: "100%" }} />
              </label>
              <button type="submit">Randevu al</button>
            </form>
          )}
        </section>
      )}
    </main>
  );
}
