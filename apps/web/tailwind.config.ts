import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        linear: {
          primary: '#5e6ad2',
          'primary-hover': '#828fff',
          'primary-focus': '#5e69d1',
          ink: '#f7f8f8',
          'ink-muted': '#d0d6e0',
          'ink-subtle': '#8a8f98',
          'ink-tertiary': '#62666d',
          canvas: '#010102',
          'surface-1': '#0f1011',
          'surface-2': '#141516',
          'surface-3': '#18191a',
          'surface-4': '#191a1b',
          hairline: '#23252a',
          'hairline-strong': '#34343a',
          'hairline-tertiary': '#3e3e44',
          'semantic-success': '#27a644',
          'semantic-warning': '#f59e0b',
          'semantic-danger': '#eb5757',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Display',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SF Mono',
          'Menlo',
          'monospace',
        ],
      },
      letterSpacing: {
        'display-xl': '-3.0px',
        'display-lg': '-1.8px',
        'display-md': '-1.0px',
        headline: '-0.6px',
        'card-title': '-0.4px',
        subhead: '-0.2px',
        'body-lg': '-0.1px',
        body: '-0.05px',
      },
      borderRadius: {
        xs: '4px',
        sm: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        xxl: '24px',
      },
    },
  },
  plugins: [],
};

export default config;
