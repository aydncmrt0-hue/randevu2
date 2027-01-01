import Link from "next/link";

export default function Home() {
  return (
    <>
      <header className="topbar">
        <span className="brand">
          <span className="logo">R</span>
          Randevu
        </span>
      </header>

      <section className="hero">
        <h1>Randevu sistemi, tek bir bağlantıda</h1>
        <p>Müşterileriniz randevusunu kendisi alsın, siz takviminizi tek ekranda görün.</p>
        <Link href="/demo-kuafor" className="btn">Demo sayfasını aç</Link>
      </section>

      <main className="container">
        <section className="card">
          <h2 className="section-title">Demo bağlantıları</h2>
          <ul className="meta" style={{ lineHeight: 2 }}>
            <li><Link href="/demo-kuafor">Randevu sayfası</Link></li>
            <li><Link href="/demo-kuafor/admin">Yönetim paneli</Link></li>
          </ul>
        </section>
      </main>
    </>
  );
}
