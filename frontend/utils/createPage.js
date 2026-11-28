const API_URL = process.env.NEXT_PUBLIC_API || "http://localhost:8080";

export const createPage = async () => {
  const response = await fetch(`${API_URL}/pages`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ blocks: [{ tag: "p", html: "", imageUrl: "" }] }),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.errCode || !data.pageId) {
    throw new Error(data.message || "Não foi possível criar a página.");
  }

  return `/p/${data.pageId}${data.creator ? "" : "?public=true"}`;
};
