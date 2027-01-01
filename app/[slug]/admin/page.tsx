import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { DEMO_SHOP } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

type Row = {
  id: number;
  customer_name: string;
  customer_phone: string;
  starts_at: Date;
  service_name: string;
};

const HAS_DB = Boolean(process.env.DATABASE_URL);

// DEMO: bu sayfa şu an kimlik doğrulaması olmadan açık. Canlıya almadan önce giriş eklenmeli.
export default async function AdminPage({ params }: Props) {
  const { slug } = await params;

  let shopName: string;
  let rows: Row[] = [];

  if (!HAS_DB) {
    if (slug !== DEMO_SHOP.slug) notFound();
    shopName = DEMO_SHOP.name;
  } else {
    const shopRes = await pool.query("SELECT id, name FROM shops WHERE slug = $1", [slug]);
    const shop = shopRes.rows[0];
    if (!shop) notFound();
    shopName = shop.name;
    const res = await pool.query(
      `SELECT a.id, a.customer_name, a.customer_phone, a.starts_at, s.name AS service_name
       FROM appointments a
       JOIN services s ON s.id = a.service_id
       WHERE a.shop_id = $1 AND a.status = 'booked' AND a.ends_at > now()
       ORDER BY a.starts_at
       LIMIT 200`,
      [shop.id]
    );
    rows = res.rows as Row[];
  }

  const fmt = (d: Date) =>
    new Date(d).toLocaleString("tr-TR", {
      timeZone: "Europe/Istanbul",
      dateStyle: "short",
      timeStyle: "short",
    });

  return (
    <>
      <header className="topbar">
        <span className="brand">
          <span className="logo">{shopName.charAt(0)}</span>
          {shopName} · Yönetim
        </span>
        <nav className="nav">
          <a href={`/${slug}`}>Randevu sayfası</a>
        </nav>
      </header>

      <main className="container">
        {!HAS_DB && (
          <div className="notice info">
            Demo modu: veritabanı bağlı değil, liste boş görünür. Giriş ekranı henüz yok.
          </div>
        )}
        <section className="card">
          <h2 className="section-title">Yaklaşan randevular</h2>
          {rows.length === 0 ? (
            <p className="meta">Yaklaşan randevu yok.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Saat</th>
                  <th>Müşteri</th>
                  <th>Telefon</th>
                  <th>Hizmet</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{fmt(r.starts_at)}</td>
                    <td>{r.customer_name}</td>
                    <td>{r.customer_phone}</td>
                    <td>{r.service_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </>
  );
}
