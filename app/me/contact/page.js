"use client";
import { useState, useEffect } from "react";
import { createClient } from "../../../lib/supabase-browser";
import MorphPage from "../../MorphPage";

export default function Contact() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [msg, setMsg] = useState("");
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setEmail(data.user.email);
    });
  }, []);

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    if (!message.trim()) {
      setMsg("お問い合わせ内容を入力してください");
      return;
    }
    setSending(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/contact-email`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            message: message.trim(),
          }),
        },
      );
      if (!res.ok) throw new Error("送信に失敗しました");
      setSent(true);
    } catch (err) {
      setMsg("送信できませんでした。時間をおいて、もう一度お試しください。");
    }
    setSending(false);
  }

  if (sent) {
    return (
      <MorphPage>
        <div
          style={{
            maxWidth: 480,
            margin: "0 auto",
            padding: "56px 20px 120px",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontWeight: 900, fontSize: 20, marginBottom: 12 }}>
            送信しました
          </h1>
          <p style={{ color: "var(--sub)" }}>
            お問い合わせありがとうございます。内容を確認し、必要に応じてご連絡します。
          </p>
        </div>
      </MorphPage>
    );
  }

  return (
    <MorphPage>
      <div
        style={{ maxWidth: 480, margin: "0 auto", padding: "40px 20px 120px" }}
      >
        <h1 style={{ fontWeight: 900, fontSize: 20, marginBottom: 8 }}>
          お問い合わせ
        </h1>
        <p style={{ color: "var(--sub)", fontSize: 14, marginBottom: 20 }}>
          ご質問・不具合のご報告・ご意見など、お気軽にご連絡ください。
        </p>
        <form onSubmit={submit}>
          <div className="field">
            <label
              style={{
                fontSize: 13,
                color: "var(--sub)",
                display: "block",
                marginBottom: 4,
              }}
            >
              返信先メールアドレス（任意）
            </label>
            <input
              type="email"
              placeholder="example@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label
              style={{
                fontSize: 13,
                color: "var(--sub)",
                display: "block",
                marginBottom: 4,
              }}
            >
              お問い合わせ内容
            </label>
            <textarea
              rows={6}
              maxLength={2000}
              placeholder="内容をご記入ください"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <button className="btn" type="submit" disabled={sending}>
            {sending ? "送信中…" : "送信する"}
          </button>
          <div className="err">{msg}</div>
        </form>
      </div>
    </MorphPage>
  );
}
