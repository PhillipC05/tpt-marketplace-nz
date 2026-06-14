"use client";

import { useState, useEffect } from "react";
import SellerVerifiedBadge from "../../../components/SellerVerifiedBadge";
import { API } from "@/lib/api";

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
  metadata?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

interface Review {
  id: string;
  listingId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface Reputation {
  reviewCount: number;
  avgRating: number;
}

export default function ListingDetailPage({ params }: { params: { id: string } }) {
  const [listing, setListing] = useState<Listing | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserFlt, setCurrentUserFlt] = useState<string | null>(null);
  const [reputation, setReputation] = useState<Reputation | null>(null);

  // Message state
  const [messageBody, setMessageBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [msgError, setMsgError] = useState("");

  // Review state
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewHover, setReviewHover] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    fetchListing();
    fetchCurrentUser();
  }, [params.id]);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch(API + "/auth/status", { credentials: "include" });
      const data = await res.json();
      if (data.authenticated && data.identity?.flt) {
        setCurrentUserFlt(data.identity.flt);
      }
    } catch {
      // anonymous visitor
    }
  };

  const fetchListing = async () => {
    try {
      const res = await fetch(API + "/listings/" + params.id);
      if (!res.ok) throw new Error("not found");
      const data = await res.json();
      const l = data.listing || null;
      setListing(l);
      setReviews(data.reviews || []);
      // Fetch seller reputation once we know the seller FLT
      if (l?.sellerFlt) {
        fetch(API + "/sellers/" + l.sellerFlt + "/reputation")
          .then((r) => r.json())
          .then((rep) => {
            if (rep.reviewCount > 0) setReputation(rep);
          })
          .catch(() => {});
      }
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
    setMsgError("");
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
      setMsgError(err.message || "Failed to send message. Are you logged in?");
    } finally {
      setSending(false);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewRating || !listing) return;
    setSubmittingReview(true);
    setReviewError("");

    try {
      const res = await fetch(API + "/listings/" + listing.id + "/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to submit review");
      }

      const newReview = await res.json();
      setReviews((prev) => [...prev, newReview]);
      setReviewRating(0);
      setReviewComment("");
    } catch (err: any) {
      setReviewError(err.message || "Failed to submit review");
    } finally {
      setSubmittingReview(false);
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

  const isSeller = currentUserFlt !== null && currentUserFlt === listing.sellerFlt;
  const alreadyReviewed = reviews.some((r) => r.authorId === currentUserFlt);
  const canReview = currentUserFlt !== null && !isSeller && !alreadyReviewed;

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
          overflow: "hidden",
        }}>
          {listing.images?.length > 0 ? (
            <img src={listing.images[0]} alt={listing.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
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
            {reputation && reputation.reviewCount > 0 && (
              <div style={{ marginTop: "8px", display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#718096" }}>
                <span style={{ color: "#ecc94b", letterSpacing: "-1px" }}>
                  {"★".repeat(Math.round(reputation.avgRating))}{"☆".repeat(5 - Math.round(reputation.avgRating))}
                </span>
                <span><strong style={{ color: "#4a5568" }}>{reputation.avgRating.toFixed(1)}</strong> ({reputation.reviewCount} review{reputation.reviewCount !== 1 ? "s" : ""})</span>
              </div>
            )}
          </div>

          {listing.location && (
            <div style={{ marginBottom: "8px", fontSize: "14px", color: "#4a5568" }}>
              <strong>Location:</strong> {listing.location}{listing.region ? ", " + listing.region : ""}
            </div>
          )}

          <p style={{ fontSize: "15px", lineHeight: "1.6", color: "#4a5568", marginBottom: "24px", whiteSpace: "pre-wrap" }}>
            {listing.description}
          </p>

          {/* Category-specific metadata display */}
          {listing.metadata && Object.keys(listing.metadata).length > 0 && (
            <div style={{ background: "#f7fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "14px 16px", marginBottom: "20px" }}>
              <div style={{ fontSize: "12px", fontWeight: 600, color: "#718096", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "10px" }}>
                {listing.category === "vehicles" ? "Vehicle Details" : listing.category === "property" ? "Property Details" : "Service Details"}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: "8px 16px" }}>
                {Object.entries(listing.metadata).filter(([, v]) => v).map(([k, v]) => (
                  <div key={k}>
                    <div style={{ fontSize: "11px", color: "#a0aec0", textTransform: "capitalize" }}>{k.replace(/([A-Z])/g, " $1")}</div>
                    <div style={{ fontSize: "14px", fontWeight: 600, color: "#4a5568" }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {listing.isHighValue && (
            <div style={{ background: "#f0fff4", border: "1px solid #c6f6d5", borderRadius: "8px", padding: "12px 16px", marginBottom: "20px", fontSize: "13px", color: "#22543d" }}>
              ✓ This is a high-value listing. Seller has been verified through RealMe.
            </div>
          )}

          {isSeller ? (
            <div style={{ background: "#ebf8ff", border: "1px solid #bee3f8", borderRadius: "8px", padding: "16px" }}>
              <p style={{ margin: "0 0 8px 0", fontSize: "14px", color: "#2b6cb0" }}>This is your listing.</p>
              <a
                href={"/listings/" + listing.id + "/edit"}
                style={{ display: "inline-block", background: "#2b6cb0", color: "white", padding: "8px 16px", borderRadius: "6px", textDecoration: "none", fontSize: "14px" }}
              >
                Edit Listing
              </a>
            </div>
          ) : (
            /* Send Message Form */
            <form onSubmit={sendMessage} style={{ background: "#f7fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "20px" }}>
              <h3 style={{ margin: "0 0 12px 0", fontSize: "16px" }}>Contact Seller</h3>
              <textarea
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                placeholder="Write a message to the seller..."
                rows={3}
                maxLength={2000}
                style={{ width: "100%", padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: "6px", fontSize: "14px", fontFamily: "inherit", resize: "vertical", boxSizing: "border-box" }}
              />
              {msgError && <div style={{ color: "#c53030", fontSize: "13px", marginTop: "8px" }}>{msgError}</div>}
              {sent && <div style={{ color: "#38a169", fontSize: "13px", marginTop: "8px" }}>Message sent successfully!</div>}
              <button
                type="submit"
                disabled={sending || !messageBody.trim()}
                style={{ marginTop: "12px", background: sending ? "#a0aec0" : "#22543d", color: "white", padding: "10px 20px", border: "none", borderRadius: "6px", fontSize: "14px", cursor: sending ? "not-allowed" : "pointer" }}
              >
                {sending ? "Sending..." : "Send Message"}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Additional images */}
      {listing.images?.length > 1 && (
        <div style={{ display: "flex", gap: "8px", marginTop: "16px", flexWrap: "wrap" }}>
          {listing.images.slice(1).map((img, i) => (
            <img key={i} src={img} alt={listing.title + " " + (i + 2)} style={{ width: "120px", height: "80px", objectFit: "cover", borderRadius: "6px", border: "1px solid #e2e8f0" }} />
          ))}
        </div>
      )}

      {/* Reviews Section */}
      <div style={{ marginTop: "40px" }}>
        <h2 style={{ fontSize: "20px", marginBottom: "16px" }}>
          Reviews ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <p style={{ color: "#718096", fontSize: "14px" }}>No reviews yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "24px" }}>
            {reviews.map((review) => (
              <div key={review.id} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "16px" }}>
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

        {/* Review submission form */}
        {canReview && (
          <form onSubmit={submitReview} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "20px" }}>
            <h3 style={{ margin: "0 0 16px 0", fontSize: "16px" }}>Leave a Review</h3>

            <div style={{ marginBottom: "12px" }}>
              <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "8px", color: "#4a5568" }}>
                Rating *
              </label>
              <div style={{ display: "flex", gap: "4px" }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    onMouseEnter={() => setReviewHover(star)}
                    onMouseLeave={() => setReviewHover(0)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      fontSize: "28px",
                      color: star <= (reviewHover || reviewRating) ? "#d69e2e" : "#e2e8f0",
                      padding: "0 2px",
                      lineHeight: 1,
                    }}
                  >
                    ★
                  </button>
                ))}
                {reviewRating > 0 && (
                  <span style={{ marginLeft: "8px", alignSelf: "center", fontSize: "14px", color: "#718096" }}>
                    {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][reviewRating]}
                  </span>
                )}
              </div>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "14px", fontWeight: 600, marginBottom: "6px", color: "#4a5568" }}>
                Comment (optional)
              </label>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience..."
                rows={3}
                maxLength={1000}
                style={{ width: "100%", padding: "10px 14px", border: "1px solid #e2e8f0", borderRadius: "6px", fontSize: "14px", fontFamily: "inherit", resize: "vertical", boxSizing: "border-box" }}
              />
            </div>

            {reviewError && <div style={{ color: "#c53030", fontSize: "13px", marginBottom: "8px" }}>{reviewError}</div>}

            <button
              type="submit"
              disabled={submittingReview || !reviewRating}
              style={{
                background: submittingReview || !reviewRating ? "#a0aec0" : "#22543d",
                color: "white",
                padding: "10px 20px",
                border: "none",
                borderRadius: "6px",
                fontSize: "14px",
                cursor: submittingReview || !reviewRating ? "not-allowed" : "pointer",
              }}
            >
              {submittingReview ? "Submitting..." : "Submit Review"}
            </button>
          </form>
        )}

        {currentUserFlt === null && (
          <p style={{ fontSize: "13px", color: "#718096" }}>
            <a href={API + "/auth/login"} style={{ color: "#22543d" }}>Log in</a> to leave a review.
          </p>
        )}

        {alreadyReviewed && (
          <p style={{ fontSize: "13px", color: "#718096" }}>You have already reviewed this listing.</p>
        )}
      </div>
    </div>
  );
}
