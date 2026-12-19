import type { BaseSVGOptions } from "../../types/svg-options";
import { fetchUserLanguageStats, getTopLanguages } from "./api";
import { renderLanguageStatsSVG } from "./components/language-stats-svg";

export async function generateLanguageStatsSVG({
  username,
  githubToken,
}: BaseSVGOptions): Promise<string> {
  const languageStats = await fetchUserLanguageStats(username, githubToken);
  const topLanguages = getTopLanguages(languageStats, 6);

  return renderLanguageStatsSVG(topLanguages);
}
