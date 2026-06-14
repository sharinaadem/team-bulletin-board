import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    // Required for server actions if you add them later
    serverComponentsExternalPackages: [],
  },
}

export default nextConfig
