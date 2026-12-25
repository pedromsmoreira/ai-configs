import type { ReviewFinding } from "./types.js";

export const AFK_FINDING_MARKER_RE =
  /<!--\s*afk-finding:\s*severity=(?<severity>minor|nit)\s+id=(?<id>[A-Za-z0-9_-]+)\s+runId=(?<runId>[^>]+)\s*-->/;

export type PrReviewCommentDraft = {
  path?: string;
  line?: number;
  body: string;
};

export function formatFindingReviewComment(
  finding: ReviewFinding,
  runId: string,
): string {
  if (finding.severity !== "minor" && finding.severity !== "nit") {
    throw new Error(`Only minor/nit findings are posted as PR review comments: ${finding.id}`);
  }
  const sev = finding.severity;
  const label = sev === "minor" ? "Minor" : "Nit";
  return `<!-- afk-finding: severity=${sev} id=${finding.id} runId=${runId} -->
**[AFK ${label} ${finding.id}]** ${finding.title}

${finding.detail}

Reviewer: address at Gate 2 or dismiss with reply.`;
}

export function buildPrReviewComments(
  findings: ReviewFinding[],
  runId: string,
): PrReviewCommentDraft[] {
  return findings
    .filter((f) => f.severity === "minor" || f.severity === "nit")
    .map((f) => {
      const body = formatFindingReviewComment(f, runId);
      if (f.path && f.line != null) {
        return { path: f.path, line: f.line, body };
      }
      return { body };
    });
}

export function parseExistingFindingIds(commentBodies: string[]): Set<string> {
  const ids = new Set<string>();
  for (const body of commentBodies) {
    const m = body.match(AFK_FINDING_MARKER_RE);
    if (m?.groups?.id) ids.add(m.groups.id);
  }
  return ids;
}

export function filterNewFindings(
  findings: ReviewFinding[],
  existingCommentBodies: string[],
): ReviewFinding[] {
  const existing = parseExistingFindingIds(existingCommentBodies);
  return findings.filter(
    (f) =>
      (f.severity === "minor" || f.severity === "nit") && !existing.has(f.id),
  );
}