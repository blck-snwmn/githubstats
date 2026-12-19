import { CompactLanguageStats } from "../../src/features/language-stats/components/CompactLanguageStats";
import { RecentLanguageStats } from "../../src/features/recent-languages/components/RecentLanguageStats";
import { RecentReposStats } from "../../src/features/recent-repos/components/RecentReposStats";
import { WeeklyActivityStats } from "../../src/features/weekly-activity/components/WeeklyActivityStats";
import type { generateSVG } from "../../src/shared/lib/svg-generator";

// Fixed data for the visual tests. It covers long names (truncation),
// "Jupyter Notebook" (a long language name), kerning pairs ("AVAWAy") and
// fixed timestamps, so a renderer change that moves text shows up.
export const CARD_WIDTH = 400;
export const CARD_HEIGHT = 200;

const languages = [
  { language: "TypeScript", value: 95, percentage: 36.3 },
  { language: "Go", value: 80, percentage: 30.5 },
  { language: "Rust", value: 31, percentage: 11.8 },
  { language: "Python", value: 20, percentage: 7.6 },
  { language: "Jupyter Notebook", value: 18, percentage: 6.9 },
  { language: "Shell", value: 18, percentage: 6.9 },
];

const recentLanguages = [
  { language: "TypeScript", value: 52000, percentage: 49.5 },
  { language: "Go", value: 30000, percentage: 28.6 },
  { language: "Jupyter Notebook", value: 15000, percentage: 14.3 },
  { language: "Rust", value: 8000, percentage: 7.6 },
];

const recentRepositories = [
  ["githubstats", "TypeScript", "#3178c6", "2026-12-18T10:00:00Z"],
  ["AVAWAy-kerning-check", "Go", "#00ADD8", "2026-12-17T23:59:00Z"],
  ["a-very-long-repository-name-for-truncation", "Rust", "#dea584", "2026-12-16T00:01:00Z"],
  ["notebooks", "Jupyter Notebook", "#DA5B0B", "2026-12-15T09:30:00Z"],
  ["no-language", null, null, "2026-01-02T03:04:00Z"],
] as const;

const weeklyActivity = [
  { name: "githubstats", dailyCounts: [3, 0, 5, 8, 2, 0, 6] },
  { name: "AVAWAy-kerning-check", dailyCounts: [0, 4, 2, 0, 0, 3, 1] },
  { name: "a-very-long-repository-name-for-truncation", dailyCounts: [1, 0, 0, 2, 0, 0, 4] },
  { name: "dotfiles", dailyCounts: [0, 1, 0, 0, 1, 0, 0] },
];

export const cards: Array<{ name: string; element: Parameters<typeof generateSVG>[0] }> = [
  { name: "language", element: <CompactLanguageStats languages={languages} /> },
  { name: "recent-languages", element: <RecentLanguageStats languages={recentLanguages} /> },
  {
    name: "recent-repos",
    element: (
      <RecentReposStats
        repositories={recentRepositories.map(([name, language, color, pushedAt]) => ({
          name,
          description: null,
          stargazerCount: 0,
          forkCount: 0,
          primaryLanguage: language ? { name: language, color } : null,
          pushedAt,
        }))}
      />
    ),
  },
  { name: "weekly-activity", element: <WeeklyActivityStats repositories={weeklyActivity} /> },
];
