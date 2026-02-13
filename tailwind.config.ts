import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        'solcex-purple': '#E91E90',
        'solcex-purple-hover': '#D4187F',
        'solcex-cyan': '#00E5BF',
        'dark-bg': '#0b0e11',
        'dark-card': '#1a1e23',
      },
    },
  },
  plugins: [],
}
export default config
