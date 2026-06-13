"use client";

interface SellerVerifiedBadgeProps {
  isVerified: boolean;
  isHighValue?: boolean;
  sellerName: string;
}

export default function SellerVerifiedBadge({ isVerified, isHighValue, sellerName }: SellerVerifiedBadgeProps) {
  if (isVerified) {
    return (
      <div style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        background: "#f0fff4",
        border: "1px solid #c6f6d5",
        borderRadius: "20px",
        padding: "6px 14px",
        fontSize: "13px",
        color: "#22543d",
      }}>
        <span style={{ color: "#38a169", fontSize: "16px" }}>✓</span>
        <span>
          <strong>{sellerName}</strong>
          <span style={{ marginLeft: "6px", color: "#38a169", fontWeight: 500 }}>Verified Seller</span>
        </span>
      </div>
    );
  }

  if (isHighValue) {
    return (
      <div style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        background: "#fff5f5",
        border: "1px solid #fed7d7",
        borderRadius: "20px",
        padding: "6px 14px",
        fontSize: "13px",
        color: "#742a2a",
      }}>
        <span style={{ fontSize: "16px" }}>⚠</span>
        <span>
          <strong>{sellerName}</strong>
          <span style={{ marginLeft: "6px", color: "#c53030", fontWeight: 500 }}>Unverified</span>
        </span>
      </div>
    );
  }

  return (
    <div style={{
      display: "inline-flex",
      alignItems: "center",
      gap: "6px",
      background: "#f7fafc",
      border: "1px solid #e2e8f0",
      borderRadius: "20px",
      padding: "6px 14px",
      fontSize: "13px",
      color: "#4a5568",
    }}>
      <span style={{ fontSize: "14px" }}>👤</span>
      <span>
        <strong>{sellerName}</strong>
        <span style={{ marginLeft: "6px", color: "#a0aec0", fontWeight: 500 }}>RealMe User</span>
      </span>
    </div>
  );
}