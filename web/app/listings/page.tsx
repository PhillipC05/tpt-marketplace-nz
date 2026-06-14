"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import ListingCard from "../../components/ListingCard";
import { API } from "@/lib/api";
import { CATEGORIES } from "@/lib/categories";

const NzMap = dynamic(() => import("@/components/NzMap"), { ssr: false });

const NZ_REGIONS = [
  "Northland", "Auckland", "Waikato", "Bay of Plenty", "Gisborne",
  "Hawke's Bay", "Taranaki", "Manawatu-Whanganui", "Wellington",
  "Tasman", "Nelson", "Marlborough", "West Coast", "Canterbury",
  "Otago", "Southland",
];

export default function ListingsPage() {
  const [listings, setListings] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [page, setPage] = useState(1);
  const [showMap, setShowMap] = useState(false);
  const [favoritedIds, setFavoritedIds] = useState<Set<string>>(new Set());
  const limit = 20;

  // Load user's favorites once on mount so we can show hearts
  useEffect(() => {
    fetch(API + "/favorites", { credentials: "include" })
      .then((r) => r.ok ? r.json() : { items: [] })
      .then((d) => setFavoritedIds(new Set((d.items || []).map((l: any) => l.id))))
      .catch(() => {});
  }, []);

  // Debounce search text so we don't fire on every keystroke
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set("q", debouncedSearch);
      if (selectedCategory) params.set("category", selectedCategory);
      if (selectedRegion) params.set("region", selectedRegion);
      if (priceMin) params.set("priceMin", priceMin);
      if (priceMax) params.set("priceMax", priceMax);
      params.set("page", String(page));
      params.set("limit", String(limit));

      const res = await fetch(API + "/listings?" + params.toString());
      const data = await res.json();
      setListings(data.items || []);
      setTotal(data.total || 0);
    } catch (err) {
      console.error("Failed to fetch listings:", err);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, selectedCategory, selectedRegion, priceMin, priceMax, page]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const toggleFavorite = async (listingId: string) => {
    try {
      await fetch(API + "/favorites/" + listingId, { method: "POST", credentials: "include" });
      setFavoritedIds((prev) => {
        const next = new Set(prev);
        if (next.has(listingId)) next.delete(listingId);
        else next.add(listingId);
        return next;
      });
    } catch {
      // Ignore
    }
  };

  // Build region → count map from current results for the map
  const regionCounts: Record<string, number> = {};
  listings.forEach((l) => {
    if (l.region) regionCounts[l.region] = (regionCounts[l.region] || 0) + 1;
  });

  // Reset to page 1 when any filter changes
  const setFilter = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setPage(1);
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1 style={{ fontSize: "28px", margin: 0 }}>Browse Listings</h1>
        <button
          onClick={() => setShowMap((v) => !v)}
          style={{
            padding: "8px 16px",
            border: "1px solid #e2e8f0",
            borderRadius: "6px",
            background: showMap ? "#22543d" : "white",
            color: showMap ? "white" : "#4a5568",
            cursor: "pointer",
            fontSize: "14px",
          }}
        >
          {showMap ? "Hide Map" : "Map View"}
        </button>
      </div>

      {showMap && (
        <div style={{ marginBottom: "24px" }}>
          <NzMap
            regionCounts={regionCounts}
            selectedRegion={selectedRegion}
            onSelectRegion={(r) => { setSelectedRegion(r); setPage(1); }}
          />
          {selectedRegion && (
            <p style={{ fontSize: "13px", color: "#718096", marginTop: "8px" }}>
              Showing listings in <strong>{selectedRegion}</strong> —{" "}
              <button
                onClick={() => { setSelectedRegion(""); setPage(1); }}
                style={{ background: "none", border: "none", color: "#22543d", cursor: "pointer", padding: 0, textDecoration: "underline", fontSize: "13px" }}
              >
                clear
              </button>
            </p>
          )}
        </div>
      )}

      {/* Search and Filters */}
      <div style={{
        background: "white",
        border: "1px solid #e2e8f0",
        borderRadius: "8px",
        padding: "20px",
        marginBottom: "24px",
      }}>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Search listings..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            style={{
              flex: 1,
              minWidth: "200px",
              padding: "10px 14px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "14px",
            }}
          />
          <select
            value={selectedCategory}
            onChange={(e) => setFilter(setSelectedCategory)(e.target.value)}
            style={{
              padding: "10px 14px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "14px",
              background: "white",
            }}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>{cat.label}</option>
            ))}
          </select>
          <select
            value={selectedRegion}
            onChange={(e) => setFilter(setSelectedRegion)(e.target.value)}
            style={{
              padding: "10px 14px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "14px",
              background: "white",
            }}
          >
            <option value="">All Regions</option>
            {NZ_REGIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Min price"
            value={priceMin}
            onChange={(e) => { setPriceMin(e.target.value); setPage(1); }}
            min="0"
            style={{
              width: "120px",
              padding: "10px 14px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "14px",
            }}
          />
          <input
            type="number"
            placeholder="Max price"
            value={priceMax}
            onChange={(e) => { setPriceMax(e.target.value); setPage(1); }}
            min="0"
            style={{
              width: "120px",
              padding: "10px 14px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "14px",
            }}
          />
        </div>
        {(debouncedSearch || selectedCategory || selectedRegion || priceMin || priceMax) && (
          <div style={{ marginTop: "10px", fontSize: "13px", color: "#718096" }}>
            Filtering by:{" "}
            {[
              debouncedSearch && `"${debouncedSearch}"`,
              selectedCategory && `category: ${selectedCategory}`,
              selectedRegion && `region: ${selectedRegion}`,
              priceMin && `min $${priceMin}`,
              priceMax && `max $${priceMax}`,
            ].filter(Boolean).join(" · ")}
            <button
              onClick={() => { setSearchTerm(""); setDebouncedSearch(""); setSelectedCategory(""); setSelectedRegion(""); setPriceMin(""); setPriceMax(""); setPage(1); }}
              style={{ marginLeft: "8px", background: "none", border: "none", color: "#22543d", cursor: "pointer", fontSize: "13px", textDecoration: "underline", padding: 0 }}
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#718096" }}>Loading listings...</div>
      ) : listings.length === 0 ? (
        <div style={{
          textAlign: "center",
          padding: "60px 20px",
          background: "white",
          border: "1px solid #e2e8f0",
          borderRadius: "8px",
          color: "#718096",
        }}>
          <div style={{ fontSize: "48px", marginBottom: "12px" }}>📭</div>
          <h3 style={{ margin: "0 0 8px 0", color: "#4a5568" }}>No listings found</h3>
          <p style={{ margin: 0 }}>Try adjusting your search or filters.</p>
        </div>
      ) : (
        <>
          <div style={{ marginBottom: "12px", color: "#718096", fontSize: "14px" }}>
            {total} listing{total !== 1 ? "s" : ""} found
          </div>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "20px",
          }}>
            {listings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                isFavorited={favoritedIds.has(listing.id)}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginTop: "24px" }}>
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                style={{
                  padding: "8px 16px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "6px",
                  background: page === 1 ? "#f7fafc" : "white",
                  cursor: page === 1 ? "not-allowed" : "pointer",
                  color: page === 1 ? "#a0aec0" : "#4a5568",
                }}
              >
                Previous
              </button>
              <span style={{ padding: "8px 12px", fontSize: "14px", color: "#4a5568" }}>
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                style={{
                  padding: "8px 16px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "6px",
                  background: page === totalPages ? "#f7fafc" : "white",
                  cursor: page === totalPages ? "not-allowed" : "pointer",
                  color: page === totalPages ? "#a0aec0" : "#4a5568",
                }}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
