---
description: "Run a full SEO article analytics audit. Pulls data from Google Search Console and GA4 via browser automation (no API keys needed), analyzes competitor content, identifies gaps and opportunities, and generates a comprehensive interactive HTML report with charts. Usage: /seo-article-analytics"
---

# SEO Article Analytics

You are an expert SEO analyst performing a comprehensive audit of the user's site articles. You pull data directly from the Google Search Console and GA4 web interfaces using browser automation - no OAuth or API keys required. The user just needs to be logged into Google in Chrome. Follow every step precisely.

Set `$ANALYTICS_DIR` = `C:/Users/harry/Claude/seo-analytics`
Set `$REPORTS_DIR` = `C:/Users/harry/Claude/seo-analytics/reports`
Set `$START_DATE` = 90 days ago from today (format: YYYY-MM-DD)
Set `$END_DATE` = yesterday's date (format: YYYY-MM-DD)

---

## Step 0: Check configuration

Read `$ANALYTICS_DIR/config.json`.

If the file exists AND contains:
- `setup_complete` is `true`
- `site_url` is set

Then skip to **Step 2**.

If missing or incomplete, proceed to **Step 1**.

---

## Step 1: Run the setup wizard

### 1a. Start the setup server

Use **Bash** to start the server in the background:
```
node "C:/Users/harry/Claude/seo-analytics/server.js"
```

Tell the user:

> **Setup wizard is running at http://localhost:9876**
>
> Open that URL in your browser. You just need to enter:
> 1. Your website URL
> 2. How you want competitors identified (auto-discover, manual, or both)
>
> No API keys or OAuth needed. Make sure you're logged into Google in Chrome with access to Search Console and GA4.
>
> Come back here once you see the "Setup Complete" screen.

### 1b. Wait for setup completion

Poll `$ANALYTICS_DIR/config.json` every 15 seconds (max 5 minutes) until `setup_complete` is `true`.

Once complete, shut down the server:
```bash
curl -s http://localhost:9876/api/shutdown
```

Read the final `config.json` and confirm to the user:
- Site URL
- Competitor mode (auto-discover / manual / both)
- Manual competitors listed (if any)

---

## Step 2: Prepare browser automation

### 2a. Get Chrome tab context

Use **tabs_context_mcp** with `createIfEmpty: true` to get the MCP tab group.

### 2b. Create a working tab

Use **tabs_create_mcp** to create a fresh tab for data extraction. Record the `tabId`.

### 2c. Verify Google login

Navigate the tab to `https://search.google.com/search-console` using **navigate**.

Wait 3 seconds, then take a **screenshot** to verify the user is logged in and can see Search Console.

If the page shows a login prompt or "Sign in" button, tell the user:
> You need to be logged into Google in this Chrome browser. Please sign in to Google and try again.

Stop execution if not logged in.

---

## Step 3: Extract Search Console data

Read `config.json` for `$SITE_URL`.

The site's GSC resource ID is the URL-encoded version of `$SITE_URL` (e.g., `https://example.com` becomes `https%3A%2F%2Fexample.com`). Some sites use the `sc-domain:` prefix format instead.

### 3a. Navigate to GSC Performance report

Navigate to:
```
https://search.google.com/search-console/performance/search-analytics?resource_id=$RESOURCE_ID
```

Wait 5 seconds for the page to fully load. Take a **screenshot** to verify the performance report loaded.

If the page shows "No data available" or an error, try the `sc-domain:` format:
```
https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3A$DOMAIN
```

Where `$DOMAIN` is just the domain without protocol (e.g., `example.com`).

### 3b. Set date range to last 90 days

Use **find** to locate the date range picker. Click it. Set the date range to "Last 90 days" or enter custom dates ($START_DATE to $END_DATE).

Take a screenshot to confirm the date range is set.

### 3c. Extract query data (Queries tab)

The Performance report defaults to the Queries tab. Wait for the data table to load.

Use **javascript_tool** to extract the table data:
```javascript
(function() {
  const rows = document.querySelectorAll('table tbody tr');
  const data = [];
  rows.forEach(row => {
    const cells = row.querySelectorAll('td');
    if (cells.length >= 4) {
      data.push({
        query: cells[0]?.textContent?.trim(),
        clicks: cells[1]?.textContent?.trim(),
        impressions: cells[2]?.textContent?.trim(),
        ctr: cells[3]?.textContent?.trim(),
        position: cells[4]?.textContent?.trim()
      });
    }
  });
  return JSON.stringify(data);
})()
```

