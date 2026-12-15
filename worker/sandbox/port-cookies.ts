import config from '../../src/shared/preview-ingress-config.json'

/**
 * The port cookie of each provider that has one. The preview relay in each
 * sandbox embeds the same list and strips every cookie in it, so no port
 * credential reaches the previewed app.
 */
export const PROVIDER_PORT_COOKIES: Readonly<typeof config.portCookies> =
  config.portCookies
