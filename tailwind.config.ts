import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'monospace'],
      },
      colors: {
        // Neutral slate base
        surface: {
          DEFAULT: '#0f1117',
          raised: '#181c27',
          border: '#252a38',
        },
        // Accent: a cool indigo — distinctive but not garish
        accent: {
          DEFAULT: '#6366f1',
          hover: '#818cf8',
          muted: '#6366f120',
        },
        // Semantic status colours
        status: {
          draft: '#94a3b8',
          published: '#34d399',
          archived: '#f59e0b',
        },
        // Role badge colours
        role: {
          admin: '#f43f5e',
          writer: '#6366f1',
          reader: '#64748b',
        },
      },
    },
  },
  plugins: [],
}

export default config
