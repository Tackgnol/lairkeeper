import js from '@eslint/js';
import eslintReact from '@eslint-react/eslint-plugin';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Check whether an AST subtree contains a JSX element or fragment. */
function containsJsx(node) {
  if (!node || typeof node !== 'object') {
    return false;
  }
  if (node.type === 'JSXElement' || node.type === 'JSXFragment') {
    return true;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === 'parent') {
      continue;
    }
    if (Array.isArray(value)) {
      if (value.some((item) => containsJsx(item))) {
        return true;
      }
    } else if (value && typeof value === 'object' && typeof value.type === 'string') {
      if (containsJsx(value)) {
        return true;
      }
    }
  }
  return false;
}

/** Local STD-002 rule: enforce at most one React component declaration per file (ESLint 10 compatible). */
const stdPlugin = {
  rules: {
    'no-multi-comp': {
      meta: {
        type: 'problem',
        docs: { description: 'STD-002: Enforce one React component per file.' },
        schema: [],
      },
      create(context) {
        const components = [];
        const recordIfComponent = (node, nameNode, fnNode) => {
          if (nameNode?.name && /^[A-Z]/.test(nameNode.name) && containsJsx(fnNode.body)) {
            components.push(node);
          }
        };
        return {
          'Program > FunctionDeclaration'(node) {
            recordIfComponent(node, node.id, node);
          },
          'Program > ExportNamedDeclaration > FunctionDeclaration'(node) {
            recordIfComponent(node, node.id, node);
          },
          'Program > ExportDefaultDeclaration > FunctionDeclaration'(node) {
            recordIfComponent(node, node.id, node);
          },
          'Program > VariableDeclaration > VariableDeclarator'(node) {
            if (
              node.init &&
              (node.init.type === 'ArrowFunctionExpression' ||
                node.init.type === 'FunctionExpression')
            ) {
              recordIfComponent(node, node.id, node.init);
            }
          },
          'Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator'(node) {
            if (
              node.init &&
              (node.init.type === 'ArrowFunctionExpression' ||
                node.init.type === 'FunctionExpression')
            ) {
              recordIfComponent(node, node.id, node.init);
            }
          },
          'Program:exit'() {
            for (const extra of components.slice(1)) {
              context.report({
                node: extra,
                message: 'STD-002: Declare only one React component per file.',
              });
            }
          },
        };
      },
    },
  },
};

const webAliasPatterns = [
  {
    group: ['..', '../**'],
    message:
      'Use path aliases (@atoms, @molecules, @organisms, @templates, @pages, ~) instead of parent-relative imports.',
  },
  {
    group: ['~/components', '~/components/**'],
    message:
      'Import components via layer aliases (@atoms, @molecules, @organisms, @templates, @pages) instead of ~/components.',
  },
];

const atomLayerPatterns = [
  {
    group: [
      '**/atoms/**',
      '**/molecules/**',
      '**/organisms/**',
      '**/templates/**',
      '**/pages/**',
      '@atoms/**',
      '@molecules/**',
      '@organisms/**',
      '@templates/**',
      '@pages/**',
    ],
    message:
      'STD-003: Atoms may not import other atoms, molecules, organisms, templates, or pages.',
  },
];

const moleculeLayerPatterns = [
  {
    group: [
      '**/molecules/**',
      '**/organisms/**',
      '**/templates/**',
      '**/pages/**',
      '@molecules/**',
      '@organisms/**',
      '@templates/**',
      '@pages/**',
    ],
    message: 'STD-003: Molecules may only import atoms.',
  },
];

const organismLayerPatterns = [
  {
    group: [
      '**/organisms/**',
      '**/templates/**',
      '**/pages/**',
      '@organisms/**',
      '@templates/**',
      '@pages/**',
    ],
    message:
      'STD-003: Organisms may only import atoms and molecules (no sideways or upward imports).',
  },
];

const templateLayerPatterns = [
  {
    group: ['**/templates/**', '**/pages/**', '@templates/**', '@pages/**'],
    message: 'STD-003: Templates may only import atoms, molecules, and organisms.',
  },
];

