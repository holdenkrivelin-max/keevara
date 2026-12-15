/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Plain paths for every app screen. The app itself uses hash routes, so each plain path
  // redirects to the matching hash route (for example /journey/seed-maya -> /#/journey/seed-maya).
  async redirects() {
    return [
      { source: '/feed', destination: '/#/feed', permanent: false },
      { source: '/home', destination: '/#/feed', permanent: false },
      { source: '/journeys', destination: '/#/journeys', permanent: false },
      { source: '/journey', destination: '/#/journeys', permanent: false },
      { source: '/journey/:id', destination: '/#/journey/:id', permanent: false },
      { source: '/journeys/:id', destination: '/#/journey/:id', permanent: false },
      { source: '/profile/:id', destination: '/#/journey/:id', permanent: false },
      { source: '/profile', destination: '/#/me', permanent: false },
      { source: '/me', destination: '/#/me', permanent: false },
      { source: '/inbox', destination: '/#/inbox', permanent: false },
      { source: '/capture', destination: '/#/capture', permanent: false },
      { source: '/signin', destination: '/?signin=1', permanent: false },
      { source: '/login', destination: '/?signin=1', permanent: false },
      { source: '/signup', destination: '/join', permanent: false },
      { source: '/welcome', destination: '/', permanent: false },
    ]
  },
}

export default nextConfig
