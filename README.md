# Swaram Guru

A multilingual music practice companion for the Sarvam Year-End Hackathon, Learn a New Skill track.

## Development

Use Node.js 24 and pnpm.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
pnpm check
pnpm build
pnpm preview
```

The application starts at http://localhost:5180. This initial public commit contains the project scaffold only. The practice prototype is being developed locally. See PROJECT.md for progress.

Never commit environment secrets. Copy .env.example to .env.local when the server is ready.
