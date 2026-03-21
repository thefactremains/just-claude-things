import { execFile } from "node:child_process";

/**
 * Escape a string for safe interpolation inside a JXA double-quoted string literal.
 */
export function escapeJS(str: string): string {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r");
}

/**
 * Run a JXA (JavaScript for Automation) script via osascript and return stdout.
 * Translates common AppleScript error codes into actionable messages.
 */
export function runJXA(script: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      "osascript",
      ["-l", "JavaScript", "-e", script],
      { timeout: 30_000 },
      (error, stdout, stderr) => {
        if (error) {
          const msg = stderr || error.message;
          if (msg.includes("(-1728)") || msg.includes("Can't get")) {
            reject(new Error("Item not found in Things 3. Verify the ID is correct."));
          } else if (msg.includes("not running") || msg.includes("(-600)")) {
            reject(new Error("Things 3 is not running. Please open Things 3 and try again."));
          } else if (msg.includes("(-1743)")) {
            reject(new Error("Things 3 denied the automation request. Grant permission in System Settings > Privacy & Security > Automation."));
          } else {
            reject(new Error(`Things 3 AppleScript error: ${msg.trim()}`));
          }
          return;
        }
        resolve(stdout.trim());
      }
    );
  });
}
