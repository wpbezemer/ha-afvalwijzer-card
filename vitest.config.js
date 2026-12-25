import { defineConfig } from 'vitest/config';

// The dates in the tests are Dutch local dates, wherever the tests run.
process.env.TZ = 'Europe/Amsterdam';

export default defineConfig({
  test: { environment: 'happy-dom' },
});
