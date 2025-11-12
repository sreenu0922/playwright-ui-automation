Here’s your **complete README.md** — copy & paste this **as-is** into your project’s `README.md` file 👇

---

```markdown
# 🧪 Playwright UI Automation Framework

A **robust, enterprise-grade UI automation framework** built using  
**Playwright + TypeScript + Page Object Model (POM) + Allure Reporting**,  
integrated with **GitHub Actions CI/CD** for fully automated test execution and live reporting via **GitHub Pages**.

---

## 🚀 Features

✅ Page Object Model (POM) architecture  
✅ Config-driven (multi-environment support)  
✅ Handles browser certificate pop-ups  
✅ Validates file downloads  
✅ Integrated **Allure HTML reports**  
✅ Automated **CI/CD using GitHub Actions**  
✅ Auto-publishes reports to **GitHub Pages**

---

## 📁 Project Structure

```

playwright-ui-automation/
├── config/
│   ├── dev.env.json
│   └── qa.env.json
├── pages/
│   ├── loginPage.ts
│   ├── dashboardPage.ts
│   └── dropdownPage.ts
├── tests/
│   └── dashboard.spec.ts
├── utils/
│   ├── env.ts
│   └── helpers.ts
├── .github/
│   └── workflows/
│       └── playwright.yml
├── playwright.config.ts
├── package.json
└── README.md

````

---

## ⚙️ Setup Instructions

### 1️⃣ Clone Repository
```bash
git clone https://github.com/<your-username>/playwright-ui-automation.git
cd playwright-ui-automation
````

### 2️⃣ Install Dependencies

```bash
npm install
```

### 3️⃣ Install Playwright Browsers

```bash
npx playwright install --with-deps
```

---

## 🌍 Environment Configuration

### 📄 `config/dev.env.json`

```json
{
  "baseUrl": "https://your-app-url.com",
  "username": "testuser@example.com",
  "password": "Password123",
  "downloadDropdownOption": "Quarterly Report"
}
```

### 📄 `config/qa.env.json`

```json
{
  "baseUrl": "https://qa-app-url.com",
  "username": "qauser@example.com",
  "password": "Password456",
  "downloadDropdownOption": "Monthly Report"
}
```

---

## 🧩 Playwright Configuration

### 📄 `playwright.config.ts`

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  retries: 1,
  reporter: [
    ['list'],
    ['junit', { outputFile: 'results/junit-results.xml' }],
    ['allure-playwright'],
    ['html', { open: 'never' }]
  ],
  use: {
    headless: true,
    browserName: 'chromium',
    viewport: { width: 1366, height: 768 },
    screenshot: 'only-on-failure',
    video: 'on',
    trace: 'on-first-retry',
    acceptDownloads: true,
    launchOptions: {
      args: [
        '--ignore-certificate-errors',
        '--auto-select-certificate-for-urls=https://your-app-url.com'
      ]
    }
  }
});
```

---

## 🧠 Test Scenario

**Scenario:**

1. Launch browser → Navigate to URL
2. Handle certificate popup (auto/OK)
3. Login using email & password
4. Navigate to Dashboard
5. Click on “Reports”
6. Select a dropdown option
7. Download a file and validate

---

## 🧪 Running Tests Locally

| Command                   | Description                    |
| ------------------------- | ------------------------------ |
| `npm test`                | Run all tests (headless)       |
| `npm run test:headed`     | Run tests in headed mode       |
| `npm run test:allure`     | Run tests with Allure reporter |
| `npm run allure:generate` | Generate Allure HTML report    |
| `npm run allure:serve`    | Serve Allure report locally    |

---

## 📊 Allure Reporting

After executing:

```bash
npm run test:allure
npm run allure:serve
```

It will:

* Generate report → `allure-results/`
* Build HTML → `allure-report/`
* Open an interactive dashboard with:

  * Test pass/fail overview
  * Screenshots, videos, traces
  * Execution timeline and environment data

---

## 🔄 CI/CD Pipeline (GitHub Actions)

GitHub Actions automatically:

1. Installs Node & browsers
2. Runs Playwright tests
3. Generates Allure HTML report
4. Publishes it to **GitHub Pages** for live access

---

### 📄 `.github/workflows/playwright.yml`

```yaml
name: Playwright UI Tests with Allure Report

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

permissions:
  contents: write  # required for GitHub Pages deployment

jobs:
  test-and-deploy:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps

      - name: Run Playwright tests with Allure reporter
        run: npx playwright test --reporter=allure-playwright

      - name: Generate Allure HTML Report
        run: npx allure generate allure-results --clean -o allure-report

      - name: Upload HTML Report as artifact
        uses: actions/upload-artifact@v4
        with:
          name: allure-report
          path: allure-report/

      - name: Deploy Allure report to GitHub Pages
        if: always()  # deploy even if tests fail
        uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./allure-report
          publish_branch: gh-pages
          commit_message: "🚀 Update Allure Report - Run ${{ github.run_number }}"
```

---

## 🌐 View Live Reports

After each workflow run:

1️⃣ Go to your repo → **Settings → Pages**
2️⃣ Confirm source:

* Branch: `gh-pages`
* Folder: `/ (root)`

✅ Live report available at:
**https://<your-username>.github.io/playwright-ui-automation/**

---

## 🧠 Tips & Best Practices

| Feature                   | Recommendation                          |
| ------------------------- | --------------------------------------- |
| Multi-environment testing | Use `getEnv('qa')` or `getEnv('dev')`   |
| Secret management         | Store credentials in **GitHub Secrets** |
| Parallel execution        | Use `npx playwright test -j 4`          |
| Browser matrix            | Add multiple browsers in GitHub Action  |
| Notifications             | Add Slack/Teams step post-deployment    |
| Custom reports            | Merge Allure results from multiple runs |

---

## 🧰 Tech Stack

| Category     | Tool                    |
| ------------ | ----------------------- |
| Test Runner  | Playwright              |
| Language     | TypeScript              |
| Reporting    | Allure                  |
| CI/CD        | GitHub Actions          |
| Hosting      | GitHub Pages            |
| Architecture | Page Object Model (POM) |

---

## 🧾 Summary

✅ Framework supports:

* Browser automation
* Certificate handling
* Config-driven environment control
* File download validation
* Allure reporting (local + hosted)
* Auto-published reports on every push

💡 Simply push your code to `main`, and within minutes,
you’ll have a live test report hosted automatically on GitHub Pages.

---

## 📬 Support

If you face issues:

* Verify **GitHub Pages** is enabled in repo settings
* Ensure Actions → “Read & write permissions” are enabled
* Check workflow logs under **Actions → Playwright UI Tests**

```
