import { notFound } from "next/navigation";
import { pool } from "@/lib/db";


export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

// DEMO: bu sayfa şu an kimlik doğrulaması olmadan açık. Canlıya almadan önce giriş eklenmeli.
export default async function AdminPage({ params }: Props) {
  const { slug } = await params;

  const shopRes = await pool.query("SELECT id, name FROM shops WHERE slug = $1", [slug]);
  const shop = shopRes.rows[0];
  if (!shop) notFound();

  const res = await pool.query(
    `SELECT a.id, a.customer_name, a.customer_phone, a.starts_at, a.ends_at, s.name AS service_name
     FROM appointments a
     JOIN services s ON s.id = a.service_id
     WHERE a.shop_id = $1 AND a.status = 'booked' AND a.ends_at > now()
     ORDER BY a.starts_at
     LIMIT 200`,
    [shop.id]
  );

  const fmt = (d: Date) =>
    new Date(d).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "short", timeStyle: "short" });

  return (
    <main style={{ maxWidth: 720, margin: "40px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1>{shop.name} · Yaklaşan randevular</h1>
      {res.rows.length === 0 ? (
        <p>Yaklaşan randevu yok.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th align="left">Saat</th>
              <th align="left">Müşteri</th>
              <th align="left">Telefon</th>
              <th align="left">Hizmet</th>
            </tr>
          </thead>
          <tbody>
            {res.rows.map((r) => (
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
    </main>
  );
}
