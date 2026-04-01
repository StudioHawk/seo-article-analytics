# SEO Article Analytics - Claude Code Skill

A Claude Code skill that performs a comprehensive SEO audit of your website articles. It pulls data directly from Google Search Console and GA4 via browser automation (no API keys needed), analyzes competitor content, identifies gaps and opportunities, and generates an interactive HTML report with charts and visualizations.

## What It Does

- Extracts keyword and page performance data from Google Search Console
- Pulls engagement metrics from Google Analytics 4
- Auto-discovers competitors from SERP results
- Analyzes competitor content for gaps and opportunities
- Generates a self-contained HTML report with:
  - Executive summary with key metrics
  - Traffic trend charts (Chart.js)
  - Sortable keyword and page performance tables
  - CTR curve analysis against industry benchmarks
  - Keyword cannibalization detection
  - GA4 engagement analysis
  - Traffic source breakdown
  - Competitor content heatmap matrix
  - Scored content gap opportunities
  - Quick wins and strategic recommendations

## Setup

1. Copy `SKILL.md` to your Claude Code commands directory:
   ```
   ~/.claude/commands/seo-article-analytics.md
   ```

2. Place `server.js` and `wizard.html` in your analytics directory:
   ```
   ~/Claude/seo-analytics/server.js
   ~/Claude/seo-analytics/wizard.html
   ```

3. Make sure you have Node.js installed and are logged into Google in Chrome with access to Search Console and GA4.

## Usage

In Claude Code, run:
```
/seo-article-analytics
```

## Requirements

- Claude Code with Chrome browser automation (Claude in Chrome extension)
- Node.js (for the setup wizard server)
- Google account with access to Search Console and GA4

## No API Keys Required

Unlike traditional approaches that require Google Cloud OAuth setup, this skill uses browser automation to pull data directly from the Search Console and GA4 web interfaces. Just be logged into Google in Chrome.
