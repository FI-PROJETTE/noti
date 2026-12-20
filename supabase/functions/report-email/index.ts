import { createClient } from "npm:@supabase/supabase-js@2";
import { SMTPClient } from "https://deno.land/x/denomailer/mod.ts";

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const record = payload.record;
    if (!record) return new Response("no record", { status: 400 });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: reporter } = await supabase
      .from("profiles").select("name,handle").eq("id", record.reporter_id).single();
    const { data: reported } = await supabase
      .from("profiles").select("name,handle").eq("id", record.reported_id).single();

    const client = new SMTPClient({
      connection: {
        hostname: "smtp.gmail.com",
        port: 465,
        tls: true,
        auth: {
          username: Deno.env.get("GMAIL_ADDRESS")!,
          password: Deno.env.get("GMAIL_APP_PASSWORD")!,
        },
      },
    });

    const bodyText =
      `通報された投稿：${record.post_body ?? "(本文なし)"}\n` +
      `通報された人：${reported?.name ?? "不明"}（@${reported?.handle ?? "unknown"}）\n` +
      `通報した人：${reporter?.name ?? "不明"}（@${reporter?.handle ?? "unknown"}）`;

    await client.send({
      from: Deno.env.get("GMAIL_ADDRESS")!,
      to: "ystudio924@outlook.com",
      subject: "【F.I PROJETTE】通報が届きました",
      content: "auto",
      html: `<pre style="font-family:sans-serif;white-space:pre-wrap;">${bodyText.replace(/</g, "&lt;")}</pre>`,
    });
    await client.close();

    return new Response("ok");
  } catch (e) {
    console.error(e);
    return new Response("error", { status: 500 });
  }
});
