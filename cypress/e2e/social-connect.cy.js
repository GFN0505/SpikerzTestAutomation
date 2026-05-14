// =============================================================================
// Spikerz – Social Connect › YouTube OAuth Flow
// =============================================================================
// This spec validates the full user journey from the Dev UI login through
// the social-connect page to the point where Google's authentication screen
// is presented. Real Gmail credentials are intentionally never used.
// =============================================================================

describe('Social Connect – YouTube OAuth Flow', () => {
  // -------------------------------------------------------------------------
  // Suite-level setup
  // -------------------------------------------------------------------------
  beforeEach(() => {
    // Authenticate with the Dev UI via HTTP Basic Auth (credentials come from
    // Cypress env vars, not hardcoded values — see .env.example).
    cy.loginToDevUi()
  })

  // -------------------------------------------------------------------------
  // Step 1 – Application loads after Basic Auth
  // -------------------------------------------------------------------------
  it('loads the Dev UI application after successful Basic Auth', () => {
    cy.url().should(
      'include',
      'demo.spikerz.com',
      'Base URL should be the Spikerz demo domain after auth'
    )
    cy.get('body').should('be.visible')
    cy.log('✔ Application loaded successfully after Basic Auth')
  })

  // -------------------------------------------------------------------------
  // Step 2 – Social Connect page renders the YouTube option
  // -------------------------------------------------------------------------
  it('displays the YouTube option on the Social Connect page', () => {
    cy.navigateToSocialConnect()

    // Confirm the social connect page is active
    cy.url().should('include', '/social-connect', 'URL should reflect the social-connect route')

    // Locate the YouTube card/button using a case-insensitive text match,
    // which is robust even when stable data-testid attributes are absent.
    cy.contains(/youtube/i, { timeout: 10000 })
      .should('be.visible', 'The YouTube card or button must be visible on the page')

    cy.log('✔ Social Connect page loaded and YouTube option is visible')
  })

  // -------------------------------------------------------------------------
  // Step 3 – Clicking YouTube initiates the Google OAuth authentication flow
  // -------------------------------------------------------------------------
  it('initiates Google OAuth when the YouTube option is clicked', () => {
    cy.navigateToSocialConnect()

    cy.url().should('include', '/social-connect')

    // --- Intercept popup-based OAuth ---
    // Many social-connect platforms open the provider's OAuth consent screen
    // in a new popup window rather than redirecting the current tab. We stub
    // window.open so we can inspect the URL without actually opening the popup,
    // keeping the test hermetic and avoiding real OAuth interaction.
    cy.window().then((win) => {
      cy.stub(win, 'open').as('oauthPopup')
    })

    // Click the YouTube option (text-based selector is the most resilient when
    // stable data-* attributes are unavailable on a third-party UI).
    cy.contains(/youtube/i, { timeout: 10000 })
      .should('be.visible', 'YouTube option must be visible before clicking')
      .click()

    cy.log('✔ YouTube option clicked — waiting for OAuth flow to begin')

    // --- Assert Google authentication was reached ---
    // We check both the popup case (window.open was called) and the same-tab
    // redirect case (the page URL changed to a Google domain).
    cy.get('@oauthPopup').then((stub) => {
      if (stub.callCount > 0) {
        // ── Popup-based OAuth path ──────────────────────────────────────────
        // The platform opened a new window for Google's consent screen.
        // Assert the URL passed to window.open belongs to Google auth.
        const oauthUrl = stub.args[0][0]
        cy.log(`OAuth popup URL captured: ${oauthUrl}`)

        expect(oauthUrl, 'OAuth popup should point to Google authentication').to.match(
          /accounts\.google\.com|google\.com\/o\/oauth2/i
        )
      } else {
        // ── Same-tab redirect path ──────────────────────────────────────────
        // The platform redirected the current tab to Google's login page.
        // Use cy.origin() to make cross-origin assertions safely in Cypress 12+.
        cy.url({ timeout: 15000 }).then((currentUrl) => {
          if (/accounts\.google\.com|google\.com/i.test(currentUrl)) {
            // Successfully redirected to Google — make cross-origin assertions
            cy.origin('https://accounts.google.com', () => {
              cy.url().should(
                'match',
                /accounts\.google\.com/i,
                'Expected redirect to Google authentication domain'
              )
              // Assert at least one of the well-known Google sign-in landmarks is present
              cy.get('body').should(($body) => {
                const text = $body.text()
                const hasSignIn =
                  /sign in/i.test(text) ||
                  /email or phone/i.test(text) ||
                  /use your google account/i.test(text) ||
                  /choose an account/i.test(text)

                expect(
                  hasSignIn,
                  'Google login page should show "Sign in", "Email or phone", ' +
                  '"Use your Google Account", or "Choose an account"'
                ).to.be.true
              })
            })
          } else {
            // Neither a popup was opened nor did the URL change to Google.
            // Fail the test with a descriptive message.
            expect(
              currentUrl,
              'Expected the page to redirect to Google authentication after clicking YouTube'
            ).to.match(/accounts\.google\.com|google\.com/i)
          }
        })
      }
    })

    cy.log('✔ Google authentication flow successfully initiated')
  })
})

// =============================================================================
// BONUS – Security: Invalid / Missing Credentials Handling
// =============================================================================
// These tests verify that the application rejects unauthenticated or
// incorrectly authenticated requests gracefully. No real secrets are used.
// =============================================================================

describe('Security – Invalid Credential Handling', () => {
  it('returns HTTP 401 when Basic Auth credentials are missing', () => {
    // Issue a direct HTTP request without any credentials.
    // Cypress will not follow browser-level auth challenges here, which lets
    // us verify that the server correctly rejects unauthenticated requests.
    cy.request({
      url: 'https://demo.spikerz.com/',
      failOnStatusCode: false,
    }).then((response) => {
      // The server must respond with 401 Unauthorized (not 200) when no
      // credentials are supplied, confirming that Basic Auth is enforced.
      expect(
        response.status,
        'Server should respond with 401 when no credentials are provided'
      ).to.equal(401)
    })
  })

  it('returns HTTP 401 when incorrect Basic Auth credentials are supplied', () => {
    cy.request({
      url: 'https://demo.spikerz.com/',
      failOnStatusCode: false,
      auth: {
        // Deliberately wrong — these are placeholder values, not real secrets
        username: 'invalid_user',
        password: 'wrong_password_placeholder',
      },
    }).then((response) => {
      expect(
        response.status,
        'Server should respond with 401 when wrong credentials are provided'
      ).to.equal(401)
    })
  })

  it('does not expose credentials in the URL or page source', () => {
    // Confirm that visiting with auth does NOT embed credentials in the URL
    cy.loginToDevUi()

    cy.url().then((url) => {
      expect(url, 'Credentials must not appear in the browser URL').not.to.match(
        /[:@].*[:@]/
      )
    })

    // Confirm the page source does not echo back the Authorization header value
    cy.get('body').invoke('text').then((bodyText) => {
      expect(
        bodyText,
        'Page body must not contain raw Basic Auth credentials'
      ).not.to.match(/SmipMe|basic.*auth/i)
    })
  })
})
