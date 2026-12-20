"use client";
import { useState, useEffect } from "react";
import { createClient } from "../../../lib/supabase-browser";
import MorphPage from "../../MorphPage";

export default function AccountInfo() {
  const [email, setEmail] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setEmail(data.user.email);
        setCreatedAt(new Date(data.user.created_at).toLocaleDateString("ja-JP"));
      }
    });
  }, []);

  return (
    <MorphPage>
      <div style={{ maxWidth: 480, margin: "0 auto", padding: "56px 20px 120px" }}>
        <h1 style={{ fontWeight: 900, fontSize: 20, marginBottom: 20 }}>アカウント情報</h1>
        <div className="card">
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 13, color: "var(--sub)" }}>メールアドレス</div>
            <div>{email}</div>
          </div>
          <div>
            <div style={{ fontSize: 13, color: "var(--sub)" }}>登録日</div>
            <div>{createdAt}</div>
          </div>
        </div>
      </div>
    </MorphPage>
  );
}