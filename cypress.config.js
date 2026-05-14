const { defineConfig } = require('cypress')

// Load .env into process.env so credentials never live in source files
require('dotenv').config()

module.exports = defineConfig({
  e2e: {
    baseUrl: 'https://demo.spikerz.com',

    // Allow Cypress to follow cross-origin redirects (required for OAuth flows)
    chromeWebSecurity: false,

    viewportWidth: 1280,
    viewportHeight: 720,
    video: true,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 10000,
    // SPAs often have third-party resources (analytics, fonts) that load slowly;
    // 90s gives enough headroom without masking genuine failures.
    pageLoadTimeout: 90000,

    setupNodeEvents(on, config) {
      // Prefer values from the .env file; fall back to whatever was already in config.env
      config.env.DEV_USERNAME = process.env.DEV_USERNAME ?? config.env.DEV_USERNAME
      config.env.DEV_PASSWORD = process.env.DEV_PASSWORD ?? config.env.DEV_PASSWORD
      return config
    },
  },

  // Defaults — overridden at runtime by setupNodeEvents above
  env: {
    DEV_USERNAME: '',
    DEV_PASSWORD: '',
  },
})
