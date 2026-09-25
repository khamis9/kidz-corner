import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import readline from "node:readline";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hashPassword } from "../src/lib/auth/password";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(projectRoot, ".env");
const MIN_PASSWORD_LENGTH = 10;

const CTRL_C = String.fromCharCode(3);
const BACKSPACE = String.fromCharCode(127);

// Piped (non-TTY) stdin can only reliably be asked ONE readline "question":
// once the underlying stream hits EOF (which happens almost immediately
// after a pipe like `echo pw | npm run admin:setup` writes its data),
// Node's readline interface stops servicing any *subsequent* .question()
// call, even though more buffered lines exist. So instead we drain all of
// stdin up front via async iteration (which correctly yields every line
// up to EOF) and hand prompts their answers from that pre-read queue.
let nonTtyLines: string[] | null = null;
async function loadNonTtyLines(): Promise<string[]> {
  if (nonTtyLines) return nonTtyLines;
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  const lines: string[] = [];
  for await (const line of rl) {
    lines.push(line);
  }
  rl.close();
  nonTtyLines = lines;
  return lines;
}
let nonTtyLineIndex = 0;

/**
 * Reads one line of input with the terminal echo masked as "*". Falls back
 * to a plain (unmasked) line read when stdin isn't a real TTY — e.g. when
 * a password is piped in for scripted/non-interactive use — since there's
 * no terminal echo to mask in that case anyway.
 */
async function promptHidden(promptText: string): Promise<string> {
  if (!process.stdin.isTTY) {
    process.stdout.write(promptText);
    const lines = await loadNonTtyLines();
    const line = lines[nonTtyLineIndex] ?? "";
    nonTtyLineIndex += 1;
    process.stdout.write("(hidden)\n");
    return line;
  }

  return new Promise((resolve) => {
    process.stdout.write(promptText);
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let input = "";
    const onData = (chunk: string) => {
      const char = chunk.toString();

      if (char === "\n" || char === "\r") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(input);
        return;
      }

      if (char === CTRL_C) {
        process.stdout.write("\n");
        process.exit(130);
      }

      if (char === BACKSPACE || char === "\b") {
        if (input.length > 0) {
          input = input.slice(0, -1);
          process.stdout.write("\b \b");
        }
        return;
      }

      input += char;
      process.stdout.write("*");
    };
    stdin.on("data", onData);
  });
}

async function readExistingEnvLines(): Promise<string[]> {
  try {
    const content = await fs.readFile(envPath, "utf-8");
    return content.split(/\r?\n/);
  } catch {
    return [];
  }
}

function upsertEnvVar(lines: string[], key: string, value: string): string[] {
  const pattern = new RegExp(`^${key}=`);
  const index = lines.findIndex((line) => pattern.test(line));
  const newLine = `${key}=${value}`;
  if (index === -1) {
    return [...lines.filter((line) => line.trim() !== ""), newLine];
  }
  const updated = [...lines];
  updated[index] = newLine;
  return updated;
}

async function main() {
  console.log("Kidz Corner admin setup");
  console.log("This sets (or replaces) the admin password for /admin. Nothing is printed back.\n");

  let password: string | null = null;
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const candidate = await promptHidden(`Enter a new admin password (min ${MIN_PASSWORD_LENGTH} chars): `);
    if (candidate.length < MIN_PASSWORD_LENGTH) {
      console.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters. Try again.\n`);
      if (!process.stdin.isTTY) process.exit(1);
      continue;
    }
    const confirmation = await promptHidden("Confirm password: ");
    if (confirmation !== candidate) {
      console.error("Passwords didn't match. Try again.\n");
      if (!process.stdin.isTTY) process.exit(1);
      continue;
    }
    password = candidate;
    break;
  }

  if (password === null) {
    console.error("Too many attempts. Run `npm run admin:setup` again.");
    process.exit(1);
  }

  const passwordHash = hashPassword(password);
  const sessionSecret = randomBytes(32).toString("hex");

  let lines = await readExistingEnvLines();
  lines = upsertEnvVar(lines, "ADMIN_PASSWORD_HASH", passwordHash);
  lines = upsertEnvVar(lines, "SESSION_SECRET", sessionSecret);

  const content = lines.filter((line) => line.trim() !== "").join("\n");
  await fs.writeFile(envPath, `${content}\n`, "utf-8");

  console.log(`\nDone. ADMIN_PASSWORD_HASH and SESSION_SECRET were written to ${path.relative(projectRoot, envPath)}.`);
  console.log("Restart the dev server (if running) so it picks up the new .env.");

  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
