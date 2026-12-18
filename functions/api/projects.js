import { fetchRepos, json } from "../_lib/github.js";

export async function onRequestGet({ env }) {
  try {
    return json(await fetchRepos(env), 1800);
  } catch (err) {
    return json({ error: "Internal server error" }, 0, 500);
  }
}
