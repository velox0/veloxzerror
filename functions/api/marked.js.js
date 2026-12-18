export async function onRequestGet() {
  const res = await fetch("https://cdn.jsdelivr.net/npm/marked/marked.min.js");
  if (!res.ok) return new Response("marked.js not found", { status: 404 });
  return new Response(await res.text(), {
    headers: {
      "Content-Type": "application/javascript",
      "Cache-Control": "public, max-age=604800, s-maxage=604800",
    },
  });
}
