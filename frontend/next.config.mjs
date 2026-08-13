/** @type {import('next').NextConfig} */
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const nextConfig = {
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    // 显式 alias：确保 tsconfig paths @/* 在 webpack 解析中生效
    config.resolve.alias['@'] = path.resolve(__dirname)
    return config
  },
}

export default nextConfig
