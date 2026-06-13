export default function HomePage() {
  const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

  return (
    <div>
      <section style={{
        textAlign: "center",
        padding: "60px 20px",
        background: "linear-gradient(135deg, #22543d 0%, #276749 100%)",
        borderRadius: "12px",
        color: "white",
        marginBottom: "40px",
      }}>
        <h1 style={{ fontSize: "36px", margin: "0 0 12px 0" }}>
          TPT Verified P2P Marketplace
        </h1>
        <p style={{ fontSize: "18px", opacity: 0.9, maxWidth: "600px", margin: "0 auto 24px" }}>
          Buy and sell with confidence. All users are authenticated via RealMe.
          High-value categories require verified identity.
        </p>
        <div style={{ display: "flex", gap: "16px", justifyContent: "center" }}>
          <a
            href="/listings"
            style={{
              background: "white",
              color: "#22543d",
              padding: "14px 28px",
              borderRadius: "8px",
              textDecoration: "none",
              fontWeight: "bold",
              fontSize: "16px",
            }}
          >
            Browse Listings
          </a>
          <a
            href="/listings/new"
            style={{
              background: "transparent",
              color: "white",
              padding: "14px 28px",
              borderRadius: "8px",
              textDecoration: "none",
              fontWeight: "bold",
              fontSize: "16px",
              border: "2px solid white",
            }}
          >
            Create Listing
          </a>
        </div>
      </section>

      <section style={{ marginBottom: "40px" }}>
        <h2 style={{ fontSize: "24px", marginBottom: "20px" }}>Categories</h2>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
          gap: "16px",
        }}>
          {[
            { name: "Vehicles", icon: "🚗", desc: "Cars, trucks, motorcycles", verified: true },
            { name: "Property", icon: "🏠", desc: "Homes, rentals, land", verified: true },
            { name: "Electronics", icon: "💻", desc: "Phones, computers, gadgets" },
            { name: "Services", icon: "🔧", desc: "Trades, professional services", verified: true },
            { name: "Agriculture", icon: "🌾", desc: "Farming, livestock, equipment" },
            { name: "Jobs", icon: "💼", desc: "Employment opportunities" },
            { name: "Other", icon: "📦", desc: "General goods and items" },
          ].map((cat) => (
            <a
              key={cat.name}
              href={"/listings?category=" + cat.name.toLowerCase()}
              style={{
                background: "#f7fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "20px",
                textDecoration: "none",
                color: "inherit",
                transition: "box-shadow 0.2s",
              }}
              onMouseOver={(e) => e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)"}
              onMouseOut={(e) => e.currentTarget.style.boxShadow = "none"}
            >
              <div style={{ fontSize: "32px", marginBottom: "8px" }}>{cat.icon}</div>
              <div style={{ fontWeight: "bold", marginBottom: "4px" }}>
                {cat.name}
                {cat.verified && <span style={{ color: "#38a169", marginLeft: "6px", fontSize: "12px" }}>✓ Verified Required</span>}
              </div>
              <div style={{ fontSize: "13px", color: "#718096" }}>{cat.desc}</div>
            </a>
          ))}
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: "24px", marginBottom: "16px" }}>How It Works</h2>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: "24px",
        }}>
          <div style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "24px" }}>
            <div style={{ fontSize: "28px", marginBottom: "8px" }}>1</div>
            <h3 style={{ margin: "0 0 8px 0" }}>Login with RealMe</h3>
            <p style={{ color: "#718096", fontSize: "14px", margin: 0 }}>
              Use your RealMe account to authenticate. High-value sellers need verified identity.
            </p>
          </div>
          <div style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "24px" }}>
            <div style={{ fontSize: "28px", marginBottom: "8px" }}>2</div>
            <h3 style={{ margin: "0 0 8px 0" }}>Browse or Create Listings</h3>
            <p style={{ color: "#718096", fontSize: "14px", margin: 0 }}>
              Search categories, filter by price and region. Create your own listing with a few clicks.
            </p>
          </div>
          <div style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "24px" }}>
            <div style={{ fontSize: "28px", marginBottom: "8px" }}>3</div>
            <h3 style={{ margin: "0 0 8px 0" }}>Connect via Private Messages</h3>
            <p style={{ color: "#718096", fontSize: "14px", margin: 0 }}>
              Send and receive messages between verified users. Build trust with verified identities.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}