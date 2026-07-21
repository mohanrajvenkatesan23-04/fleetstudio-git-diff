import 'dotenv/config';
import { createApp } from './app.js';

const PORT = process.env.PORT || 5000;

const app = createApp();

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`FS Dev Git-Diff API listening on http://localhost:${PORT}`);
  if (!process.env.GITHUB_TOKEN) {
    // eslint-disable-next-line no-console
    console.warn(
      'No GITHUB_TOKEN set — using GitHub unauthenticated rate limit (60 req/hour).',
    );
  }
});
