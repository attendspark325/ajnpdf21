# Privacy Policy & Cookie Policy Update Guide (Before Enabling Analytics)

Per AJN PDF's privacy commitment, **public policy pages were intentionally NOT modified yet** because analytics tracking (`VITE_ANALYTICS_ENABLED`) defaults to `false` until your database is configured and tested in a Preview deployment.

**BEFORE** setting `VITE_ANALYTICS_ENABLED=true` in Production, update:
1. `src/pages/PrivacyPolicyPage.tsx` (Section 2 -> "Analytics")
2. `src/pages/CookiePolicyPage.tsx` (Section 2 -> "Analytics")
3. `src/config/site.ts` (`lastUpdated` and `lastUpdatedIso` to the actual date of the change)

## Recommended Honest Wording for Privacy Policy (Section 2 -> Analytics)

> **Privacy-friendly aggregate analytics:** We collect strictly anonymous, aggregate usage counts to understand which pages and PDF tools are most helpful. Specifically, we count daily page views per URL path and daily tool run totals (tool name, number of files processed, and page counts). We **never** store IP addresses, user-agent strings, analytics cookies, personal identifiers, browser fingerprints, filenames, uploaded files, or PDF contents, and we do not build individual visitor profiles.

## Recommended Honest Wording for Cookie Policy (Section 2 -> Analytics)

> **Privacy-friendly analytics (Cookieless):** Our aggregate site analytics do **not** set tracking cookies or store personal identifiers in your browser. They send only anonymous page-path and numeric tool-usage counters so we can improve reliability without tracking individual visitors across sessions or websites.