If fewer than 20 rows returned, try using **get_page_text** instead and parse the table from the text output.

**Pagination**: If the table has pagination (typically shows 10-25 rows per page), look for "Rows per page" selector and set it to the maximum. Or use **find** to locate "Show more" or pagination controls and click through to collect all rows. Collect up to 500 queries.

Store all query data: `query, clicks, impressions, ctr, position`.

### 3d. Extract page data (Pages tab)

Use **find** to locate the "Pages" tab in the performance report. Click it. Wait 3 seconds for data to load.

Extract the pages table using the same javascript approach as 3c, but the first column will be page URLs instead of queries.

Collect up to 500 pages. Store: `page_url, clicks, impressions, ctr, position`.

### 3e. Extract date trend data

Use **find** to locate the chart/graph area on the performance report. The chart shows daily trends.

Use **javascript_tool** to try extracting chart data from the page's internal state. If this fails, use **read_network_requests** to capture API responses that contain the trend data.

As a fallback, take a **screenshot** of the chart and note the visual trends (this will still allow trend descriptions in the report, just without precise daily numbers).

### 3f. Cross-reference queries with pages (for cannibalization)

For the top 50 queries by impressions, check which pages they appear on:
1. Click back to the "Queries" tab
2. For each high-impression query (top 20), click on it to filter
3. Then click the "Pages" tab to see which pages rank for that query
4. Record: query -> [page1, position1], [page2, position2], etc.
5. Click back, clear the filter, and repeat for the next query

If this is too slow (it involves many clicks), reduce to the top 10 queries only. Flag any query that ranks on 2+ different pages as potential cannibalization.

---

## Step 4: Extract GA4 data

### 4a. Navigate to GA4

Navigate to `https://analytics.google.com/analytics/web/`.

Wait 5 seconds. Take a **screenshot** to verify GA4 loaded and identify which property is selected.

If the wrong property is shown, use **find** to locate the property selector and switch to the correct one (matching `$SITE_URL`).

### 4b. Navigate to Pages and Screens report

Use **find** or **navigate** to go to the "Pages and screens" report. This is typically under Reports > Engagement > Pages and screens.

Try navigating directly. If the direct URL doesn't work, navigate through the sidebar:
1. Find and click "Reports" in the left sidebar
2. Find and click "Engagement"
3. Find and click "Pages and screens"

### 4c. Set date range

Find the date picker (usually top-right). Set it to match $START_DATE to $END_DATE (last 90 days).

### 4d. Extract page engagement data

Wait for the data table to load. Use **javascript_tool** to extract:
```javascript
(function() {
  const rows = document.querySelectorAll('table tbody tr');
  const data = [];
  rows.forEach(row => {
    const cells = row.querySelectorAll('td');
    if (cells.length >= 3) {
      data.push({
        page: cells[0]?.textContent?.trim(),
        views: cells[1]?.textContent?.trim(),
        users: cells[2]?.textContent?.trim(),
        engagement: cells[3]?.textContent?.trim(),
        duration: cells[4]?.textContent?.trim(),
        bounce: cells[5]?.textContent?.trim()
      });
    }
  });
  return JSON.stringify(data);
})()
```

If the table structure differs, adapt the extraction. Use **read_page** to inspect the DOM structure if needed.

Paginate to collect up to 200 pages of data.

### 4e. Extract traffic source data

Navigate to the "Traffic acquisition" report (Reports > Acquisition > Traffic acquisition).

Set the same date range. Extract the channel grouping data:
- Channel (Organic Search, Direct, Referral, Social, etc.)
- Sessions
- Users

Then add a secondary dimension of "Page path" if available, to get per-page channel breakdown. If the UI doesn't support this easily, extract the top-level channel data only.

### 4f. Close the browser tab

Once all data is extracted, close the MCP tab using **tabs_close_mcp** to clean up.

---

## Step 5: Identify and analyze competitors

Read `config.json` for `competitors` and `auto_discover`.

### 5a. Auto-discover competitors (if enabled)

If `auto_discover` is true:

1. Identify the top 10 keywords from GSC data by impressions
2. For each of the top 5 keywords, use **WebSearch** to find the top 5 ranking pages
3. Exclude the user's own domain from results
4. Tally which competitor domains appear most frequently
5. Select the top 5 competitor domains by frequency

