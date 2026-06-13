import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TPT Marketplace NZ",
  description: "Verified P2P Marketplace - Buy and sell with confidence using RealMe verified identity.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
        <nav style={{
          background: "#22543d",
          color: "white",
          padding: "16px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
            <a href="/" style={{ color: "white", textDecoration: "none", fontSize: "20px", fontWeight: "bold" }}>
              TPT Marketplace
            </a>
            <a href="/listings" style={{ color: "#c6f6d5", textDecoration: "none", fontSize: "14px" }}>
              Browse Listings
            </a>
          </div>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <a href="/listings/new" style={{ color: "#c6f6d5", textDecoration: "none", fontSize: "14px" }}>
              Create Listing
            </a>
            <a href="/messages" style={{ color: "#c6f6d5", textDecoration: "none", fontSize: "14px" }}>
              Messages
            </a>
            <a
              href={process.env.NEXT_PUBLIC_API_URL + "/auth/login"}
              style={{
                background: "#276749",
                color: "white",
                padding: "8px 16px",
                borderRadius: "6px",
                textDecoration: "none",
                fontSize: "14px",
              }}
            >
              Login with RealMe
            </a>
          </div>
        </nav>
        <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "24px" }}>
          {children}
        </main>
        <footer style={{
          borderTop: "1px solid #e2e8f0",
          padding: "24px",
          textAlign: "center",
          color: "#718096",
          fontSize: "14px",
        }}>
          <p>TPT Verified P2P Marketplace &copy; {new Date().getFullYear()}</p>
          <p style={{ fontSize: "12px", marginTop: "4px" }}>
            All listings require RealMe authentication. High-value categories require verified identity.
          </p>
        </footer>
      </body>
    </html>
  );
}