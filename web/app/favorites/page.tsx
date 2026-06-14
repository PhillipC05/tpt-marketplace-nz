"use client";

import { useState, useEffect } from "react";
import { API } from "@/lib/api";
import ListingCard from "@/components/ListingCard";

export default function FavoritesPage() {
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notLoggedIn, setNotLoggedIn] = useState(false);

  useEffect(() => {
    fetchFavorites();
  }, []);

  const fetchFavorites = async () => {
    try {
      const res = await fetch(API + "/favorites", { credentials: "include" });
      if (res.status === 401) {
        setNotLoggedIn(true);
        return;
      }
      const data = await res.json();
      setListings(data.items || []);
    } catch (err) {
      console.error("Failed to fetch favorites:", err);
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = async (listingId: string) => {
    try {
      await fetch(API + "/favorites/" + listingId, {
        method: "POST",
        credentials: "include",
      });
      // Remove from local list (it was favorited, now unfavorited)
      setListings((prev) => prev.filter((l) => l.id !== listingId));
    } catch {
      // Ignore
    }
  };

  if (notLoggedIn) {
    return (
      <div style={{ textAlign: "center", padding: "80px 20px" }}>
        <div style={{ fontSize: "48px", marginBottom: "16px" }}>🔐</div>
        <h2 style={{ margin: "0 0 8px 0", color: "#4a5568" }}>Login required</h2>
        <p style={{ color: "#718096", marginBottom: "24px" }}>Sign in with RealMe to see your saved listings.</p>
        <a href={API + "/auth/login"} style={{
          background: "#22543d",
          color: "white",
          padding: "12px 24px",
          borderRadius: "6px",
          textDecoration: "none",
          fontSize: "14px",
        }}>
          Login with RealMe
        </a>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>Saved Listings</h1>
      <p style={{ color: "#718096", marginBottom: "24px" }}>
        {loading ? "" : listings.length === 0
          ? "You haven't saved any listings yet."
          : `${listings.length} saved listing${listings.length !== 1 ? "s" : ""}`
        }
      </p>

      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#718096" }}>Loading...</div>
      ) : listings.length === 0 ? (
        <div style={{
          textAlign: "center",
          padding: "60px 20px",
          background: "white",
          border: "1px solid #e2e8f0",
          borderRadius: "8px",
          color: "#718096",
        }}>
          <div style={{ fontSize: "48px", marginBottom: "12px" }}>🤍</div>
          <h3 style={{ margin: "0 0 8px 0", color: "#4a5568" }}>No saved listings</h3>
          <p style={{ margin: "0 0 20px 0" }}>Tap the heart icon on any listing to save it here.</p>
          <a href="/listings" style={{
            background: "#22543d",
            color: "white",
            padding: "10px 20px",
            borderRadius: "6px",
            textDecoration: "none",
            fontSize: "14px",
          }}>
            Browse Listings
          </a>
        </div>
      ) : (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: "20px",
        }}>
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              isFavorited={true}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
