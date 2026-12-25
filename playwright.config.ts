import { defineConfig, devices } from "@playwright/test";

const PORT = 3210;
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }],
  webServer: {
    // The production build with its own throwaway database, so tests never touch your local data.
    command: `rm -rf .data/e2e && npx next start -H 127.0.0.1 -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}/about`,
    timeout: 60_000,
    env: { BT_DATA_DIR: ".data/e2e/pglite", BT_OUTBOX_DIR: ".data/e2e/outbox", BT_TEST_CLUBS: "1", BT_RATE_LIMIT_MULTIPLIER: "50", BT_LOCAL_ADMIN: "" },
  },
});
