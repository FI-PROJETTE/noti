import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return new Response("unauthorized", { status: 401, headers: corsHeaders });

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) return new Response("unauthorized", { status: 401, headers: corsHeaders });

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    try {
      const privateKey = Deno.env.get("IMAGEKIT_PRIVATE_KEY")!;
      const ikAuth = "Basic " + btoa(`${privateKey}:`);

      const { data: posts } = await admin.from("posts").select("image_path").eq("user_id", user.id);
      const { data: profile } = await admin.from("profiles").select("avatar_path, banner_path").eq("id", user.id).single();

      const fileIds = [
        ...(posts ?? []).map((p) => p.image_path),
        profile?.avatar_path,
        profile?.banner_path,
      ].filter(Boolean);

      for (const fileId of fileIds) {
        try {
          await fetch(`https://api.imagekit.io/v1/files/${fileId}`, {
            method: "DELETE",
            headers: { Authorization: ikAuth },
          });
        } catch (e) {
          console.error("imagekit delete failed", fileId, e);
        }
      }
    } catch (storageErr) {
      console.error("image cleanup failed", storageErr);
    }

    const { error: delErr } = await admin.auth.admin.deleteUser(user.id);
    if (delErr) {
      console.error("deleteUser failed", delErr);
      return new Response("error: " + delErr.message, { status: 500, headers: corsHeaders });
    }

    return new Response("ok", { headers: corsHeaders });
  } catch (e) {
    console.error(e);
    return new Response("error: " + (e as Error).message, { status: 500, headers: corsHeaders });
  }
});
