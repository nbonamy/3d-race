// Exercise the page's real import and lifecycle without writing any stats,
// even when running a browser suite against a live local API.
export async function stubAnalytics(page) {
  await page.route('**/api/analytics.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `
      window.activity = []
      export function analytics(game) {
        if (game !== 'rainline' || window.tracked) throw Error('Invalid tracker')
        window.tracked = true
        return {
          start: options => activity.push(options),
          pause: () => activity.push('pause'),
          resume: () => activity.push('resume'),
          finish: () => activity.push('finish'),
          quit: () => activity.push('quit'),
        }
      }`,
    }),
  )
  await page.route('**/api/analytics', (route) => route.abort())
}

export const activity = (page) => page.evaluate(() => window.activity)
