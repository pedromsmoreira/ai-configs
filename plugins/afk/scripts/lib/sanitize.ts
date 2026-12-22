import path from "node:path";
import { AFK_LOGS_DIR_REL } from "./afk-config.js";
import type { ProofOfWorkBundle } from "./types.js";
import { toPosixPath } from "./platform.js";

const TOKEN_PATTERNS: RegExp[] = [
  /\bghp_[A-Za-z0-9_]{20,}\b/g,
  /\bgho_[A-Za-z0-9_]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  /\bsk-[A-Za-z0-9]{20,}\b/g,
  /\bBearer\s+[A-Za-z0-9._\-+/=]{8,}\b/gi,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
  /Authorization:\s*[^\s]+/gi,
];

const SENSITIVE_FLAG =
  /^--(?:api[-_]?key|token|secret|password|auth|authorization)$/i;

/** Redact common secret/token patterns in text destined for logs or GitHub. */
export function redactSecrets(text: string): string {
  let out = text;
  for (const re of TOKEN_PATTERNS) {
    out = out.replace(re, "[REDACTED]");
  }
  return out;
}

/** Redact sensitive CLI flag values and omit prompt-like tail args when requested. */
export function redactArgv(args: string[], options?: { omitLastArg?: boolean }): string[] {
  const list = options?.omitLastArg && args.length > 0 ? args.slice(0, -1) : [...args];
  if (options?.omitLastArg && args.length > 0) {
    list.push("[prompt omitted]");
  }
  const out: string[] = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i]!;
    const prev = list[i - 1];
    if (prev !== undefined && SENSITIVE_FLAG.test(prev)) {
      out.push("[REDACTED]");
      continue;
    }
    if (SENSITIVE_FLAG.test(a) && i + 1 < list.length && list[i + 1] !== "[prompt omitted]") {
      out.push(a);
      out.push("[REDACTED]");
      i++;
      continue;
    }
    out.push(redactSecrets(a));
  }
  return out;
}

export function formatRedactedSpawnLog(command: string, args: string[]): string {
  const redactedArgs = redactArgv(args, { omitLastArg: true });
  return redactSecrets(`${command} ${redactedArgs.join(" ")}`.trim());
}

export function isAbsoluteLocalPath(p: string): boolean {
  if (!p || p.startsWith("http://") || p.startsWith("https://")) return false;
  if (/^[A-Za-z]:[\\/]/.test(p)) return true;
  if (p.startsWith("/Users/") || p.startsWith("/home/")) return true;
  if (p.startsWith("/") && !p.startsWith("//")) return true;
  return false;
}

/** Throws if a PoW or evidence path would leak the local filesystem. */
export function sanitizePathRefForGitHub(ref: string): string {
  if (isAbsoluteLocalPath(ref)) {
    throw new Error("PoW path ref must not be an absolute local path");
  }
  return ref;
}

export function toRepoRelativePosix(repoPath: string, absolutePath: string): string {
  const rel = path.relative(repoPath, absolutePath);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
    const base = path.basename(absolutePath);
    return `${AFK_LOGS_DIR_REL}/${base}`;
  }
  return toPosixPath(rel);
}

export function sanitizePowBundleForGitHub(pow: ProofOfWorkBundle): ProofOfWorkBundle {
  const clone = structuredClone(pow);
  for (const bundle of Object.values(clone.profiles)) {
    for (const c of bundle.commands) {
      if (c.logRef) c.logRef = sanitizePathRefForGitHub(c.logRef);
    }
    if (bundle.recordings) {
      for (const r of bundle.recordings) {
        r.path = sanitizePathRefForGitHub(r.path);
      }
    }
  }
  return clone;
}

export function redactPowJsonForGitHub(pow: ProofOfWorkBundle): string {
  const safe = sanitizePowBundleForGitHub(pow);
  return redactSecrets(JSON.stringify(safe, null, 2));
}