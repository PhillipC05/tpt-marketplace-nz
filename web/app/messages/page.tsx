"use client";

import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

interface Conversation {
  listingId: string;
  listingTitle: string;
  otherUserId: string;
  otherName: string;
  lastMessage: string;
  lastTime: string;
  unreadCount: number;
}

interface Message {
  id: string;
  listingId: string;
  senderId: string;
  receiverId: string;
  senderName: string;
  subject: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export default function MessagesPage() {
  const [inbox, setInbox] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [replyBody, setReplyBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchInbox();
  }, []);

  const fetchInbox = async () => {
    try {
      const res = await fetch(API + "/messages", { credentials: "include" });
      const data = await res.json();
      setInbox(data.items || []);
    } catch (err) {
      console.error("Failed to fetch inbox:", err);
    } finally {
      setLoading(false);
    }
  };

  const openConversation = async (conv: Conversation) => {
    setSelectedConversation(conv);
    setError("");
    try {
      const res = await fetch(API + "/messages/conversation/" + conv.listingId + "/" + conv.otherUserId, {
        credentials: "include",
      });
      const data = await res.json();
      setMessages(data.messages || []);
    } catch (err) {
      console.error("Failed to fetch conversation:", err);
    }
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyBody.trim() || !selectedConversation) return;
    setSending(true);
    setError("");

    try {
      const res = await fetch(API + "/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          listingId: selectedConversation.listingId,
          receiverId: selectedConversation.otherUserId,
          body: replyBody,
          subject: "Re: " + selectedConversation.listingTitle,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to send reply");
      }

      const newMsg = await res.json();
      setMessages([...messages, newMsg]);
      setReplyBody("");
      fetchInbox();
    } catch (err: any) {
      setError(err.message || "Failed to send reply");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <div style={{ textAlign: "center", padding: "40px", color: "#718096" }}>Loading messages...</div>;
  }

  return (
    <div>
      <h1 style={{ fontSize: "28px", marginBottom: "20px" }}>Messages</h1>

      {!selectedConversation ? (
        // Inbox view
        inbox.length === 0 ? (
          <div style={{
            textAlign: "center",
            padding: "60px 20px",
            background: "white",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            color: "#718096",
          }}>
            <div style={{ fontSize: "48px", marginBottom: "12px" }}>📭</div>
            <h3 style={{ margin: "0 0 8px 0", color: "#4a5568" }}>No messages yet</h3>
            <p style={{ margin: 0 }}>Browse listings and contact sellers to start a conversation.</p>
          </div>
        ) : (
          <div style={{
            background: "white",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            overflow: "hidden",
          }}>
            {inbox.map((conv) => (
              <div
                key={conv.listingId + conv.otherUserId}
                onClick={() => openConversation(conv)}
                style={{
                  padding: "16px 20px",
                  borderBottom: "1px solid #e2e8f0",
                  cursor: "pointer",
                  transition: "background 0.15s",
                  background: conv.unreadCount > 0 ? "#f0fff4" : "white",
                }}
                onMouseOver={(e) => e.currentTarget.style.background = "#f7fafc"}
                onMouseOut={(e) => e.currentTarget.style.background = conv.unreadCount > 0 ? "#f0fff4" : "white"}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <div style={{ fontWeight: conv.unreadCount > 0 ? "bold" : "normal", fontSize: "15px" }}>
                    {conv.listingTitle}
                  </div>
                  <div style={{ fontSize: "12px", color: "#a0aec0" }}>
                    {new Date(conv.lastTime).toLocaleDateString()}
                  </div>
                </div>
                <div style={{ fontSize: "13px", color: "#4a5568", marginBottom: "4px" }}>
                  With: {conv.otherName}
                </div>
                <div style={{
                  fontSize: "13px",
                  color: "#718096",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}>
                  {conv.lastMessage}
                </div>
                {conv.unreadCount > 0 && (
                  <div style={{
                    display: "inline-block",
                    background: "#38a169",
                    color: "white",
                    fontSize: "11px",
                    padding: "2px 8px",
                    borderRadius: "10px",
                    marginTop: "4px",
                  }}>
                    {conv.unreadCount} unread
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : (
        // Conversation view
        <div>
          <div style={{ marginBottom: "16px" }}>
            <button
              onClick={() => setSelectedConversation(null)}
              style={{
                background: "none",
                border: "none",
                color: "#22543d",
                cursor: "pointer",
                fontSize: "14px",
                padding: 0,
                marginBottom: "8px",
                display: "block",
              }}
            >
              &larr; Back to Inbox
            </button>
            <h2 style={{ fontSize: "20px", margin: "0 0 4px 0" }}>{selectedConversation.listingTitle}</h2>
            <p style={{ fontSize: "13px", color: "#718096", margin: 0 }}>
              Conversation with {selectedConversation.otherName}
            </p>
          </div>

          <div style={{
            background: "white",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "16px",
            marginBottom: "16px",
            maxHeight: "400px",
            overflowY: "auto",
          }}>
            {messages.length === 0 ? (
              <p style={{ color: "#718096", fontSize: "14px", textAlign: "center" }}>No messages in this conversation yet.</p>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    marginBottom: "12px",
                    padding: "12px",
                    borderRadius: "8px",
                    background: msg.senderId === "me" ? "#f0fff4" : "#f7fafc",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                    <strong style={{ fontSize: "14px", color: "#22543d" }}>{msg.senderName}</strong>
                    <span style={{ fontSize: "11px", color: "#a0aec0" }}>
                      {new Date(msg.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {msg.subject && <div style={{ fontSize: "13px", color: "#4a5568", marginBottom: "4px" }}>{msg.subject}</div>}
                  <div style={{ fontSize: "14px", color: "#4a5568", whiteSpace: "pre-wrap" }}>{msg.body}</div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={sendReply} style={{
            background: "white",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            padding: "16px",
          }}>
            <textarea
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              placeholder="Write your reply..."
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
            <button
              type="submit"
              disabled={sending || !replyBody.trim()}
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
              {sending ? "Sending..." : "Send Reply"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}