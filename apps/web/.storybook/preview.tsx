import type { Preview } from '@storybook/react-vite'
import '../src/index.css'
const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'المظهر',
      toolbar: { icon: 'paintbrush', items: ['light', 'dark'], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, context) => {
      document.documentElement.dataset.theme = context.globals.theme
      document.documentElement.dir = 'rtl'
      document.documentElement.lang = 'ar'
      return (
        <div
          dir="rtl"
          style={{
            background: 'var(--backdrop)',
            color: 'var(--ink)',
            padding: 24,
            display: 'grid',
            gap: 16,
            fontFamily: 'var(--font)',
          }}
        >
          <Story />
        </div>
      )
    },
  ],
}
export default preview
