import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { email, message } = await req.json();
    if (!message || !message.trim()) {
      return new Response("message is required", { status: 400, headers: corsHeaders });
    }
    if (message.length > 2000) {
      return new Response("message too long", { status: 400, headers: corsHeaders });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: adminProfile } = await admin
      .from("profiles").select("id").eq("handle", "noti_official").single();

    if (!adminProfile) return new Response("admin not found", { status: 500, headers: corsHeaders });

    const { error } = await admin.from("notifications").insert({
      user_id: adminProfile.id,
      type: "system",
      message: `お問い合わせ：${email && email.trim() ? email.trim() : "(未入力)"} より「${message.trim()}」`,
    });
    if (error) throw error;

    return new Response("ok", { headers: corsHeaders });
  } catch (e) {
    console.error(e);
    return new Response("error", { status: 500, headers: corsHeaders });
  }
});