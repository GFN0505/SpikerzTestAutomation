// ---------------------------------------------------------------------------
// Global support file — loaded before every spec automatically
// ---------------------------------------------------------------------------

// Register all custom commands defined in commands.js
import './commands'

// Suppress Cypress errors caused by the application firing uncaught exceptions
// that are unrelated to our test assertions (e.g. third-party analytics).
Cypress.on('uncaught:exception', (err) => {
  // Return false to prevent the error from failing the test when it is not
  // something our automation is responsible for.
  const ignoredPatterns = [
    /ResizeObserver loop/i,
    /Non-Error promise rejection/i,
    /Load failed/i,
  ]
  if (ignoredPatterns.some((pattern) => pattern.test(err.message))) {
    return false
  }
  // Let other exceptions bubble up and fail the test normally
  return true
})
