import type { NextConfig } from 'next'
// Static export: the site can be hosted anywhere. Relative assets let it live in a sub-folder too.
const config: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  assetPrefix: process.env.RELATIVE_ASSETS ? '.' : undefined,
}
export default config
