"use client";

import { useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const CATEGORIES = [
  { value: "vehicles", label: "Vehicles", highValue: true },
  { value: "property", label: "Property", highValue: true },
  { value: "electronics", label: "Electronics", highValue: false },
  { value: "services", label: "Services", highValue: true },
  { value: "agriculture", label: "Agriculture", highValue: false },
  { value: "jobs", label: "Jobs", highValue: false },
  { value: "other", label: "Other", highValue: false },
];

export default function CreateListingPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("NZD");
  const [location, setLocation] = useState("");
  const [region, setRegion] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectedCategory = CATEGORIES.find((c) => c.value === category);
  const needsVerification = selectedCategory?.highValue;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch(API + "/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title,
          description,
          category,
          price: price ? parseFloat(price) : 0,
          currency,
          location,
          region,
          contactPhone: contactPhone || undefined,
          contactEmail: contactEmail || undefined,
          images: [],
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create listing");
      }

      const listing = await res.json();
      setSuccess("Listing created successfully!");
      // Reset form
      setTitle("");
      setDescription("");
      setCategory("");
      setPrice("");
      setLocation("");
      setRegion("");
      setContactPhone("");
      setContactEmail("");
    } catch (err: any) {
      setError(err.message || "Failed to create listing. Make sure you are logged in via RealMe.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: "700px", margin: "0 auto" }}>
      <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>Create Listing</h1>
      <p style={{ color: "#718096", fontSize: "14px", marginBottom: "24px" }}>
        You must be logged in with RealMe to create a listing.
        {needsVerification && " High-value categories require verified identity."}
      </p>

      {needsVerification && (
        <div style={{
          background: "#f0fff4",
          border: "1px solid #c6f6d5",
          borderRadius: "8px",
          padding: "12px 16px",
          marginBottom: "20px",
          fontSize: "13px",
          color: "#22543d",
        }}>
          ✓ You selected "{selectedCategory?.label}" — this is a high-value category.
          Only verified RealMe users can create listings in this category.
        </div>
      )}

      {error && (
        <div style={{
          background: "#fff5f5",
          border: "1px solid #fed7d7",
          borderRadius: "8px",
          padding: "12px 16px",
          marginBottom: "16px",
          color: "#c53030",
          fontSize: "14px",
        }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{
          background: "#f0fff4",
          border: "1px solid #c6f6d5",
          borderRadius: "8px",
          padding: "12px 16px",
          marginBottom: "16px",
          color: "#22543d",
          fontSize: "14px",
        }}>
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{
        background: "white",
        border: "1px solid #e2e8f0",
        borderRadius: "8px",
        padding: "24px",
      }}>
        <div style={{ marginBottom: "16px" }}>
          <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "#4a5568" }}>
            Title *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="e.g. 2020 Toyota Corolla GX"
            style={{
              width: "100%",
              padding: "10px 14px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "14px",
              boxSizing: "border-box",
            }}
          />
        </div>

        <div style={{ marginBottom: "16px" }}>
          <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "#4a5568" }}>
            Description *
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            placeholder="Describe your item or service in detail..."
            rows={4}
            style={{
              width: "100%",
              padding: "10px 14px",
              border: "1px solid #e2e8f0",
              borderRadius: "6px",
              fontSize: "14px",
              fontFamily: "inherit",
              resize: "vertical",
              boxSizing: "border-box",
            }}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
          <div>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "#4a5568" }}>
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              style={{
                width: "100%",
                padding: "10px 14px",
                border: "1px solid #e2e8f0",
                borderRadius: "6px",
                fontSize: "14px",
                background: "white",
                boxSizing: "border-box",
              }}
            >
              <option value="">Select category</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}{cat.highValue ? " (Verified Required)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "#4a5568" }}>
              Price
            </label>
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                min="0"
                step="0.01"
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "6px",
                  fontSize: "14px",
                }}
              />
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                style={{
                  padding: "10px 14px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "6px",
                  fontSize: "14px",
                  background: "white",
                }}
              >
                <option value="NZD">NZD</option>
                <option value="AUD">AUD</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
          <div>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "#4a5568" }}>
              Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. 123 Queen Street"
              style={{
                width: "100%",
                padding: "10px 14px",
                border: "1px solid #e2e8f0",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "#4a5568" }}>
              Region
            </label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 14px",
                border: "1px solid #e2e8f0",
                borderRadius: "6px",
                fontSize: "14px",
                background: "white",
                boxSizing: "border-box",
              }}
            >
              <option value="">Select region</option>
              {["Northland", "Auckland", "Waikato", "Bay of Plenty", "Gisborne", "Hawke's Bay", "Taranaki", "Manawatu-Whanganui", "Wellington", "Tasman", "Nelson", "Marlborough", "West Coast", "Canterbury", "Otago", "Southland"].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "24px" }}>
          <div>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "#4a5568" }}>
              Contact Phone
            </label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+64 21 123 4567"
              style={{
                width: "100%",
                padding: "10px 14px",
                border: "1px solid #e2e8f0",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "#4a5568" }}>
              Contact Email
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="you@example.com"
              style={{
                width: "100%",
                padding: "10px 14px",
                border: "1px solid #e2e8f0",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
              }}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{
            width: "100%",
            background: submitting ? "#a0aec0" : "#22543d",
            color: "white",
            padding: "12px 24px",
            border: "none",
            borderRadius: "6px",
            fontSize: "16px",
            fontWeight: 600,
            cursor: submitting ? "not-allowed" : "pointer",
          }}
        >
          {submitting ? "Creating Listing..." : "Create Listing"}
        </button>

        <p style={{ textAlign: "center", fontSize: "12px", color: "#a0aec0", marginTop: "12px", marginBottom: 0 }}>
          By creating a listing, you agree to our terms. Your RealMe identity will be associated with this listing.
        </p>
      </form>
    </div>
  );
}