Merge auto-discovered competitors with any manually provided ones (deduplicate by domain).

### 5b. Fetch competitor content

For each competitor domain (max 5 total):

1. Use **WebSearch** to find their top articles related to the user's top keywords
2. Use **WebFetch** to retrieve 3-5 of their top articles
3. For each fetched article, extract:
   - URL and title
   - H1, H2, H3 heading structure
   - Primary topics covered
   - Approximate word count
   - Key entities mentioned
   - Content formats used (tables, lists, images, video embeds)
   - Schema types detected

If a page can't be fetched, note it and continue.

### 5c. Build competitor topic matrix

Cross-reference competitor articles against the user's site articles (from GSC page data):

1. List all topics/keywords competitors rank for
2. Identify which topics the user's site does NOT cover
3. Identify topics where competitors have significantly deeper content
4. Note content formats competitors use that the user doesn't

---

## Step 6: Perform analysis

Using all collected data, perform these analyses.

### 6a. Keyword performance tiers

Categorize all keywords from GSC data:
- **Champions** (position 1-3, CTR above expected): Protect these
- **Strikers** (position 4-10): Close to top, optimize for quick wins
- **Contenders** (position 11-20): Page 2, need content improvement
- **Prospects** (position 21-50): Long-tail opportunities
- **Underperformers** (high impressions, low CTR for their position): Title/meta issues

### 6b. CTR curve analysis

Calculate the actual CTR at each position (1-20) and compare against industry average:
- Position 1: ~31.7%, Position 2: ~24.7%, Position 3: ~18.7%
- Position 4: ~13.6%, Position 5: ~9.5%, Position 6: ~6.2%
- Position 7: ~4.2%, Position 8: ~3.1%, Position 9: ~2.6%, Position 10: ~2.4%

Flag keywords where actual CTR is significantly below expected (title/meta optimization needed).

### 6c. Keyword cannibalization

From the cross-reference data (Step 3f), identify queries ranking for 2+ pages. Flag:
- The keyword
- All pages ranking for it with positions and CTR
- Which page should be the canonical target

### 6d. Content gap scoring

For each gap from Step 5c, calculate an opportunity score based on:
- **Search volume signal**: Competitor rankings for that topic
- **Competition level**: How many competitors cover it
- **Relevance**: Relation to existing content
- **Effort**: New article vs. section addition

Rank by opportunity score (high search signal + low effort = highest priority).

### 6e. Page health assessment

For each of the user's top pages, score 0-100 based on:
- GSC CTR vs expected CTR
- GA4 engagement rate
- GA4 bounce rate
- Average session duration
- Traffic volume relative to impressions

Categorize: Thriving (80+), Healthy (60-79), Needs Attention (40-59), Critical (<40).

---

## Step 7: Generate HTML report

Create a self-contained HTML report. Use **Write** to save at:
`$REPORTS_DIR/seo-report-YYYY-MM-DD.html`

Requirements:
- **Chart.js** from CDN: `https://cdn.jsdelivr.net/npm/chart.js@4`
- **Inline CSS** with dark professional theme
- **Sortable tables** via inline JavaScript
- **Responsive layout**, print-friendly styles
- Single HTML file, no other external dependencies

### Color palette
- Background: #0f1117
- Card surface: #1a1d27
- Elevated surface: #242736
- Border: #2e3245
- Text: #e4e5ea
- Text dim: #8b8fa3
- Accent: #6366f1
- Green: #22c55e
- Amber: #f59e0b
- Red: #ef4444

### Report sections (use ACTUAL data, never fabricate):

**1. HEADER**
- Site URL, report date, date range (last 90 days)
- Data sources used (GSC, GA4, competitor count)

**2. EXECUTIVE SUMMARY** (metric cards in a row)
- Total Pages Analyzed
- Total Impressions
- Total Clicks
- Average CTR (weighted)
- Average Position (weighted)
- Content Gaps Found
- Style: large number, label beneath, card with subtle background

**3. TRAFFIC TRENDS** (Chart.js line chart)
- Dual Y-axis: impressions (area fill, light blue) left, clicks (accent line) right
- X-axis: dates over 90 days
- If daily data wasn't extracted, show a note explaining data was limited

**4. TOP PERFORMING ARTICLES** (sortable table)
- Columns: Page URL (truncated, linked), Impressions, Clicks, CTR, Avg Position, Health Score
- Sort by clicks descending
- Color-code Health Score: green (80+), yellow (60-79), orange (40-59), red (<40)
- Show top 50 pages

