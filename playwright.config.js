import { defineConfig, devices } from '@playwright/test';

// Browser-level tests for the client layer. Run with
// `pnpm exec playwright test`, separately from `php artisan test`.
//
// The web server boots against the MySQL testing database defined in
// .env.testing (copy .env.testing.example, create `shopping_list_testing`
// once). Assets are built first so `@vite` resolves the compiled list.js.

const PORT = 8199;

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: false,
    workers: 1,
    forbidOnly: !!process.env.CI,
    retries: 0,
    reporter: 'list',
    use: {
        baseURL: `http://127.0.0.1:${PORT}`,
        trace: 'on-first-retry',
    },
    projects: [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ],
    webServer: {
        command: `pnpm run build && APP_ENV=testing php artisan migrate:fresh --force && APP_ENV=testing E2E_RELAXED_LIMITS=1 php artisan serve --host=127.0.0.1 --port=${PORT}`,
        url: `http://127.0.0.1:${PORT}`,
        reuseExistingServer: false,
        timeout: 120_000,
    },
});
