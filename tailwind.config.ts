import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        'solcex-purple': '#6842FF',
        'solcex-purple-hover': '#5A38E0',
        'dark-bg': '#0b0e11',
        'dark-card': '#1a1e23',
      },
    },
  },
  plugins: [],
}
export default config
