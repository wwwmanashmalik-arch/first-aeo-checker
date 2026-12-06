import axios from "axios";

const AI_BOTS = ["GPTBot", "PerplexityBot", "Google-Extended", "ClaudeBot", "CCBot"];

export async function checkRobotsTxt(domain: string) {
  try {
    const { data } = await axios.get(`${domain}/robots.txt`);
    const results: Record<string, boolean> = {};
    AI_BOTS.forEach((bot) => {
      const blocked = new RegExp(`User-agent:\\s*${bot}[\\s\\S]*?Disallow:\\s*/`, "i").test(data);
      results[bot] = !blocked;
    });
    return { exists: true, botsAllowed: results };
  } catch {
    return { exists: false, botsAllowed: {} };
  }
}