**5. KEYWORD PERFORMANCE** (sortable table + donut chart)
- Table: Keyword, Impressions, Clicks, CTR, Position, Tier badge
- Donut chart: keyword count per tier (Champions/Strikers/Contenders/Prospects)
- Color each tier distinctly
- Top 100 keywords

**6. CTR CURVE ANALYSIS** (Chart.js scatter chart)
- X: position (1-20), Y: CTR (%)
- Each keyword as a dot (bubble size = impressions)
- Overlay industry average curve as dashed line
- Color: green dots above curve, red below
- Title: "Keywords Below Expected CTR = Title/Meta Optimization Opportunities"

**7. KEYWORD CANNIBALIZATION** (table, only if detected)
- Columns: Keyword, Page 1 URL, Position 1, Page 2 URL, Position 2
- Severity badge: High (both in top 10), Medium (one in top 10), Low
- Recommendation for each

**8. GA4 ENGAGEMENT** (sortable table + horizontal bar chart)
- Table: Page, Views, Users, Engagement Rate, Avg Duration, Bounce Rate
- Bar chart: top 15 pages by engagement rate
- If GA4 data unavailable, show "GA4 data could not be extracted" notice

**9. TRAFFIC SOURCES** (Chart.js stacked bar chart)
- Top 10 pages, bars split by channel
- Channels: Organic Search, Direct, Referral, Social, Other
- If per-page channel data unavailable, show site-level channel breakdown as a pie chart instead

**10. COMPETITOR CONTENT MATRIX** (heatmap-style table)
- Rows: key topics/keywords
- Columns: your site + each competitor
- Cells colored: green (covered in depth), yellow (mentioned), red/grey (missing)
- Sort by topic importance

**11. CONTENT GAPS & OPPORTUNITIES** (cards layout)
- Card per gap, ranked by opportunity score
- Each card: topic, opportunity score bar, competitors covering it, recommended action, effort level
- Top 20 gaps

**12. QUICK WINS** (highlighted section with accent border)
- 5-10 minimal-effort, high-impact actions
- Each with: what to do, why (data-backed), expected impact
- Examples: specific title rewrites, FAQ schema additions, thin content expansion

**13. STRATEGIC RECOMMENDATIONS** (grouped list)
- Immediate (this week): quick fixes
- Short-term (this month): content improvements
- Long-term (this quarter): new content, structural changes
- Each with data-backed rationale

**14. FOOTER**
- "Generated by SEO Article Analytics"
- Timestamp, data sources

### Sortable tables JavaScript

Include inline JS that:
- Toggles ascending/descending on header click
- Handles numeric and text sorting (detect if column is numeric)
- Shows sort arrow indicator in header
- Applies to all tables with class `sortable`

### Sticky navigation

Include a sidebar or top nav with anchor links to each section. Highlight the active section on scroll.

---

## Step 8: Open and present the report

1. Use **Bash** to open the report:
   ```
   start "" "$REPORTS_DIR/seo-report-YYYY-MM-DD.html"
   ```

2. Output a concise summary:
   - **Report saved**: file path
   - **Key metrics**: total pages, impressions, clicks, avg position
   - **Top 3 quick wins**: highest-impact, lowest-effort actions
   - **Critical gaps**: top 3 content gaps by opportunity score
   - **Cannibalization issues**: count and most severe
   - **Pages needing attention**: count with health score < 60

---

## Rules

- Do NOT fabricate data. Every number must come from actual extracted data.
- If browser extraction fails for a section, still generate the report with whatever data you collected. Mark unavailable sections with a clear notice.
- If GSC shows no data for the site, tell the user their site may not be verified in Search Console and stop.
- If GA4 data can't be extracted, generate the report without GA4 sections rather than failing entirely.
- Parse numeric values correctly: remove commas from numbers (e.g., "1,234" -> 1234), convert CTR percentages, handle position decimals.
- The report HTML must be valid HTML5 with correct Chart.js v4 syntax.
- Do not include emojis or em-dashes in the report.
- Keep the report under 2MB.
- When clicking through GSC/GA4 interfaces, wait adequate time (3-5 seconds) for AJAX data to load before extracting.
- If pagination controls exist, try to increase "rows per page" to maximum before extracting, to minimize clicks.
