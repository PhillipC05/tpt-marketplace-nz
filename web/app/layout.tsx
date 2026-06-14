"use client";

import { useState, useEffect } from "react";
import { API } from "@/lib/api";

interface Identity {
  flt: string;
  fullName: string;
  assurance: string;
  isVerified: boolean;
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);

  useEffect(() => {
    fetch(API + "/auth/status", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data.authenticated && data.identity) {
          setIdentity(data.identity);
        }
      })
      .catch(() => {})
      .finally(() => setAuthLoaded(true));
  }, []);

  return (
    <html lang="en">
      <head>
        <title>TPT Marketplace NZ</title>
        <meta name="description" content="Verified P2P Marketplace - Buy and sell with confidence using RealMe verified identity." />
      </head>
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
            {identity ? (
              <>
                <a href="/listings/new" style={{ color: "#c6f6d5", textDecoration: "none", fontSize: "14px" }}>
                  Create Listing
                </a>
                <a href="/messages" style={{ color: "#c6f6d5", textDecoration: "none", fontSize: "14px" }}>
                  Messages
                </a>
                <a href="/my-listings" style={{ color: "#c6f6d5", textDecoration: "none", fontSize: "14px" }}>
                  My Listings
                </a>
                <a href="/favorites" style={{ color: "#c6f6d5", textDecoration: "none", fontSize: "14px" }}>
                  Saved
                </a>
                <span style={{ color: "#c6f6d5", fontSize: "14px", display: "flex", alignItems: "center", gap: "4px" }}>
                  {identity.isVerified && <span title="RealMe Verified">✓</span>}
                  {identity.fullName || "Logged in"}
                </span>
                <a
                  href={API + "/auth/logout"}
                  style={{
                    background: "#276749",
                    color: "white",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    textDecoration: "none",
                    fontSize: "14px",
                  }}
                >
                  Logout
                </a>
              </>
            ) : authLoaded ? (
              <>
                <a href="/listings/new" style={{ color: "#c6f6d5", textDecoration: "none", fontSize: "14px" }}>
                  Create Listing
                </a>
                <a href="/messages" style={{ color: "#c6f6d5", textDecoration: "none", fontSize: "14px" }}>
                  Messages
                </a>
                <a
                  href={API + "/auth/login"}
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
              </>
            ) : null}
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
