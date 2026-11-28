import { defineConfig } from 'eslint/config';
import next from 'eslint-config-next';
import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default defineConfig([
  {
    ignores: ['.next/**', '.next-dev/**', '.open-next/**', 'public/**'],
  },
  {
    extends: [...next],
    rules: {
      // React Compiler advisory rules; this codebase is not compiled with React
      // Compiler. See AGENTS.md section 10 (known debt) before re-enabling.
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/immutability': 'off',
    },
  },
  firebaseRulesPlugin.configs['flat/recommended'],
]);
