import { SMTPClient } from "https://deno.land/x/denomailer/mod.ts";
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

    await client.send({
      from: Deno.env.get("GMAIL_ADDRESS")!,
      to: "f.iprojette.official@gmail.com",
      subject: "【F.I PROJETTE】お問い合わせが届きました",
      content:
        `送信者：${email && email.trim() ? email.trim() : "(未入力)"}\n\n` +
        `お問い合わせ内容：\n${message.trim()}`,
    });
    await client.close();

    return new Response("ok", { headers: corsHeaders });
  } catch (e) {
    console.error(e);
    return new Response("error", { status: 500, headers: corsHeaders });
  }
});
