import Link from "next/link";
import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { availableSlots, localToDate, type Booked } from "@/lib/slots";
import { DEMO_SERVICES, DEMO_SHOP } from "@/lib/demo-data";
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

type Service = { id: number; name: string; duration_min: number; price_try: number };
type Shop = { id: number; slug: string; name: string; open_hour: number; close_hour: number };

// Veritabanı adresi tanımlı değilse sayfa örnek veriyle çalışır, randevu kaydedilmez.
const HAS_DB = Boolean(process.env.DATABASE_URL);

function todayIstanbul(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
}

async function loadShop(slug: string): Promise<{ shop: Shop; services: Service[] } | null> {
  if (!HAS_DB) {
    if (slug !== DEMO_SHOP.slug) return null;
    return { shop: { id: 0, ...DEMO_SHOP }, services: DEMO_SERVICES };
  }
  const shopRes = await pool.query(
    "SELECT id, slug, name, open_hour, close_hour FROM shops WHERE slug = $1",
    [slug]
  );
  const shop = shopRes.rows[0] as Shop | undefined;
  if (!shop) return null;
  const servicesRes = await pool.query(
    "SELECT id, name, duration_min, price_try FROM services WHERE shop_id = $1 ORDER BY id",
    [shop.id]
  );
  return { shop, services: servicesRes.rows as Service[] };
}

async function loadBooked(shopId: number, day: string, openHour: number, closeHour: number): Promise<Booked[]> {
  if (!HAS_DB) return [];
  const dayStart = localToDate(day, openHour);
  const dayEnd = localToDate(day, closeHour);
  const res = await pool.query(
    `SELECT starts_at, ends_at FROM appointments
     WHERE shop_id = $1 AND status = 'booked'
       AND starts_at < $3 AND ends_at > $2`,
    [shopId, dayStart, dayEnd]
  );
  return res.rows.map((r) => ({ starts_at: new Date(r.starts_at), ends_at: new Date(r.ends_at) }));
}

export default async function BookingPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;

  const data = await loadShop(slug);
  if (!data) notFound();
  const { shop, services } = data;

  const day = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayIstanbul();
  const selected = services.find((s) => String(s.id) === sp.service);

  let slots: string[] = [];
  if (selected) {
    const booked = await loadBooked(shop.id, day, shop.open_hour, shop.close_hour);
    slots = availableSlots({
      day,
      openHour: shop.open_hour,
      closeHour: shop.close_hour,
      durationMin: selected.duration_min,
      booked,
    });
  }

  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand">
          <span className="logo">{shop.name.charAt(0)}</span>
          {shop.name}
        </Link>
        <nav className="nav">
          <a href="#randevu">Randevu</a>
          <Link href={`/${shop.slug}/admin`}>Yönetim</Link>
        </nav>
      </header>

      <section className="hero">
        <h1>Randevunuzu birkaç tıkla alın</h1>
        <p>Hizmetinizi seçin, size uygun saati işaretleyin, gerisini bize bırakın.</p>
        <a href="#randevu" className="btn">Randevu Al</a>
      </section>

      <main className="container" id="randevu">
        {sp.booked && <div className="notice ok">Randevunuz alındı. Görüşmek üzere!</div>}
        {sp.error && <div className="notice err">{sp.error}</div>}
        {!HAS_DB && (
          <div className="notice info">
            Demo modu: veritabanı bağlı değil. Saatler örnek olarak gösteriliyor, randevu kaydedilmez.
          </div>
        )}

        <section className="card">
          <form method="get">
            <h2 className="section-title">1. Hizmet seçin</h2>
            <div className="grid-services">
              {services.map((s) => (
                <label key={s.id} className="service">
                  <input
                    type="radio"
                    name="service"
                    value={s.id}
                    defaultChecked={String(s.id) === sp.service}
                    required
                  />
                  <h3>{s.name}</h3>
                  <span className="meta">{s.duration_min} dakika</span>
                  <span className="price">{s.price_try} TL</span>
                </label>
              ))}
            </div>

            <div className="row">
              <div className="field">
                <label htmlFor="date">Tarih</label>
                <input id="date" type="date" name="date" defaultValue={day} min={todayIstanbul()} required />
              </div>
              <button className="btn" type="submit">Boş saatleri göster</button>
            </div>
          </form>
        </section>

        {selected && (
          <section className="card">
            <h2 className="section-title">2. Saat seçin</h2>
            <p className="meta">
              {selected.name} · {day}
            </p>

            {slots.length === 0 ? (
              <p>Bu gün için boş saat yok. Başka bir tarih deneyin.</p>
            ) : (
              <form action={bookAppointment} className="form" style={{ marginTop: 16 }}>
                <input type="hidden" name="slug" value={shop.slug} />
                <input type="hidden" name="service" value={selected.id} />
                <input type="hidden" name="date" value={day} />

                <div className="slots">
                  {slots.map((t) => (
                    <label key={t} className="slot">
                      <input type="radio" name="time" value={t} required />
                      {t}
                    </label>
                  ))}
                </div>

                <div className="row" style={{ marginTop: 0 }}>
                  <div className="field">
                    <label htmlFor="name">Ad Soyad</label>
                    <input id="name" name="name" required />
                  </div>
                  <div className="field">
                    <label htmlFor="phone">Telefon</label>
                    <input id="phone" name="phone" type="tel" required />
                  </div>
                </div>

                <div>
                  <button className="btn" type="submit" disabled={!HAS_DB}>
                    {HAS_DB ? "Randevuyu onayla" : "Demo modunda kapalı"}
                  </button>
                </div>
              </form>
            )}
          </section>
        )}
      </main>

      <footer className="footer">© {new Date().getFullYear()} {shop.name}</footer>
    </>
  );
}
