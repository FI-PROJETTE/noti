import { TERMS_TEXT } from "../legal-content";
import MorphPage from "../MorphPage";

export default function Terms() {
  return (
    <MorphPage>
      <div style={{ maxWidth: 640, margin: "0 auto", padding: "56px 20px 120px", whiteSpace: "pre-wrap", lineHeight: 1.9 }}>
        {TERMS_TEXT}
      </div>
    </MorphPage>
  );
}