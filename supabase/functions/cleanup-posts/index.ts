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
    .select("id, image_path, audio_path")
    .lt("created_at", cutoff);

  if (error) {
    console.error(error);
    return new Response("error", { status: 500 });
  }
  if (!old || old.length === 0) return new Response("nothing to delete");

  const privateKey = Deno.env.get("IMAGEKIT_PRIVATE_KEY")!;
  const authHeader = "Basic " + btoa(`${privateKey}:`);

  for (const p of old) {
    const fileIds = [p.image_path, p.audio_path].filter(Boolean);
    for (const fileId of fileIds) {
      try {
        await fetch(`https://api.imagekit.io/v1/files/${fileId}`, {
          method: "DELETE",
          headers: { Authorization: authHeader },
        });
      } catch (e) {
        console.error("imagekit delete failed", fileId, e);
      }
    }
  }

  const ids = old.map((p) => p.id);
  await supabase.from("posts").delete().in("id", ids);

  // 1か月より古い通知も、ここで一緒に削除する
  const notifCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { error: notifError, count } = await supabase
    .from("notifications")
    .delete({ count: "exact" })
    .lt("created_at", notifCutoff);

  if (notifError) console.error("notification cleanup failed", notifError);

  return new Response(`deleted ${ids.length} posts, ${count ?? 0} notifications`);
});