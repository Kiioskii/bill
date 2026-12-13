import type { Config } from '@jest/types';

const config: Config.InitialOptions = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  // Importy w kodzie używają aliasu `src/...` (baseUrl w tsconfig) – jest musi go znać
  modulePaths: ['<rootDir>'],
  testRegex: '.*\\.spec\\.ts$',
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  moduleNameMapper: {
    // file-type v21 jest wyłącznie ESM; w testach jednostkowych wystarcza zaślepka
    '^file-type$': '<rootDir>/test/mocks/file-type.ts',
  },
  collectCoverageFrom: ['src/**/*.(t|j)s'],
  coverageDirectory: './coverage',
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/jest.setup.ts'],
};

export default config;
