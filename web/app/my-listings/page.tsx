"use client";

import { useState, useEffect } from "react";
import { API } from "@/lib/api";
import { getCategoryIcon } from "@/lib/categories";

interface Listing {
  id: string;
  title: string;
  category: string;
  price: number;
  currency: string;
  status: string;
  createdAt: string;
  images: string[];
}

const STATUS_COLORS: Record<string, string> = {
  active: "#38a169",
  draft: "#718096",
  pending: "#d69e2e",
  sold: "#3182ce",
  expired: "#e53e3e",
  cancelled: "#a0aec0",
};

export default function MyListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchMyListings();
  }, []);

  const fetchMyListings = async () => {
    try {
      const res = await fetch(API + "/my-listings", { credentials: "include" });
      if (res.status === 401 || res.status === 302) {
        window.location.href = API + "/auth/login";
        return;
      }
      const data = await res.json();
      setListings(data.items || []);
    } catch (err) {
      setError("Failed to load your listings.");
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(API + "/listings/" + id + "/status", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to update status");
      }
      setListings((prev) => prev.map((l) => l.id === id ? { ...l, status } : l));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deleteListing = async (id: string) => {
    if (!confirm("Delete this listing? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const res = await fetch(API + "/listings/" + id, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to delete listing");
      }
      setListings((prev) => prev.filter((l) => l.id !== id));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const formatPrice = (price: number, currency: string) => {
    if (!price) return "No price";
    return "$" + price.toLocaleString("en-NZ") + " " + currency;
  };

  if (loading) {
    return <div style={{ textAlign: "center", padding: "40px", color: "#718096" }}>Loading your listings...</div>;
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <h1 style={{ fontSize: "28px", margin: 0 }}>My Listings</h1>
        <a
          href="/listings/new"
          style={{ background: "#22543d", color: "white", padding: "10px 20px", borderRadius: "6px", textDecoration: "none", fontSize: "14px" }}
        >
          + Create Listing
        </a>
      </div>

      {error && (
        <div style={{ background: "#fff5f5", border: "1px solid #fed7d7", borderRadius: "8px", padding: "12px 16px", marginBottom: "16px", color: "#c53030", fontSize: "14px" }}>
          {error}
        </div>
      )}

      {listings.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", color: "#718096" }}>
          <div style={{ fontSize: "48px", marginBottom: "12px" }}>📋</div>
          <h3 style={{ margin: "0 0 8px 0", color: "#4a5568" }}>No listings yet</h3>
          <p style={{ margin: 0 }}>Create your first listing to get started.</p>
        </div>
      ) : (
        <div style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f7fafc", borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ padding: "12px 16px", textAlign: "left", fontSize: "13px", color: "#718096", fontWeight: 600 }}>Listing</th>
                <th style={{ padding: "12px 16px", textAlign: "left", fontSize: "13px", color: "#718096", fontWeight: 600 }}>Price</th>
                <th style={{ padding: "12px 16px", textAlign: "left", fontSize: "13px", color: "#718096", fontWeight: 600 }}>Status</th>
                <th style={{ padding: "12px 16px", textAlign: "left", fontSize: "13px", color: "#718096", fontWeight: 600 }}>Created</th>
                <th style={{ padding: "12px 16px", textAlign: "right", fontSize: "13px", color: "#718096", fontWeight: 600 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((listing, i) => (
                <tr key={listing.id} style={{ borderBottom: i < listings.length - 1 ? "1px solid #e2e8f0" : "none" }}>
                  <td style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div style={{ width: "40px", height: "40px", borderRadius: "6px", background: "#f7fafc", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px", flexShrink: 0, overflow: "hidden" }}>
                        {listing.images?.length > 0 ? (
                          <img src={listing.images[0]} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "6px" }} />
                        ) : (
                          getCategoryIcon(listing.category)
                        )}
                      </div>
                      <div>
                        <a href={"/listings/" + listing.id} style={{ fontWeight: 600, fontSize: "14px", color: "#2d3748", textDecoration: "none" }}>
                          {listing.title}
                        </a>
                        <div style={{ fontSize: "12px", color: "#a0aec0", marginTop: "2px" }}>{listing.category}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "14px 16px", fontSize: "14px", color: "#22543d", fontWeight: 600 }}>
                    {formatPrice(listing.price, listing.currency)}
                  </td>
                  <td style={{ padding: "14px 16px" }}>
                    <select
                      value={listing.status}
                      onChange={(e) => updateStatus(listing.id, e.target.value)}
                      style={{
                        padding: "4px 8px",
                        border: "1px solid #e2e8f0",
                        borderRadius: "4px",
                        fontSize: "13px",
                        color: STATUS_COLORS[listing.status] || "#4a5568",
                        background: "white",
                        cursor: "pointer",
                      }}
                    >
                      {["active", "draft", "pending", "sold", "cancelled"].map((s) => (
                        <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: "14px 16px", fontSize: "13px", color: "#718096" }}>
                    {new Date(listing.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right" }}>
                    <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                      <a
                        href={"/listings/" + listing.id + "/edit"}
                        style={{ background: "#ebf8ff", color: "#2b6cb0", padding: "6px 12px", borderRadius: "4px", textDecoration: "none", fontSize: "13px" }}
                      >
                        Edit
                      </a>
                      <button
                        onClick={() => deleteListing(listing.id)}
                        disabled={deletingId === listing.id}
                        style={{ background: "#fff5f5", color: "#c53030", padding: "6px 12px", borderRadius: "4px", border: "none", fontSize: "13px", cursor: "pointer" }}
                      >
                        {deletingId === listing.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
