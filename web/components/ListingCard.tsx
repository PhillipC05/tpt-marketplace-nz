"use client";

import { useState } from "react";
import { getCategoryIcon } from "@/lib/categories";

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
  isHighValue: boolean;
  createdAt: string;
}

interface Props {
  listing: Listing;
  isFavorited?: boolean;
  onToggleFavorite?: (listingId: string) => void;
}

export default function ListingCard({ listing, isFavorited = false, onToggleFavorite }: Props) {
  const [favorited, setFavorited] = useState(isFavorited);
  const [toggling, setToggling] = useState(false);

  const formatPrice = (price: number, currency: string) => {
    if (!price || price === 0) return "Price not specified";
    if (currency === "NZD") return "$" + price.toLocaleString("en-NZ");
    return "$" + price.toLocaleString() + " " + currency;
  };

  const timeAgo = (dateStr: string) => {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return diffDays + " days ago";
    if (diffDays < 30) return Math.floor(diffDays / 7) + " weeks ago";
    return Math.floor(diffDays / 30) + " months ago";
  };

  const handleHeartClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (toggling || !onToggleFavorite) return;
    setToggling(true);
    setFavorited((prev) => !prev);
    await onToggleFavorite(listing.id);
    setToggling(false);
  };

  const hasImage = listing.images?.length > 0;

  return (
    <a
      href={"/listings/" + listing.id}
      style={{
        display: "block",
        background: "white",
        border: "1px solid #e2e8f0",
        borderRadius: "8px",
        overflow: "hidden",
        textDecoration: "none",
        color: "inherit",
        transition: "box-shadow 0.2s",
        position: "relative",
      }}
      onMouseOver={(e) => (e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)")}
      onMouseOut={(e) => (e.currentTarget.style.boxShadow = "none")}
    >
      <div style={{
        height: "160px",
        background: "linear-gradient(135deg, #e2e8f0 0%, #edf2f7 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "48px",
        color: "#a0aec0",
        position: "relative",
      }}>
        {hasImage ? (
          <img src={listing.images[0]} alt={listing.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          getCategoryIcon(listing.category)
        )}
        {onToggleFavorite && (
          <button
            onClick={handleHeartClick}
            title={favorited ? "Remove from saved" : "Save listing"}
            style={{
              position: "absolute",
              top: "8px",
              right: "8px",
              background: "rgba(255,255,255,0.9)",
              border: "none",
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              cursor: "pointer",
              fontSize: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "transform 0.1s",
              opacity: toggling ? 0.5 : 1,
            }}
          >
            {favorited ? "❤️" : "🤍"}
          </button>
        )}
      </div>
      <div style={{ padding: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
          <div style={{ fontSize: "12px", color: "#718096", textTransform: "uppercase", letterSpacing: "0.5px" }}>
            {listing.category}
          </div>
          <div style={{ fontWeight: "bold", color: "#22543d", fontSize: "16px" }}>
            {formatPrice(listing.price, listing.currency)}
          </div>
        </div>
        <h3 style={{ margin: "0 0 8px 0", fontSize: "16px", lineHeight: "1.3" }}>{listing.title}</h3>
        <p style={{
          margin: "0 0 12px 0",
          fontSize: "13px",
          color: "#718096",
          lineHeight: "1.4",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}>
          {listing.description}
        </p>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", color: "#a0aec0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <span>{listing.sellerName}</span>
            {listing.sellerVerified && <span style={{ color: "#38a169" }}>✓</span>}
          </div>
          <div>{timeAgo(listing.createdAt)}</div>
        </div>
      </div>
    </a>
  );
}
