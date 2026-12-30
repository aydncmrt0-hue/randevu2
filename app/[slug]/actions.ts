"use server";

import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { localToDate } from "@/lib/slots";

export async function bookAppointment(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const serviceId = Number(formData.get("service"));
  const day = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  function back(msg: string): never {
    redirect(
      `/${slug}?service=${serviceId}&date=${day}&error=${encodeURIComponent(msg)}`
    );
  }

  if (!name || !phone) back("Ad ve telefon zorunlu.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) back("Geçersiz tarih.");
  const m = /^(\d{2}):(\d{2})$/.exec(time);
  if (!m) back("Geçersiz saat.");

  const client = await pool.connect();
  let bookedOk = false;
  try {
    await client.query("BEGIN");

    // Aynı dükkanın randevularını sıraya koy (iki kişi aynı anda aynı saati alamasın).
    const shopRes = await client.query(
      "SELECT id, open_hour, close_hour FROM shops WHERE slug = $1 FOR UPDATE",
      [slug]
    );
    const shop = shopRes.rows[0];
    if (!shop) throw new Error("Dükkan bulunamadı.");

    const svcRes = await client.query(
      "SELECT id, duration_min FROM services WHERE id = $1 AND shop_id = $2",
      [serviceId, shop.id]
    );
    const svc = svcRes.rows[0];
    if (!svc) throw new Error("Hizmet bulunamadı.");

    const starts = localToDate(day, Number(m[1]), Number(m[2]));
    const ends = new Date(starts.getTime() + svc.duration_min * 60_000);

    const openAt = localToDate(day, shop.open_hour);
    const closeAt = localToDate(day, shop.close_hour);
    if (starts < openAt || ends > closeAt) throw new Error("Çalışma saatleri dışında.");
    if (starts.getTime() <= Date.now()) throw new Error("Geçmiş bir saat seçilemez.");

    const clash = await client.query(
      `SELECT 1 FROM appointments
       WHERE shop_id = $1 AND status = 'booked'
         AND starts_at < $3 AND ends_at > $2`,
      [shop.id, starts, ends]
    );
    if (clash.rowCount && clash.rowCount > 0) throw new Error("Bu saat artık dolu.");

    await client.query(
      `INSERT INTO appointments
         (shop_id, service_id, customer_name, customer_phone, starts_at, ends_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [shop.id, svc.id, name, phone, starts, ends]
    );

    await client.query("COMMIT");
    bookedOk = true;
  } catch (err) {
    await client.query("ROLLBACK");
    const msg = err instanceof Error ? err.message : "Bir hata oluştu.";
    back(msg);
  } finally {
    client.release();
  }

  if (bookedOk) redirect(`/${slug}?booked=1`);
}
