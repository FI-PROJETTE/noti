import { TERMS_TEXT } from "../legal-content";

export default function Terms() {
  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "40px 20px 120px", whiteSpace: "pre-wrap", lineHeight: 1.9 }}>
      {TERMS_TEXT}
    </div>
  );
}