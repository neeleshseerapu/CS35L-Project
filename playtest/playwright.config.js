import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests',
    workers: 1,
    use: {
        baseURL: 'http://localhost:5173',
    },
    webServer: [
        {
            command: 'node index.js',
            cwd: '../server',
            url: 'http://localhost:3001/api/profile',
            reuseExistingServer: true,
            env: { SKIP_EMAIL: '1' },
        },
        {
            command: 'npm run dev',
            cwd: '../client',
            url: 'http://localhost:5173',
            reuseExistingServer: true,
        },
    ],
});