"use client";

import { Check, Loader2 } from "lucide-react";
import { useId, useState, useTransition } from "react";

import {
  checkFrom,
  parseReference,
  type ReportCheck,
  type RequestState,
} from "@/features/help/report-issue";
import { AppHelpNote } from "@/components/help/AppHelpNote";
import { useSupportRequestStatus } from "@/hooks/data";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";

const STEPS = ["Sent", "Team on it", "Sorted"] as const;
const STATES: Record<RequestState, { label: string; done: number; tone: string }> = {
  received: { label: "Waiting on team", done: 1, tone: "bg-ink-50 text-ink-700" },
  in_progress: { label: "Team on it", done: 2, tone: "bg-brand-50 text-brand-700" },
  resolved: { label: "Sorted", done: 3, tone: "bg-success-lighter text-success-darker" },
};

/** Where a request is, by the reference from its confirmation and the email
 *  it was sent with — the API matches both, so a reference alone shows nothing. */
export function TrackRequest({
  initial,
  initialEmail = "",
}: {
  initial: string;
  initialEmail?: string;
}) {
  const [value, setValue] = useState(initial);
  const [email, setEmail] = useState(initialEmail);
  const [result, setResult] = useState<ReportCheck | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();
  const { getSupportRequestStatus } = useSupportRequestStatus();

  const lookUp = async (): Promise<ReportCheck> => {
    const reference = parseReference(value);
    const replyEmail = email.trim();
    if (!reference || !replyEmail) return { status: "not_found", reference: value.trim() };

    try {
      const { data, error } = await getSupportRequestStatus({
        variables: { reference, replyEmail },
      });
      return error ? { status: "error" } : checkFrom(reference, data?.getSupportRequestStatus);
    } catch {
      return { status: "error" };
    }
  };

  const check = () => {
    if (!value.trim() || !email.trim()) return;
    startTransition(async () => {
      const found = await lookUp();
      track("support_request_track", { result: found.status });
      setResult(found);
    });
  };

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="ring-ink-100 flex flex-col gap-3 rounded-3xl bg-white px-6 py-5 ring-1"
    >
      <h2 id={`${id}-title`} className="text-ink-900 text-[15px] font-bold">
        Track a request
      </h2>
      <p className="text-ink-500 -mt-1 text-[14px] leading-relaxed">
        Enter the reference from your confirmation and the email you sent it with.
      </p>
      <AppHelpNote className="-mt-1">
        Raised it while signed in to the Afram app? Those requests are tracked in the app under
        Help.
      </AppHelpNote>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-ref`} className="sr-only">
          Reference
        </label>
        <input
          id={`${id}-ref`}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="AF-XXXXXX"
          autoCapitalize="characters"
          spellCheck={false}
          className="tnum text-ink-900 ring-ink-200 placeholder:text-ink-400 focus:ring-brand-400 h-11 min-w-0 rounded-[14px] bg-white px-4 text-[14px] font-semibold tracking-[0.04em] uppercase ring-1 placeholder:font-normal placeholder:tracking-normal placeholder:normal-case focus:ring-2 focus:outline-none sm:w-[150px] sm:shrink-0"
        />
        <label htmlFor={`${id}-email`} className="sr-only">
          Email
        </label>
        <input
          id={`${id}-email`}
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Your email"
          autoComplete="email"
          className="tnum text-ink-900 ring-ink-200 placeholder:text-ink-400 focus:ring-brand-400 h-11 w-full min-w-0 rounded-[14px] bg-white px-4 text-[14px] font-semibold tracking-[0.04em] ring-1 placeholder:font-normal placeholder:tracking-normal placeholder:normal-case focus:ring-2 focus:outline-none"
        />
        <button
          type="button"
          onClick={check}
          disabled={pending || !value.trim() || !email.trim()}
          className="btn-secondary inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-[14px] font-semibold disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Check"}
        </button>
      </div>

      <div aria-live="polite">
        {result?.status === "found" && <TrackResult result={result} />}
        {result?.status === "not_found" && (
          <div className="bg-ink-50 flex flex-col gap-2 rounded-2xl px-4 py-3">
            <p className="text-ink-700 text-[14px] leading-relaxed">
              We couldn&apos;t find <b className="font-semibold">{result.reference}</b> with that
              email. Check both against your confirmation: AF- and then 6 letters and numbers, and
              the email you sent it from.
            </p>
            <AppHelpNote>
              If you raised it while signed in to the Afram app, it won&apos;t show here. Track it
              in the app under Help.
            </AppHelpNote>
          </div>
        )}
        {result?.status === "error" && (
          <p className="bg-coral-100/60 text-ink-700 rounded-2xl px-4 py-3 text-[14px]">
            We couldn&apos;t check just now. Try again in a moment.
          </p>
        )}
      </div>
    </section>
  );
}

function TrackResult({ result }: { result: Extract<ReportCheck, { status: "found" }> }) {
  const state = STATES[result.state];
  const done = (step: number) => step < state.done;
  const fill = result.state === "resolved" ? "bg-success-dark" : "bg-brand-500";

  return (
    <div className="ring-ink-100 flex flex-col gap-3 rounded-2xl px-4 py-4 ring-1">
      <div className="flex items-center justify-between gap-3">
        <span className="tnum text-ink-900 text-[14px] font-semibold tracking-[0.03em]">
          {result.reference}
        </span>
        <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold", state.tone)}>
          {state.label}
        </span>
      </div>
      <ol className="grid grid-cols-3 gap-2">
        {STEPS.map((step, i) => (
          <li key={step} className="flex flex-col gap-1.5">
            <span className={cn("h-[5px] rounded-full", done(i) ? fill : "bg-ink-100")} />
            <span
              className={cn(
                "flex items-center gap-1 text-[12px]",
                done(i) ? "text-ink-900 font-semibold" : "text-ink-400",
              )}
            >
              {done(i) && <Check className="h-3 w-3" strokeWidth={3} />}
              {step}
            </span>
          </li>
        ))}
      </ol>
      {result.updatedAt && (
        <p className="text-ink-500 text-[13px]">Last update {when(result.updatedAt)}</p>
      )}
    </div>
  );
}

function when(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const day = date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${day} at ${time}`;
}
