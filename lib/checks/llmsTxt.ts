import axios from "axios";

export async function checkLlmsTxt(domain: string) {
  try {
    const res = await axios.get(`${domain}/llms.txt`);
    return { exists: true, content: String(res.data).slice(0, 500) };
  } catch {
    return { exists: false, content: "" };
  }
}