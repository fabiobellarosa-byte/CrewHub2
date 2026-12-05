import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**', 'node_modules/**', 'crewhub-project/**', 'DRAFT_firestore.rules', 'src/**', '*.js', '*.ts'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
