# Spikerz Social Connect – Cypress Automation

End-to-end test suite that validates the login and YouTube social-connect workflow on the Spikerz Dev UI.

---

## Project Overview

This project automates the following user journey:

1. Authenticate against the Dev UI via HTTP Basic Auth.
2. Navigate to the `/social-connect/` route.
3. Locate and click the YouTube option.
4. Confirm that Google's OAuth authentication screen is reached.

Real Google/Gmail credentials are intentionally excluded. The suite asserts that the Google login page is _presented_ without completing the OAuth handshake.

---

## Tools Used

| Tool | Purpose |
|---|---|
| [Cypress 13](https://www.cypress.io/) | End-to-end test runner |
| [dotenv](https://github.com/motdotla/dotenv) | Load `.env` credentials into `process.env` at runtime |
| Node.js / npm | Runtime and package management |

---

## Folder Structure

```
SpikerzTestAutomation/
├── cypress/
│   ├── e2e/
│   │   └── social-connect.cy.js   # Main spec + bonus security tests
│   ├── support/
│   │   ├── commands.js            # Custom Cypress commands
│   │   └── e2e.js                 # Global support file (auto-loaded)
│   ├── fixtures/                  # Static test data (empty by default)
│   └── downloads/                 # Cypress download target (gitignored)
├── .env.example                   # Credential template — safe to commit
├── .gitignore
├── cypress.config.js              # Cypress configuration
├── package.json
└── README.md
```

---

## Setup Instructions

### 1. Clone the repository

```bash
git clone <repository-url>
cd SpikerzTestAutomation
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create your `.env` file

```bash
cp .env.example .env
```

### 4. Add your Dev UI credentials to `.env`

Open `.env` and replace the placeholder values with your actual Dev UI credentials:

```
DEV_USERNAME=your_username
DEV_PASSWORD=your_password
```

> The `.env` file is listed in `.gitignore` and will never be committed.

---

## Running the Tests

### Open Cypress Test Runner (interactive / headed mode)

```bash
npm run cy:open
```

Select **E2E Testing**, choose a browser, then click `social-connect.cy.js`.

### Run headlessly (CI / terminal)

```bash
npm run cy:run
```

or equivalently:

```bash
npm test
```

Cypress will record a video to `cypress/videos/` and save screenshots of any failures to `cypress/screenshots/`.

---

## Automation Flow Explained

```
cy.loginToDevUi()
  └─ cy.visit('/', { auth: { username, password } })
       └─ Bypasses the browser Basic Auth dialog via an
          Authorization: Basic <base64> request header

cy.navigateToSocialConnect()
  └─ cy.visit('/social-connect/', { auth })
       └─ Asserts URL contains '/social-connect'

cy.contains(/youtube/i).click()
  └─ Clicks the YouTube card/button (text-based selector)

window.open stub OR cy.origin()
  └─ Popup path: asserts window.open was called with
     a URL matching accounts.google.com or google.com/o/oauth2
  └─ Redirect path: asserts page URL changed to
     accounts.google.com and login text is visible
```

### Bonus Security Tests

A second `describe` block verifies:

- HTTP 401 is returned when no credentials are sent.
- HTTP 401 is returned when wrong credentials are sent.
- Credentials never appear in the URL or rendered page source.

---

## Architectural Choices

**Custom commands over inline repetition**  
`cy.loginToDevUi()` and `cy.navigateToSocialConnect()` encapsulate the auth-aware `cy.visit()` call. If the credentials or URL ever change, there is a single place to update.

**Environment variables, never hardcoded values**  
Credentials are read exclusively via `Cypress.env('DEV_USERNAME')` and `Cypress.env('DEV_PASSWORD')`. The config maps these from a `.env` file via `dotenv`, keeping secrets out of source files entirely.

**Popup stub + same-tab redirect fallback**  
OAuth flows on social-connect dashboards vary by provider and implementation. Stubbing `window.open` captures popup-based flows while the `cy.origin()` + URL-check branch handles same-tab redirects. Both paths assert the same end condition: Google authentication was reached.

**`chromeWebSecurity: false`**  
Disabled to allow Cypress to follow cross-origin OAuth redirects without throwing a security error. This is a standard Cypress configuration for testing OAuth workflows and is safe within a controlled test environment.

**Text-based selectors**  
`cy.contains(/youtube/i)` is used where stable `data-testid` attributes may not exist on the third-party UI. It is readable, resilient to minor DOM restructuring, and self-documenting.

---

## Security Considerations

- **Credentials are never committed.** Only `.env.example` (with placeholder values) exists in the repository. The actual `.env` file is in `.gitignore`.
- **Secrets are isolated to environment variables.** Test files read from `Cypress.env()` only; no secret is embedded in any `.js` or `.json` file.
- **Google credentials are intentionally absent.** The automation flow stops at the Google login page. No Gmail username, password, or OAuth token is used, stored, or logged anywhere in this project.
- **CI/CD integration:** In a CI pipeline (GitHub Actions, CircleCI, etc.), set `CYPRESS_DEV_USERNAME` and `CYPRESS_DEV_PASSWORD` as repository secrets. Cypress automatically reads environment variables prefixed with `CYPRESS_` without any code changes.

---

## Video Demonstration

To record a demonstration video:

1. Ensure your `.env` is populated.
2. Run the suite headfully so the browser is visible:

```bash
npm run cy:run -- --headed --browser chrome
```

3. Or record with the Cypress runner open:

```bash
npm run cy:open
```

Cypress automatically saves a video of every headless run to `cypress/videos/social-connect.cy.js.mp4`.

Upload the video to Google Drive, Loom, or as an unlisted YouTube video and include the link in your submission.

---

## Known Limitation

**Google login is intentionally not completed.**  
Real Gmail credentials must not be automated, committed to version control, or passed to any third-party tool. This suite asserts that the Google authentication screen _appears_ (correct URL domain, visible sign-in text) and then stops. Completing the OAuth flow would require either a dedicated test Google account managed through a secrets manager or a mocked OAuth endpoint — both of which are out of scope for this assessment.
