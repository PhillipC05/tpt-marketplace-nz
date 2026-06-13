"use client";

import { useState, useEffect } from "react";
import SellerVerifiedBadge from "../../../components/SellerVerifiedBadge";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

interface Listing {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  currency: string;
  location: string;
  region: string;
  images: string[];
  status: string;
  sellerName: string;
  sellerVerified: boolean;
  sellerFlt: string;
  isHighValue: boolean;
  contactPhone: string;
  contactEmail: string;
  createdAt: string;
  updatedAt: string;
}

interface Review {
  id: string;
  listingId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export default function ListingDetailPage({ params }: { params: { id: string } }) {
  const [listing, setListing] = useState<Listing | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [messageBody, setMessageBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchListing();
  }, [params.id]);

  const fetchListing = async () => {
    try {
      const res = await fetch(API + "/listings/" + params.id);
      const data = await res.json();
      setListing(data.listing || null);
      setReviews(data.reviews || []);
    } catch (err) {
      console.error("Failed to fetch listing:", err);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageBody.trim() || !listing) return;
    setSending(true);
    setError("");
    setSent(false);

    try {
      const res = await fetch(API + "/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          listingId: listing.id,
          receiverId: listing.sellerFlt,
          body: messageBody,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to send message");
      }

      setSent(true);
      setMessageBody("");
    } catch (err: any) {
      setError(err.message || "Failed to send message. Are you logged in?");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <div style={{ textAlign: "center", padding: "40px", color: "#718096" }}>Loading listing...</div>;
  }

  if (!listing) {
    return (
      <div style={{ textAlign: "center", padding: "60px 20px", color: "#718096" }}>
        <div style={{ fontSize: "48px", marginBottom: "12px" }}>🔍</div>
        <h3>Listing not found</h3>
      </div>
    );
  }

  const formatPrice = (price: number, currency: string) => {
    if (!price || price === 0) return "Price not specified";
    if (currency === "NZD") return "$" + price.toLocaleString("en-NZ");
    return "$" + price.toLocaleString() + " " + currency;
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", gap: "32px", flexWrap: "wrap" }}>
        {/* Image */}
        <div style={{
          flex: "1 1 400px",
          minHeight: "300px",
          background: "linear-gradient(135deg, #e2e8f0 0%, #edf2f7 100%)",
          borderRadius: "12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "80px",
          color: "#a0aec0",
        }}>
          {listing.images && listing.images.length > 0 ? (
            <img src={listing.images[0]} alt={listing.title} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "12px" }} />
          ) : (
            "📦"
          )}
        </div>

        {/* Details */}
        <div style={{ flex: "1 1 300px" }}>
          <div style={{
            display: "inline-block",
            background: "#e2e8f0",
            padding: "4px 12px",
            borderRadius: "4px",
            fontSize: "12px",
            textTransform: "uppercase",
            letterSpacing: "0.5px",
            color: "#4a5568",
            marginBottom: "12px",
          }}>
            {listing.category}
          </div>

          <h1 style={{ fontSize: "28px", margin: "0 0 16px 0", lineHeight: "1.2" }}>{listing.title}</h1>

          <div style={{ fontSize: "28px", fontWeight: "bold", color: "#22543d", marginBottom: "20px" }}>
            {formatPrice(listing.price, listing.currency)}
          </div>

          <div style={{ marginBottom: "20px" }}>
            <SellerVerifiedBadge
              isVerified={listing.sellerVerified}
              isHighValue={listing.isHighValue}
              sellerName={listing.sellerName}
            />
          </div>

          {listing.location && (
            <div style={{ marginBottom: "8px", fontSize: "14px", color: "#4a5568" }}>
              <strong>Location:</strong> {listing.location}{listing.region ? ", " + listing.region : ""}
            </div>
          )}

          <p style={{ fontSize: "15px", lineHeight: "1.6", color: "#4a5568", marginBottom: "24px", whiteSpace: "pre-wrap" }}>
            {listing.description}
          </p>

          {listing.isHighValue && (
            <div style={{
              background: "#f0fff4",
              border: "1px solid #c6f6d5",
              borderRadius: "8px",
              padding: "12px 16px",
              marginBottom: "20px",
              fontSize: "13px",
              color: "#22543d",
            }}>
              ✓ This is a high-value listing. Seller has been verified through RealMe.
            </div>
          )}

          {/* Send Message Form */}
          <form onSubmit={sendMessage} style={{
            background: "#f7fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "20px",
          }}>
            <h3 style={{ margin: "0 0 12px 0", fontSize: "16px" }}>Contact Seller</h3>
            <textarea
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              placeholder="Write a message to the seller..."
              rows={3}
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
            {error && <div style={{ color: "#c53030", fontSize: "13px", marginTop: "8px" }}>{error}</div>}
            {sent && <div style={{ color: "#38a169", fontSize: "13px", marginTop: "8px" }}>Message sent successfully!</div>}
            <button
              type="submit"
              disabled={sending || !messageBody.trim()}
              style={{
                marginTop: "12px",
                background: sending ? "#a0aec0" : "#22543d",
                color: "white",
                padding: "10px 20px",
                border: "none",
                borderRadius: "6px",
                fontSize: "14px",
                cursor: sending ? "not-allowed" : "pointer",
              }}
            >
              {sending ? "Sending..." : "Send Message"}
            </button>
          </form>
        </div>
      </div>

      {/* Reviews Section */}
      <div style={{ marginTop: "40px" }}>
        <h2 style={{ fontSize: "20px", marginBottom: "16px" }}>
          Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p style={{ color: "#718096", fontSize: "14px" }}>No reviews yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {reviews.map((review) => (
              <div key={review.id} style={{
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "16px",
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                  <div>
                    <strong>{review.authorName}</strong>
                    <span style={{ marginLeft: "8px", color: "#d69e2e", fontSize: "14px" }}>
                      {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                    </span>
                  </div>
                  <div style={{ fontSize: "12px", color: "#a0aec0" }}>
                    {new Date(review.createdAt).toLocaleDateString()}
                  </div>
                </div>
                {review.comment && <p style={{ margin: 0, fontSize: "14px", color: "#4a5568" }}>{review.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}