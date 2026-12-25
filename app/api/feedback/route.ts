import {
  FEEDBACK_APP_LABEL,
  createFeedbackEmail,
  createFeedbackIssueBody,
  feedbackLabels,
  feedbackViewerUrl,
  isAllowedFeedbackOrigin,
  validateFeedbackPayload,
} from "../../../lib/feedback";
import { recordDailyEvent } from "../../../lib/event-rollup";
import { mailGroup, sendFirebaseEmail } from "../../../lib/firebase-mail";
import { bearerToken, verifyFirebaseIdentity } from "../../../lib/firebase-token";
import { createGitHubIssue, GitHubRequestError, isGitHubConfigured } from "../../../lib/github";
import { waitUntil } from "@vercel/functions";

// Files never pass through here: the reporter's browser stores them in Firestore first (feedbackReports/<id>, see
// app/components/feedback/report-files.ts) and the request only names them; the issue links the team-only viewer.
const maxBodyBytes = 64_000;

/**
 * Signed-out visitors send with a Firebase anonymous account (owner, 25 Dec 2026: no sign-in for feedback on the
 * website). Against spam: Firebase limits new anonymous accounts per address, the rules keep a report's files to 30
 * minutes and 10 MiB each, and each anonymous account may send a few reports in a short time (per server instance).
 */
const GUEST_LIMIT = 3, GUEST_WINDOW_MS = 10 * 60_000;
const guestSends = new Map<string, number[]>();
export function guestAllowed(uid: string, now = Date.now()) {
  const recent = (guestSends.get(uid) ?? []).filter((t) => now - t < GUEST_WINDOW_MS);
  if (guestSends.size > 5_000) guestSends.clear();
  if (recent.length >= GUEST_LIMIT) { guestSends.set(uid, recent); return false; }
  guestSends.set(uid, [...recent, now]);
  return true;
}

export function createFeedbackHandler(dependencies: {
  verifyIdentity: typeof verifyFirebaseIdentity;
  createIssue: typeof createGitHubIssue;
  issueConfigured: typeof isGitHubConfigured;
  sendEmail: typeof sendFirebaseEmail;
  recipients: typeof mailGroup;
  reportError: typeof console.error;
  /** Every delivered report counts as feedback_sent in its day's rollup (from the site and the game alike). */
  rollup?: typeof recordDailyEvent;
  /**
   * Keeps work going after the response (Vercel's waitUntil). With it, the team email of a report that already has its
   * issue no longer holds up the reporter's receipt: a mail host that stops answering (20 Dec 2026) cost every player
   * about 20 seconds. Without an issue the email is the only record, so it is still awaited.
   */
  background?: (task: Promise<unknown>) => void;
}) {
return async function handleFeedback(request: Request) {
  if (!isAllowedFeedbackOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maxBodyBytes) return Response.json({ error: "Feedback is too large" }, { status: 413 });

  const identity = await dependencies.verifyIdentity(request);
  if (!identity) return Response.json({ error: "Sign in required" }, { status: 401 });
  if (identity.anonymous && !guestAllowed(identity.uid)) return Response.json({ error: "Too many reports in a short time. Please try again in a few minutes." }, { status: 429 });

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = validateFeedbackPayload(input);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  const receivedAt = new Date().toISOString();
  const receipt = `RTS-${parsed.value.clientSubmissionId.slice(0, 8).toUpperCase()}`;
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://rtsai.net").replace(/\/$/, "");
  const pageUrl = `${baseUrl}${parsed.value.pagePath || "/"}`;
  const viewerUrl = feedbackViewerUrl(baseUrl, parsed.value.clientSubmissionId);
  const issueTitle = `[${parsed.value.category}] ${parsed.value.title} — ${parsed.value.pagePath || "/"}`.slice(0, 240);
  const issueBody = createFeedbackIssueBody({ receipt, receivedAt, pageUrl, viewerUrl, submission: parsed.value, identity });
  const labels = feedbackLabels(parsed.value.category, parsed.value.source);
  // A label GitHub doesn't know (422) is retried without it: first without a newer source label, then with only the
  // app label (the shared inbox is split by it, so it goes last), then with none.
  const labelAttempts = [
    labels,
    ...(parsed.value.source === "web" ? [] : [labels.filter((label) => !label.startsWith("source:"))]),
    ["feedback", FEEDBACK_APP_LABEL],
    undefined,
  ];

  let issue: { number: number; html_url: string } | null = null;
  if (dependencies.issueConfigured()) {
    try {
      for (const [index, attempt] of labelAttempts.entries()) {
        try {
          const response = await dependencies.createIssue({ title: issueTitle, body: issueBody, ...(attempt ? { labels: attempt } : {}) });
          issue = { number: response.number, html_url: response.htmlUrl };
          break;
        } catch (cause) {
          const status = cause instanceof GitHubRequestError ? cause.status : 0;
          if (status !== 422 || index === labelAttempts.length - 1) throw cause;
        }
      }
    } catch (cause) {
      const status = cause instanceof GitHubRequestError ? cause.status : 0;
      dependencies.reportError("Private feedback issue creation failed", {
        status,
        name: cause instanceof Error ? cause.name : "UnknownError",
        message: cause instanceof Error ? cause.message.slice(0, 300) : "Unknown failure",
      });
    }
  }

  let notificationQueued = false, notificationScheduled = false;
  // Team alerts go to the team group (MAIL_GROUP), the archive of every event; the rules accept no other recipient.
  const administrator = dependencies.recipients()[0];
  if (administrator) {
    const email = createFeedbackEmail({
      receipt,
      issueNumber: issue?.number,
      issueUrl: issue?.html_url,
      receivedAt,
      viewerUrl,
      submission: parsed.value,
      identity,
    });
    const notify = dependencies.sendEmail({
      to: administrator,
      subject: `[RTS AI] ${parsed.value.category}: ${parsed.value.title}`,
      html: email.html,
      text: email.text,
      idToken: bearerToken(request),
    });
    const failed = (cause: unknown) => dependencies.reportError("Firebase feedback notification failed", { issueNumber: issue?.number, cause: cause instanceof Error ? cause.message : "unknown" });
    if (issue && dependencies.background) {
      dependencies.background(notify.catch(failed));
      notificationScheduled = true;
    } else {
      try {
        await notify;
        notificationQueued = true;
      } catch (cause) {
        failed(cause);
      }
    }
  }

  if (!issue && !notificationQueued) {
    return Response.json(
      { error: "Feedback could not be saved. Your message is still here—please try again." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (dependencies.rollup) {
    await dependencies.rollup({ idToken: bearerToken(request), name: "feedback_sent", props: { category: parsed.value.category, source: parsed.value.source } })
      .catch((cause: unknown) => dependencies.reportError("Daily rollup failed", { event: "feedback_sent", message: cause instanceof Error ? cause.message.slice(0, 300) : "unknown" }));
  }

  return Response.json(
    {
      success: true,
      issueNumber: issue?.number,
      issueUrl: issue?.html_url,
      receipt: issue ? `RTS-#${issue.number}` : receipt,
      notificationQueued,
      ...(notificationScheduled ? { notificationScheduled } : {}),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
}

export const POST = createFeedbackHandler({
  verifyIdentity: verifyFirebaseIdentity,
  createIssue: createGitHubIssue,
  issueConfigured: isGitHubConfigured,
  sendEmail: sendFirebaseEmail,
  recipients: mailGroup,
  reportError: console.error,
  rollup: recordDailyEvent,
  background: waitUntil,
});
