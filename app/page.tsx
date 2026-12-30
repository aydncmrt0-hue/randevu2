import Link from "next/link";

export default function Home() {
  return (
    <main style={{ maxWidth: 560, margin: "40px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1>Randevu Demo</h1>
      <p>Demo kuaför sayfası:</p>
      <ul>
        <li><Link href="/demo-kuafor">Randevu sayfası</Link></li>
        <li><Link href="/demo-kuafor/admin">Yönetim paneli (demo, giriş yok)</Link></li>
      </ul>
    </main>
  );
}
