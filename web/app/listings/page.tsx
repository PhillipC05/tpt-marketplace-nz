"use client";

import { useState, useEffect } from "react";
import ListingCard from "../../components/ListingCard";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export default function ListingsPage() {
  const [listings, setListings] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(20);

  useEffect(() => {
    fetchListings();
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchListings();
  }, [page, selectedCategory, selectedRegion]);

  const fetchListings = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.set("q", searchTerm);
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
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(API + "/listings/categories");
      const data = await res.json();
      setCategories(data.categories || []);
    } catch (err) {
      console.error("Failed to fetch categories:", err);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchListings();
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      <h1 style={{ fontSize: "28px", marginBottom: "20px" }}>Browse Listings</h1>

      {/* Search and Filters */}
      <form onSubmit={handleSearch} style={{
        background: "white",
        border: "1px solid #e2e8f0",
        borderRadius: "8px",
        padding: "20px",
        marginBottom: "24px",
      }}>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "12px" }}>
          <input
            type="text"
            placeholder="Search listings..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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
            onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }}
            style={{
              padding: "10px 14px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "14px",
              background: "white",
            }}
          >
            <option value="">All Categories</option>
            {["vehicles", "property", "electronics", "services", "agriculture", "jobs", "other"].map((cat) => (
              <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Min price"
            value={priceMin}
            onChange={(e) => setPriceMin(e.target.value)}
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
            onChange={(e) => setPriceMax(e.target.value)}
            style={{
              width: "120px",
              padding: "10px 14px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "14px",
            }}
          />
          <button type="submit" style={{
            background: "#22543d",
            color: "white",
            padding: "10px 20px",
            border: "none",
            borderRadius: "6px",
            fontSize: "14px",
            cursor: "pointer",
          }}>
            Search
          </button>
        </div>
      </form>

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
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{
              display: "flex",
              justifyContent: "center",
              gap: "8px",
              marginTop: "24px",
            }}>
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