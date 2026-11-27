/**
 * For local runs outside Docker: load `.env` from the API folder or the repo
 * root if one exists. Variables already set in the environment win. Docker
 * passes real environment variables and has no such file.
 */
export function loadLocalEnv(): void {
  for (const path of [".env", "../../.env"]) {
    try {
      process.loadEnvFile(path);
    } catch {
      // No file at this path: nothing to load.
    }
  }
}
