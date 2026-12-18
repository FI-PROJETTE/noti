"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase-browser";

export default function Me() {
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/login"); return; }
      const { data } = await supabase.from("profiles").select("handle").eq("id", user.id).single();
      if (data?.handle) router.replace(`/u/${data.handle}`);
      else router.replace("/onboarding");
    })();
  }, []);

  return <div className="wrap">移動しています…</div>;
}