// Runs *.integration.test.ts against a real (disposable) Supabase stack; no client mocks.
module.exports = {
  testEnvironment: "node",
  transform: { "^.+\\.(t|j)sx?$": "babel-jest" },
  moduleFileExtensions: ["ts", "tsx", "js", "jsx"],
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },
  testMatch: ["<rootDir>/src/**/*.integration.test.ts"],
};
