// Extends app.json with values that must come from the BUILD environment, not from the repo.
//
// STRAVA_CLIENT_SECRET is the only confidential value in PRSET. It is read here at build time
// (locally from .env, on EAS from a secret env var) and embedded in the binary as
// `Constants.expoConfig.extra.stravaClientSecret`. See docs/ARCHITECTURE.md §6 for the trade-off.

module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...(config.extra ?? {}),
    stravaClientSecret: process.env.STRAVA_CLIENT_SECRET ?? '',
  },
});
