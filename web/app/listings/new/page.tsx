"use client";

import { useState } from "react";
import { API } from "@/lib/api";
import { CATEGORIES } from "@/lib/categories";

const NZ_REGIONS = [
  "Northland", "Auckland", "Waikato", "Bay of Plenty", "Gisborne",
  "Hawke's Bay", "Taranaki", "Manawatu-Whanganui", "Wellington",
  "Tasman", "Nelson", "Marlborough", "West Coast", "Canterbury",
  "Otago", "Southland",
];

const MAX_IMAGES = 5;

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
  const [imageUrls, setImageUrls] = useState<string[]>([""]);
  const [metadata, setMetadata] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectedCategory = CATEGORIES.find((c) => c.value === category);
  const needsVerification = selectedCategory?.highValue;

  const setMeta = (key: string, value: string) =>
    setMetadata((prev) => ({ ...prev, [key]: value }));

  const updateImageUrl = (index: number, value: string) => {
    setImageUrls((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const addImageField = () => {
    if (imageUrls.length < MAX_IMAGES) setImageUrls((prev) => [...prev, ""]);
  };

  const removeImageField = (index: number) => {
    setImageUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    const images = imageUrls.map((u) => u.trim()).filter(Boolean);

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
          images,
          metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create listing");
      }

      const listing = await res.json();
      setSuccess("Listing created successfully!");
      setTitle("");
      setDescription("");
      setCategory("");
      setPrice("");
      setLocation("");
      setRegion("");
      setContactPhone("");
      setContactEmail("");
      setImageUrls([""]);

      setTimeout(() => {
        window.location.href = "/listings/" + listing.id;
      }, 1200);
    } catch (err: any) {
      setError(err.message || "Failed to create listing. Make sure you are logged in via RealMe.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "10px 14px",
    border: "1px solid #e2e8f0",
    borderRadius: "6px",
    fontSize: "14px",
    boxSizing: "border-box" as const,
  };

  const labelStyle = {
    display: "block" as const,
    fontSize: "14px",
    fontWeight: 600 as const,
    marginBottom: "6px",
    color: "#4a5568",
  };

  return (
    <div style={{ maxWidth: "700px", margin: "0 auto" }}>
      <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>Create Listing</h1>
      <p style={{ color: "#718096", fontSize: "14px", marginBottom: "24px" }}>
        You must be logged in with RealMe to create a listing.
        {needsVerification && " High-value categories require verified identity."}
      </p>

      {needsVerification && (
        <div style={{ background: "#f0fff4", border: "1px solid #c6f6d5", borderRadius: "8px", padding: "12px 16px", marginBottom: "20px", fontSize: "13px", color: "#22543d" }}>
          ✓ You selected &ldquo;{selectedCategory?.label}&rdquo; — this is a high-value category.
          Only verified RealMe users can create listings in this category.
        </div>
      )}

      {error && (
        <div style={{ background: "#fff5f5", border: "1px solid #fed7d7", borderRadius: "8px", padding: "12px 16px", marginBottom: "16px", color: "#c53030", fontSize: "14px" }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{ background: "#f0fff4", border: "1px solid #c6f6d5", borderRadius: "8px", padding: "12px 16px", marginBottom: "16px", color: "#22543d", fontSize: "14px" }}>
          {success} Redirecting to your listing...
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "24px" }}>
        <div style={{ marginBottom: "16px" }}>
          <label style={labelStyle}>Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={200}
            placeholder="e.g. 2020 Toyota Corolla GX"
            style={inputStyle}
          />
        </div>

        <div style={{ marginBottom: "16px" }}>
          <label style={labelStyle}>Description *</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            maxLength={5000}
            placeholder="Describe your item or service in detail..."
            rows={4}
            style={{ ...inputStyle, fontFamily: "inherit", resize: "vertical" }}
          />
          <div style={{ fontSize: "12px", color: "#a0aec0", textAlign: "right", marginTop: "4px" }}>
            {description.length}/5000
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
          <div>
            <label style={labelStyle}>Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              style={{ ...inputStyle, background: "white" }}
            >
              <option value="">Select category</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.icon} {cat.label}{cat.highValue ? " (Verified Required)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Price</label>
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                min="0"
                max="99999999"
                step="0.01"
                style={{ flex: 1, padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: "6px", fontSize: "14px" }}
              />
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                style={{ padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: "6px", fontSize: "14px", background: "white" }}
              >
                <option value="NZD">NZD</option>
                <option value="AUD">AUD</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category-specific structured fields */}
        {category === "vehicles" && (
          <div style={{ background: "#f7fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "16px", marginBottom: "16px" }}>
            <div style={{ fontSize: "13px", fontWeight: 600, color: "#4a5568", marginBottom: "12px" }}>Vehicle Details</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              {[["make","Make","e.g. Toyota"],["model","Model","e.g. Corolla"],["year","Year","e.g. 2020"],["odometer","Odometer (km)","e.g. 50000"]].map(([k,l,p]) => (
                <div key={k}>
                  <label style={{ ...labelStyle, fontWeight: 400 }}>{l}</label>
                  <input type={k === "year" || k === "odometer" ? "number" : "text"} value={metadata[k] || ""} onChange={(e) => setMeta(k, e.target.value)} placeholder={p} style={inputStyle} />
                </div>
              ))}
            </div>
          </div>
        )}
        {category === "property" && (
          <div style={{ background: "#f7fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "16px", marginBottom: "16px" }}>
            <div style={{ fontSize: "13px", fontWeight: 600, color: "#4a5568", marginBottom: "12px" }}>Property Details</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ ...labelStyle, fontWeight: 400 }}>Property Type</label>
                <select value={metadata.propertyType || ""} onChange={(e) => setMeta("propertyType", e.target.value)} style={{ ...inputStyle, background: "white" }}>
                  <option value="">Select type</option>
                  {["House","Apartment","Section","Commercial","Rural"].map(t => <option key={t} value={t.toLowerCase()}>{t}</option>)}
                </select>
              </div>
              {[["bedrooms","Bedrooms","e.g. 3"],["bathrooms","Bathrooms","e.g. 2"],["landArea","Land Area (sqm)","e.g. 600"]].map(([k,l,p]) => (
                <div key={k}>
                  <label style={{ ...labelStyle, fontWeight: 400 }}>{l}</label>
                  <input type="number" value={metadata[k] || ""} onChange={(e) => setMeta(k, e.target.value)} placeholder={p} style={inputStyle} />
                </div>
              ))}
            </div>
          </div>
        )}
        {category === "services" && (
          <div style={{ background: "#f7fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "16px", marginBottom: "16px" }}>
            <div style={{ fontSize: "13px", fontWeight: 600, color: "#4a5568", marginBottom: "12px" }}>Service Details</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ ...labelStyle, fontWeight: 400 }}>Service Type</label>
                <input type="text" value={metadata.serviceType || ""} onChange={(e) => setMeta("serviceType", e.target.value)} placeholder="e.g. Lawn mowing" style={inputStyle} />
              </div>
              <div>
                <label style={{ ...labelStyle, fontWeight: 400 }}>Availability</label>
                <select value={metadata.availability || ""} onChange={(e) => setMeta("availability", e.target.value)} style={{ ...inputStyle, background: "white" }}>
                  <option value="">Select</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="one-time">One-time</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
          <div>
            <label style={labelStyle}>Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. 123 Queen Street"
              maxLength={200}
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Region</label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              style={{ ...inputStyle, background: "white" }}
            >
              <option value="">Select region</option>
              {NZ_REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ marginBottom: "16px" }}>
          <label style={labelStyle}>Images (paste URLs, up to {MAX_IMAGES})</label>
          {imageUrls.map((url, i) => (
            <div key={i} style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
              <input
                type="url"
                value={url}
                onChange={(e) => updateImageUrl(i, e.target.value)}
                placeholder="https://example.com/photo.jpg"
                style={{ flex: 1, padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: "6px", fontSize: "14px" }}
              />
              {imageUrls.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeImageField(i)}
                  style={{ padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: "6px", background: "#fff5f5", color: "#c53030", cursor: "pointer", fontSize: "14px" }}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          {imageUrls.length < MAX_IMAGES && (
            <button
              type="button"
              onClick={addImageField}
              style={{ background: "none", border: "1px dashed #e2e8f0", borderRadius: "6px", color: "#718096", cursor: "pointer", fontSize: "13px", padding: "8px 16px", width: "100%" }}
            >
              + Add another image URL
            </button>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "24px" }}>
          <div>
            <label style={labelStyle}>Contact Phone</label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+64 21 123 4567"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Contact Email</label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="you@example.com"
              style={inputStyle}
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
