import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const auth = req.headers.get("Authorization");
  if (auth !== `Bearer ${Deno.env.get("CRON_SECRET")}`) {
    return new Response("unauthorized", { status: 401 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: old, error } = await supabase
    .from("posts")
    .select("id, image_path")
    .lt("created_at", cutoff);

  if (error) {
    console.error(error);
    return new Response("error", { status: 500 });
  }
  if (!old || old.length === 0) return new Response("nothing to delete");

  const privateKey = Deno.env.get("IMAGEKIT_PRIVATE_KEY")!;
  const authHeader = "Basic " + btoa(`${privateKey}:`);

  for (const p of old) {
    if (!p.image_path) continue;
    try {
      await fetch(`https://api.imagekit.io/v1/files/${p.image_path}`, {
        method: "DELETE",
        headers: { Authorization: authHeader },
      });
    } catch (e) {
      console.error("imagekit delete failed", p.image_path, e);
    }
  }

  const ids = old.map((p) => p.id);
  await supabase.from("posts").delete().in("id", ids);

  return new Response(`deleted ${ids.length} posts`);
});
