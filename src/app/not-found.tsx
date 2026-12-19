import Link from "next/link";
import { BrandMark } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <section className="card empty" style={{ maxWidth: 460 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}><BrandMark light /></div>
        <h3>We couldn&apos;t find that page</h3>
        <p>It may have moved, or you may not have access to it.</p>
        <Link className="btn btn-primary" href="/" style={{ marginTop: 18 }}>Go to my workspace</Link>
      </section>
    </main>
  );
}
