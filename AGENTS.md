<!-- intent-skills:start -->

## Skill Loading

Use the repository’s installed Intent. If it is unavailable, report the missing dependency instead of downloading a replacement.
Before editing files for a substantial task:

- Run `pnpm exec intent list` from the workspace root to see available local skills.
- If a listed skill matches the task, run `pnpm exec intent load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.

<!-- intent-skills:end -->

## Writing posts

When writing or editing a post in `src/content/posts/`:

- Give it 3–6 `tags` covering what someone would search for: product and service names (`flighty`, `spotify`) and the technique (`api`, `sqlite`).
- Tags are lowercase kebab-case. Reuse an existing tag before making a new one: `grep -h -A8 '^tags:' src/content/posts/*.mdx`.
- Put the main search phrase, such as "Flighty API", in the title or the `summary`. Search engines rank on those, not on tags.