const pageLayerPatterns = [
  {
    group: ['**/pages/**', '@pages/**'],
    message: 'STD-003: Pages may not import other pages.',
  },
];

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.react-router/**',
      '**/coverage/**',
      'wicked-ones-companion-handoff/**',
      'tools/lint-fixtures/**',
      '.cache/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.browser,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      '@eslint-react': eslintReact,
      'react-hooks': reactHooks,
      boundaries,
      std: stdPlugin,
    },
    settings: {
      'boundaries/include': ['apps/web/app/components/**/*', 'tools/lint-fixtures/components/**/*'],
      'boundaries/elements': [
        {
          type: 'atom',
          pattern: ['apps/web/app/components/atoms/*', 'tools/lint-fixtures/components/atoms/*'],
        },
        {
          type: 'molecule',
          pattern: [
            'apps/web/app/components/molecules/*',
            'tools/lint-fixtures/components/molecules/*',
          ],
        },
        {
          type: 'organism',
          pattern: [
            'apps/web/app/components/organisms/*',
            'tools/lint-fixtures/components/organisms/*',
          ],
        },
        {
          type: 'template',
          pattern: [
            'apps/web/app/components/templates/*',
            'tools/lint-fixtures/components/templates/*',
          ],
        },
        {
          type: 'page',
          pattern: ['apps/web/app/components/pages/*', 'tools/lint-fixtures/components/pages/*'],
        },
      ],
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      'std/no-multi-comp': 'error',
      '@eslint-react/no-nested-component-definitions': 'error',
      ...reactHooks.configs.flat['recommended-latest'].rules,
      'no-restricted-syntax': [
        'error',
        {
          selector: 'VariableDeclarator[init.type=/^JSX(Element|Fragment)$/]',
          message:
            'STD-002: Do not assign JSX to a variable. Extract a named component in its own file.',
        },
      ],
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            { from: { element: { type: 'atom' } }, allow: [] },
            {
              from: { element: { type: 'molecule' } },
              allow: [{ to: { element: { type: 'atom' } } }],
            },
            {
              from: { element: { type: 'organism' } },
              allow: [
                { to: { element: { type: 'atom' } } },
                { to: { element: { type: 'molecule' } } },
              ],
            },
            {
              from: { element: { type: 'template' } },
              allow: [
                { to: { element: { type: 'atom' } } },
                { to: { element: { type: 'molecule' } } },
                { to: { element: { type: 'organism' } } },
              ],
            },
            {
              from: { element: { type: 'page' } },
              allow: [
                { to: { element: { type: 'atom' } } },
                { to: { element: { type: 'molecule' } } },
                { to: { element: { type: 'organism' } } },
                { to: { element: { type: 'template' } } },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/web/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: webAliasPatterns }],
    },
  },
  {
    files: ['**/components/atoms/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: atomLayerPatterns }],
    },
  },
  {
    files: ['apps/web/app/components/atoms/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...webAliasPatterns, ...atomLayerPatterns] }],
    },
  },
  {
    files: ['**/components/molecules/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: moleculeLayerPatterns }],
    },
  },
  {
    files: ['apps/web/app/components/molecules/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [...webAliasPatterns, ...moleculeLayerPatterns] },
      ],
    },
  },
  {
    files: ['**/components/organisms/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: organismLayerPatterns }],
    },
  },
  {
    files: ['apps/web/app/components/organisms/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [...webAliasPatterns, ...organismLayerPatterns] },
      ],
    },
  },
  {
    files: ['**/components/templates/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: templateLayerPatterns }],
    },
  },
  {
    files: ['apps/web/app/components/templates/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [...webAliasPatterns, ...templateLayerPatterns] },
      ],
    },
  },
  {
    files: ['**/components/pages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: pageLayerPatterns }],
    },
  },
  {
    files: ['apps/web/app/components/pages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...webAliasPatterns, ...pageLayerPatterns] }],
    },
  }
);
