// ---------------------------------------------------------------------------
// Custom Commands
// ---------------------------------------------------------------------------

// Stub third-party requests that commonly block the browser `load` event.
// Analytics, error-monitoring, and CDN fonts often hang indefinitely in a
// test environment, preventing `load` from ever firing.
function stubSlowThirdParties() {
  const blocked = [
    '**/google-analytics.com/**',
    '**/googletagmanager.com/**',
    '**/hotjar.com/**',
    '**/intercom.io/**',
    '**/segment.io/**',
    '**/mixpanel.com/**',
    '**/sentry.io/**',
    '**/clarity.ms/**',
    '**/doubleclick.net/**',
    '**/facebook.com/tr/**',
    '**/*.woff',
    '**/*.woff2',
  ]
  blocked.forEach((pattern) =>
    cy.intercept(pattern, { statusCode: 200, body: '' })
  )
}

Cypress.Commands.add('loginToDevUi', () => {
  const username = Cypress.env('DEV_USERNAME')
  const password = Cypress.env('DEV_PASSWORD')

  if (!username || !password) {
    throw new Error(
      'DEV_USERNAME and DEV_PASSWORD must be set as Cypress environment variables. ' +
      'Copy .env.example to .env and fill in the values.'
    )
  }

  stubSlowThirdParties()

  cy.visit('/', {
    auth: { username, password },
    failOnStatusCode: false,
    timeout: 90000,
  })

  cy.get('body', { timeout: 20000 }).should('be.visible')
})

/**
 * Navigates to the Social Connect page with Basic Auth credentials.
 * Re-sends credentials because some servers challenge on every navigation.
 *
 * Usage: cy.navigateToSocialConnect()
 */
Cypress.Commands.add('navigateToSocialConnect', () => {
  const username = Cypress.env('DEV_USERNAME')
  const password = Cypress.env('DEV_PASSWORD')

  stubSlowThirdParties()

  cy.visit('/social-connect/', {
    auth: { username, password },
    failOnStatusCode: false,
    timeout: 90000,
  })

  cy.url().should('include', '/social-connect')
  cy.get('body', { timeout: 20000 }).should('be.visible')
})
