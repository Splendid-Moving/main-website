# Splendid Moving Studio

This Studio edits the production dataset in Sanity project `xfehsq1r`. The website renders published blog posts and FAQs into static HTML during the Vercel build. Existing article URLs, covers, related links, and FAQ placements come from the site repository.

## Import the existing content

Run from the repository root:

```sh
npm ci
npm --prefix studio install
node scripts/sanity-content.js --export > /tmp/splendid-sanity.ndjson
cd studio
npx sanity login
npx sanity dataset import /tmp/splendid-sanity.ndjson production --missing
npm run deploy
```

The export includes eight blog posts and 23 FAQ entries with English, Korean, and Spanish copy. The import skips existing records with the same IDs so a retry preserves Studio edits.

## Connect publishing to Vercel

1. Set `SANITY_CONTENT_ENABLED=1` in the Vercel project's Preview environment and deploy the integration branch. Verify the blog index, individual posts, and FAQs in all three languages.
2. Set the same variable for Production and deploy the merged branch.
3. Create a Vercel deploy hook for the production branch. In the Sanity project's API settings, create a webhook that POSTs to the deploy hook on create, update, and delete. Leave the draft trigger disabled and set the GROQ filter to `_type in ["movingArticle", "movingFaq"]`. Keep the deploy hook URL out of source control.
4. Publish a change to a FAQ, verify a successful Vercel deployment, and confirm the production site serves the edited copy.

The repository content serves as a fallback for existing entries with no published Sanity record. Removing an imported post or FAQ from Sanity restores its repository copy. New blog posts use the path set in Studio. Website FAQ placements are fixed by the existing page templates.
