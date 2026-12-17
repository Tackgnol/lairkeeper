import babel, { defineRolldownBabelPreset } from '@rolldown/plugin-babel';
import { reactRouter } from '@react-router/dev/vite';
import { defineConfig } from 'vite';

const reactCompilerPreset = defineRolldownBabelPreset({
  preset: () => ({ plugins: ['babel-plugin-react-compiler'] }),
  rolldown: {
    filter: {
      id: {
        include: [/[/\\]app[/\\].*\.(?:ts|tsx)(?:\?|$)/],
        exclude: [/node_modules/],
      },
      moduleType: ['tsx', 'ts'],
    },
    optimizeDeps: {
      include: ['react/compiler-runtime'],
    },
  },
});

export default defineConfig({
  plugins: [reactRouter(), babel({ presets: [reactCompilerPreset] })],
  resolve: {
    tsconfigPaths: true,
  },
  optimizeDeps: {
    exclude: ['@wo/grimoire'],
  },
  ssr: {
    noExternal: ['@heroicons/react', '@wo/grimoire'],
  },
});
