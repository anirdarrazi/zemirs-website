# Working on this repository

## Merging to `main`

The owner has given standing permission to merge finished changes into `main` without asking first. Pushing to `main` deploys to https://zemirpopovac.com/ through GitHub Actions (`.github/workflows/deploy.yml`).

Before merging a change:

1. Run `npm run validate` and `npm run build`, and look at the change in a browser when it affects what the site looks like.
2. Fetch the latest `main` and bring it into your branch first. Other sessions and the scheduled content sync also push to `main`. Never force-push to `main` or rewrite its history.
3. Push to `main`, wait for the "Deploy to Cloudflare Workers" run to finish, and report whether it succeeded.

If validation, the build or the deploy fails, do not merge (or fix the failure first) and tell the owner what went wrong.

## Mirrored articles

Some articles are republished in full (`mirror` in `src/data/articles.json`, texts in `src/content/articles/`; see "Mirrored Articles" in `README.md`).

- Only mirror an article when the owner has confirmed permission for that specific article. The scheduled content sync must never add `mirror`; it only adds links.
- Always keep the author, publication and link to the original. Keep original-language texts word for word.
- Translations put words in people's mouths. The standing permission to merge does not cover them: get the owner's approval of the translated text first.
