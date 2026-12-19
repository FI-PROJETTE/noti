export async function uploadToImageKit(blob, fileName, folder) {
  const authRes = await fetch("/api/imagekit-auth");
  if (!authRes.ok) throw new Error("認証情報の取得に失敗しました");
  const auth = await authRes.json();

  const form = new FormData();
  form.append("file", blob, fileName);
  form.append("fileName", fileName);
  form.append("publicKey", auth.publicKey);
  form.append("signature", auth.signature);
  form.append("expire", auth.expire);
  form.append("token", auth.token);
  form.append("folder", folder);

  const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error("画像のアップロードに失敗しました");
  const data = await res.json();
  return { url: data.url, fileId: data.fileId };
}