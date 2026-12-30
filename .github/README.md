# CI/CD & GitHub Actions Configuration

All GitHub Actions workflows in `.github/workflows/` are **100% configuration-driven**—no settings are hardcoded in workflow YAML. Every value is read from **GitHub Repository Variables** (`${{ vars.* }}`).

---

## 📋 Workflows Overview

| Workflow                          | File                    | Triggers                                          | Purpose                                                                                                               |
| :-------------------------------- | :---------------------- | :------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------- |
| **PR Validation & Code Coverage** | `pr-validation.yml`     | PR to `main`, manual                              | Checks formatting, builds app, runs unit tests with coverage, enforces minimum threshold, and uploads coverage report |
| **Security & Compliance**         | `security.yml`          | PR to `main`, push to `main`, weekly cron, manual | Runs Gitleaks secret scanning, `npm audit` CVE check, and CodeQL SAST analysis                                        |
| **E2E Tests (Playwright)**        | `e2e.yml`               | PR to `main`, manual                              | Installs Playwright browsers, runs E2E smoke tests, and uploads Playwright reports and results                        |
| **Periodic Library Update**       | `dependency-update.yml` | Weekly cron, manual                               | Upgrades npm dependencies via `npm update`, verifies formatting/tests/build, and opens an automated PR                |
| **Release Drafter**               | `release-drafter.yml`   | PR, push to `main`, manual                        | Auto-labels PRs and maintains a Draft GitHub Release with categorized changelog notes                                 |

---

## ⚙️ Required GitHub Repository Variables

Add these under **GitHub Repository → Settings → Secrets and variables → Actions → Variables** (**Repository variables** tab).

### 1. Shared (Node.js & Runner)

| Variable       | Value           | Used By       |
| :------------- | :-------------- | :------------ |
| `RUNNER_OS`    | `ubuntu-latest` | All workflows |
| `NODE_VERSION` | `22`            | All workflows |

### 2. PR Validation & Coverage (`pr-validation.yml`)

| Variable                  | Value                                                          | Description                                                          |
| :------------------------ | :------------------------------------------------------------- | :------------------------------------------------------------------- |
| `COVERAGE_SUMMARY_FILE`   | `./coverage/school-management-system-ui/coverage-summary.json` | Path to JSON coverage summary                                        |
| `COVERAGE_REPORT_DIR`     | `./coverage/school-management-system-ui`                       | Directory containing coverage reports                                |
| `COVERAGE_THRESHOLD`      | `90.0`                                                         | Minimum required line coverage percentage                            |
| `COVERAGE_ARTIFACT_NAME`  | `ui-code-coverage-report`                                      | Uploaded workflow artifact name                                      |
| `ARTIFACT_RETENTION_DAYS` | `14`                                                           | Artifact retention period (days) for coverage and Playwright reports |

### 3. Security & Compliance (`security.yml`)

| Variable           | Value                             | Description                                                                            |
| :----------------- | :-------------------------------- | :------------------------------------------------------------------------------------- |
| `NPM_AUDIT_LEVEL`  | `high`                            | Minimum severity level for `npm audit` failure (`low`, `moderate`, `high`, `critical`) |
| `CODEQL_LANGUAGES` | `javascript-typescript`           | CodeQL target language(s)                                                              |
| `CODEQL_CATEGORY`  | `/language:javascript-typescript` | CodeQL SARIF analysis category                                                         |

### 4. E2E Tests (`e2e.yml`)

| Variable                            | Value                     | Description                                         |
| :---------------------------------- | :------------------------ | :-------------------------------------------------- |
| `E2E_TIMEOUT_MINUTES`               | `15`                      | Job timeout in minutes                              |
| `PLAYWRIGHT_BROWSERS`               | `chromium`                | Playwright browser(s) to install                    |
| `PLAYWRIGHT_REPORT_DIR`             | `playwright-report/`      | Playwright HTML report directory                    |
| `PLAYWRIGHT_REPORT_ARTIFACT_NAME`   | `playwright-report`       | Uploaded Playwright report artifact name            |
| `PLAYWRIGHT_RESULTS_DIR`            | `test-results/`           | Playwright test results directory                   |
| `PLAYWRIGHT_RESULTS_ARTIFACT_NAME`  | `playwright-test-results` | Uploaded test results artifact name                 |
| `PLAYWRIGHT_RESULTS_RETENTION_DAYS` | `7`                       | Retention period (days) for Playwright test results |

### 5. Periodic Library Update (`dependency-update.yml`)

| Variable                           | Value                                           | Description                                        |
| :--------------------------------- | :---------------------------------------------- | :------------------------------------------------- |
| `DEPENDENCY_UPDATE_BRANCH`         | `chore/update-npm-dependencies`                 | Branch name for automated dependency update PRs    |
| `DEPENDENCY_UPDATE_COMMIT_MESSAGE` | `chore(deps): periodic npm dependencies update` | Commit message for automated dependency update PRs |
| `DEPENDENCY_UPDATE_TITLE`          | `chore(deps): periodic npm dependencies update` | PR title for automated dependency update PRs       |

### 6. Release Drafter (`release-drafter.yml`)

| Variable                 | Value                 | Description                       |
| :----------------------- | :-------------------- | :-------------------------------- |
| `RELEASE_DRAFTER_CONFIG` | `release-drafter.yml` | Config filename inside `.github/` |

---

## 🚀 Quick CLI Setup

To provision all 21 Repository Variables via GitHub CLI (`gh`):

```bash
gh variable set RUNNER_OS --body "ubuntu-latest"
gh variable set NODE_VERSION --body "22"
gh variable set COVERAGE_SUMMARY_FILE --body "./coverage/school-management-system-ui/coverage-summary.json"
gh variable set COVERAGE_REPORT_DIR --body "./coverage/school-management-system-ui"
gh variable set COVERAGE_THRESHOLD --body "90.0"
gh variable set COVERAGE_ARTIFACT_NAME --body "ui-code-coverage-report"
gh variable set ARTIFACT_RETENTION_DAYS --body "14"
gh variable set NPM_AUDIT_LEVEL --body "high"
gh variable set CODEQL_LANGUAGES --body "javascript-typescript"
gh variable set CODEQL_CATEGORY --body "/language:javascript-typescript"
gh variable set E2E_TIMEOUT_MINUTES --body "15"
gh variable set PLAYWRIGHT_BROWSERS --body "chromium"
gh variable set PLAYWRIGHT_REPORT_DIR --body "playwright-report/"
gh variable set PLAYWRIGHT_REPORT_ARTIFACT_NAME --body "playwright-report"
gh variable set PLAYWRIGHT_RESULTS_DIR --body "test-results/"
gh variable set PLAYWRIGHT_RESULTS_ARTIFACT_NAME --body "playwright-test-results"
gh variable set PLAYWRIGHT_RESULTS_RETENTION_DAYS --body "7"
gh variable set DEPENDENCY_UPDATE_BRANCH --body "chore/update-npm-dependencies"
gh variable set DEPENDENCY_UPDATE_COMMIT_MESSAGE --body "chore(deps): periodic npm dependencies update"
gh variable set DEPENDENCY_UPDATE_TITLE --body "chore(deps): periodic npm dependencies update"
gh variable set RELEASE_DRAFTER_CONFIG --body "release-drafter.yml"
```
