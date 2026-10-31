"use client";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckIcon,
  CircleAlertIcon,
  GlobeIcon,
  LinkIcon,
  LoaderCircleIcon,
  LockKeyholeIcon,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/common-components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/common-components/ui/avatar";
import { Button } from "@/common-components/ui/button";
import { Input } from "@/common-components/ui/input";
import { Switch } from "@/common-components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/common-components/ui/select";
import { Skeleton } from "@/common-components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/common-components/ui/tooltip";
import { UsageMeter } from "@/common-components/feedback/usage-meter";
import { articleRequest, ArticleRequestError } from "@/modules/articles/data/articles-client";
import { MAX_RECIPIENTS } from "@/modules/sharing/constants";
import type { ShareRole, SharingState } from "@/modules/sharing/types";
import { sessionEnded } from "@/modules/shell/utils/session-ended";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import type { ToastOptions } from "@/modules/shell/types";
import { cn } from "@/lib/utils";

const ROLE_HELP: Record<ShareRole, string> = {
  Viewer: "Can read and see Insights",
  Editor: "Can change the title and body",
};
const REMOVE = "remove";
/** Everyone who can work on an article, the owner included. */
const MAX_PEOPLE = MAX_RECIPIENTS + 1;
type Share = SharingState["shares"][number];
type Change = {
  endpoint: string;
  method: string;
  values: Record<string, unknown>;
  flush?: boolean;
  pendingId?: string;
};

function initials(share: Pick<Share, "name" | "email">) {
  const source = share.name?.trim() || share.email;
  const words = source.split(/[\s@._-]+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (share.name ? (words[1]?.[0] ?? "") : "")).toUpperCase();
}

const shortDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/** One quiet status line: access first, then the email outcome only when it needs attention. */
function shareStatus(share: Share) {
  if (share.state === "expired") return { text: "Invitation expired", tone: "warning" as const };
  if (share.emailStatus === "failed")
    return { text: "Email didn’t send — try resending", tone: "danger" as const };
  if (share.state === "pending")
    return {
      text: `Invited · waiting for sign-up · expires ${shortDate(share.expiresAt)}`,
      tone: "muted" as const,
    };
  return null;
}

export function ShareDialog({
  articleId,
  title,
  open,
  onOpenChange,
  beforeShare,
}: {
  articleId: string;
  title?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  beforeShare?: () => Promise<boolean>;
}) {
  const client = useQueryClient();
  const { notify } = useWorkspaceChrome();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("Viewer");
  const [feedback, setFeedback] = useState<{ text: string; tone: "ok" | "danger" } | null>(null);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(copiedTimer.current), []);
  const path = `/api/articles/${articleId}`;
  const query = useQuery({
    queryKey: ["sharing", articleId],
    queryFn: () => articleRequest<SharingState>(`${path}/sharing`),
    enabled: open,
    retry: false,
  });
  const state = query.data;
  const mutation = useMutation({
    mutationFn: async ({ endpoint, method, values, flush = false }: Change) => {
      setFeedback(null);
      if (flush && beforeShare && !(await beforeShare()))
        throw new Error("Save your draft before sharing it. Removing access still works.");
      return articleRequest<SharingState>(`${path}/${endpoint}`, {
        method,
        body: JSON.stringify({ revision: state?.revision, ...values }),
      });
    },
    onSuccess: (next) => {
      client.setQueryData(["sharing", articleId], next);
      void client.invalidateQueries({ queryKey: ["articles"] });
      void client.invalidateQueries({ queryKey: ["access", articleId] });
    },
    onError: (error) => {
      if (error instanceof ArticleRequestError && error.status === 409) void query.refetch();
    },
  });
  const busy = mutation.isPending;
  // Expired invitations keep their row but not their spot; the server counts the same way.
  const people = state ? 1 + state.shares.filter((share) => share.state !== "expired").length : 0;
  const full = people >= MAX_PEOPLE;
  const pendingId = busy ? mutation.variables?.pendingId : undefined;

  function invite(event: React.FormEvent) {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    if (!address) return;
    mutation.mutate(
      {
        endpoint: "shares",
        method: "POST",
        values: { email: address, role },
        flush: true,
        pendingId: "invite",
      },
      {
        onSuccess: (next) => {
          setEmail("");
          const share = next.shares.find((s) => s.email === address);
          setFeedback(
            share?.emailStatus === "failed"
              ? {
                  text: `Access saved, but the email to ${address} didn’t send. Try resending.`,
                  tone: "danger",
                }
              : share?.state === "active"
                ? { text: `${address} can open it now. We emailed them a link.`, tone: "ok" }
                : {
                    text: `Invitation sent. ${address} gets access after signing up.`,
                    tone: "ok",
                  },
          );
        },
      },
    );
  }

  async function copyLink() {
    // The link never changes, so it's copied straight away. Link visitors read the saved copy, so
    // it's brought up to date alongside; that can take a few seconds and never holds up the copy.
    void beforeShare?.().catch(() => false);
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/view/${articleId}`);
      setCopied(true);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      notify({
        title: "Couldn’t copy the link",
        description: "Your browser blocked copying. Allow clipboard access, then try again.",
        tone: "danger",
      });
    }
  }

  /**
   * Everything but inviting reports in a toast; an invitation keeps its status line under the field.
   * Failures share one key, so retrying doesn't pile up the same error.
   */
  function change(
    variables: Change,
    failureTitle: string,
    success?: (next: SharingState) => ToastOptions | null,
  ) {
    mutation.mutate(variables, {
      onSuccess: (next) => {
        const toast = success?.(next);
        if (toast) notify(toast);
      },
      onError: (failure) =>
        sessionEnded(failure) ||
        notify({
          title: failureTitle,
          description: failure.message,
          tone: "danger",
          key: "sharing-error",
        }),
    });
  }

  function changeAccess(share: Share, value: string) {
    const who = share.name ?? share.email;
    const removing = value === REMOVE;
    change(
      {
        endpoint: `shares/${share.id}`,
        method: removing ? "DELETE" : "PATCH",
        values: removing ? {} : { role: value },
        pendingId: share.id,
      },
      removing ? "Couldn’t remove access" : "Couldn’t change access",
      () =>
        removing
          ? {
              title: "Access removed",
              description: `${who} can no longer open ${title ? `“${title}”` : "this article"}.`,
            }
          : {
              title: "Access updated",
              description: `${who} is now ${value === "Editor" ? "an Editor" : "a Viewer"}. ${ROLE_HELP[value as ShareRole]}.`,
            },
    );
  }

  function resend(share: Share) {
    change(
      {
        endpoint: `shares/${share.id}/resend`,
        method: "POST",
        values: {},
        flush: true,
        pendingId: share.id,
      },
      share.state === "expired" ? "Couldn’t renew the invitation" : "Couldn’t resend the email",
      (next) => {
        const sent = next.shares.find((item) => item.id === share.id);
        if (sent?.emailStatus === "failed")
          return {
            title: "Email didn’t send",
            description: `Access for ${share.email} is saved. Try resending in a minute.`,
            tone: "danger",
          };
        return {
          title:
            share.state === "expired"
              ? "Invitation renewed"
              : share.state === "pending"
                ? "Invitation resent"
                : "Email sent again",
          description: `We emailed ${share.email}.`,
        };
      },
    );
  }

  const inviteFailed = mutation.isError && mutation.variables?.pendingId === "invite";
  const error = (inviteFailed ? mutation.error : null) ?? query.error;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-32px)] w-[600px] max-w-[calc(100vw-24px)] flex-col gap-0 overflow-hidden p-0 motion-reduce:animate-none">
        <div className="px-5 pt-5 pr-14 sm:px-6 sm:pt-6">
          <DialogTitle className="truncate">
            {title ? `Share “${title}”` : "Share article"}
          </DialogTitle>
          <DialogDescription className="mt-1">
            Invite people by email, or let anyone with the link read it.
          </DialogDescription>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-5 sm:px-6 sm:pb-6">
          {state ? (
            <>
              <form onSubmit={invite} noValidate>
                <label htmlFor={`share-email-${articleId}`} className="sr-only">
                  Email address to invite
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="border-graphite bg-carbon focus-within:border-graphite-strong focus-within:ring-signal/40 flex min-w-0 flex-1 items-center rounded-lg border transition-[border-color,box-shadow] duration-(--duration-fast) focus-within:ring-2 motion-reduce:transition-none">
                    <Input
                      id={`share-email-${articleId}`}
                      type="email"
                      inputMode="email"
                      autoComplete="off"
                      spellCheck={false}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={full ? "This article is full" : "Add people by email"}
                      required
                      maxLength={254}
                      disabled={busy || full}
                      aria-describedby={full ? `share-full-${articleId}` : undefined}
                      className="h-10 min-w-0 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0"
                    />
                    <Select
                      value={role}
                      onValueChange={(value) => setRole(value as ShareRole)}
                      disabled={busy || full}
                    >
                      <SelectTrigger
                        variant="ghost"
                        size="sm"
                        aria-label="Access for the invited person"
                        className="mr-1"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent align="end">
                        {(["Viewer", "Editor"] as const).map((option) => (
                          <SelectItem key={option} value={option} description={ROLE_HELP[option]}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={busy || full || !email.trim()}
                    className="sm:w-24"
                  >
                    {pendingId === "invite" ? (
                      <LoaderCircleIcon aria-hidden="true" className="motion-safe:animate-spin" />
                    ) : null}
                    {pendingId === "invite" ? "Inviting" : "Invite"}
                  </Button>
                </div>
                {full ? (
                  <p id={`share-full-${articleId}`} className="text-caption text-fog mt-2">
                    Up to {MAX_PEOPLE} people can work on an article. Remove someone to invite
                    another.
                  </p>
                ) : null}
              </form>

              <section aria-labelledby={`people-${articleId}`} className="mt-6">
                <div className="flex items-end justify-between gap-4">
                  <h2 id={`people-${articleId}`} className="text-caption text-ash font-medium">
                    People with access
                  </h2>
                  <UsageMeter used={people} max={MAX_PEOPLE} noun="people" className="w-28" />
                </div>
                <ul className="mt-2">
                  <li className="flex items-center gap-3 py-2.5">
                    <Avatar className="size-9">
                      {state.ownerImage ? <AvatarImage src={state.ownerImage} alt="" /> : null}
                      <AvatarFallback className="bg-signal/14 text-signal-tint text-caption">
                        {initials({ name: state.ownerName, email: state.ownerEmail })}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-ui text-bone truncate">
                        {state.ownerName} <span className="text-fog">(you)</span>
                      </p>
                      <p className="text-caption text-fog truncate">{state.ownerEmail}</p>
                    </div>
                    <span className="text-caption text-ash pr-2.5">Owner</span>
                  </li>
                  {state.shares.map((share) => {
                    const status = shareStatus(share);
                    const canResend =
                      share.state !== "active" ||
                      share.emailStatus === "failed" ||
                      share.emailStatus === null;
                    const working = pendingId === share.id;
                    return (
                      <li
                        key={share.id}
                        className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5"
                      >
                        <Avatar className="size-9">
                          {share.image ? <AvatarImage src={share.image} alt="" /> : null}
                          <AvatarFallback
                            className={cn(
                              "text-caption",
                              share.state !== "active" &&
                                "border-graphite-strong text-fog border border-dashed bg-transparent",
                            )}
                          >
                            {initials(share)}
                          </AvatarFallback>
                        </Avatar>
                        {/* On phones the actions drop under the name instead of squeezing it. */}
                        <div className="min-w-0 flex-1 basis-[calc(100%-3rem)] sm:basis-0">
                          <p className="text-ui text-bone truncate">{share.name ?? share.email}</p>
                          <p
                            className={cn(
                              "text-caption text-pretty",
                              status?.tone === "danger"
                                ? "text-danger"
                                : status?.tone === "warning"
                                  ? "text-warning"
                                  : "text-fog",
                            )}
                          >
                            {share.name ? share.email : (status?.text ?? "Has access")}
                            {share.name && status ? ` · ${status.text}` : ""}
                          </p>
                        </div>
                        <div className="ml-12 flex shrink-0 items-center gap-1 sm:ml-0">
                          {canResend ? (
                            <Tooltip disabled={!(full && share.state === "expired")}>
                              <TooltipTrigger
                                render={
                                  <Button
                                    variant="subtle"
                                    size="sm"
                                    // Renewing takes a spot back, so a full article can't.
                                    focusableWhenDisabled={full && share.state === "expired"}
                                    disabled={busy || (full && share.state === "expired")}
                                    onClick={() => resend(share)}
                                    className="text-signal-tint hover:text-signal-pale aria-disabled:text-ash shrink-0 aria-disabled:hover:bg-transparent"
                                  />
                                }
                              >
                                {working
                                  ? "Sending…"
                                  : share.state === "expired"
                                    ? "Renew"
                                    : "Resend"}
                              </TooltipTrigger>
                              <TooltipContent>
                                Remove someone to renew this invitation.
                              </TooltipContent>
                            </Tooltip>
                          ) : null}
                          <Select<string>
                            value={share.role}
                            disabled={busy}
                            onValueChange={(value) => {
                              if (value) changeAccess(share, value);
                            }}
                          >
                            <SelectTrigger
                              variant="ghost"
                              size="sm"
                              aria-label={`Access for ${share.email}`}
                              className="shrink-0"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent align="end">
                              {(["Viewer", "Editor"] as const).map((option) => (
                                <SelectItem
                                  key={option}
                                  value={option}
                                  description={ROLE_HELP[option]}
                                  disabled={share.state === "expired"}
                                >
                                  {option}
                                </SelectItem>
                              ))}
                              <SelectSeparator />
                              <SelectItem value={REMOVE} variant="destructive">
                                Remove access
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section
                aria-labelledby={`general-${articleId}`}
                className="border-graphite-soft mt-4 border-t pt-5"
              >
                <h2 id={`general-${articleId}`} className="text-caption text-ash font-medium">
                  General access
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-(--duration-fast) motion-reduce:transition-none",
                      state.publicViewEnabled
                        ? "bg-success/14 text-success"
                        : "bg-graphite text-fog",
                    )}
                  >
                    {state.publicViewEnabled ? (
                      <GlobeIcon className="size-4" />
                    ) : (
                      <LockKeyholeIcon className="size-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1 basis-[calc(100%-3rem)] sm:basis-0">
                    <Select
                      value={state.publicViewEnabled ? "public" : "restricted"}
                      disabled={busy}
                      onValueChange={(value) =>
                        change(
                          {
                            endpoint: "sharing",
                            method: "PATCH",
                            values: { publicViewEnabled: value === "public" },
                            flush: value === "public",
                            pendingId: "public",
                          },
                          "Couldn’t change link access",
                        )
                      }
                    >
                      <SelectTrigger
                        variant="ghost"
                        size="sm"
                        aria-label="General access"
                        className="text-bone -ml-2.5 font-medium"
                      >
                        <SelectValue>
                          {(value: string) =>
                            value === "public" ? "Anyone with the link" : "Restricted"
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="restricted" description="Only people added above">
                          Restricted
                        </SelectItem>
                        <SelectItem value="public" description="Read-only, no sign-in needed">
                          Anyone with the link
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-caption text-fog">
                      {state.publicViewEnabled
                        ? "Anyone with the link can read it, including people you remove above."
                        : "Only people with access can open it."}
                    </p>
                  </div>
                  {state.publicViewEnabled ? (
                    <Button
                      variant="outline"
                      onClick={() => void copyLink()}
                      className="ml-12 shrink-0 sm:ml-0"
                      aria-live="polite"
                    >
                      {copied ? (
                        <CheckIcon aria-hidden="true" className="text-success" />
                      ) : (
                        <LinkIcon aria-hidden="true" />
                      )}
                      {copied ? "Copied" : "Copy link"}
                    </Button>
                  ) : null}
                </div>
                <label className="mt-5 flex cursor-pointer items-center justify-between gap-4">
                  <span className="min-w-0">
                    <span className="text-ui text-bone block">Allow viewers to download</span>
                    <span className="text-caption text-fog block">
                      Viewers{state.publicViewEnabled ? " and link visitors" : ""} can save a copy.
                    </span>
                  </span>
                  <Switch
                    checked={state.allowViewerDownloads}
                    disabled={busy}
                    onCheckedChange={(checked) =>
                      change(
                        {
                          endpoint: "sharing",
                          method: "PATCH",
                          values: { allowViewerDownloads: checked },
                          pendingId: "downloads",
                        },
                        "Couldn’t change downloads",
                      )
                    }
                  />
                </label>
              </section>
            </>
          ) : query.isPending ? (
            <div role="status" aria-label="Loading sharing settings" className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <div className="flex items-center gap-3 pt-3">
                <Skeleton className="size-9 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-40" />
                  <Skeleton className="h-3 w-56" />
                </div>
              </div>
              <Skeleton className="h-14 w-full" />
            </div>
          ) : null}
          {error || feedback ? (
            <p
              role={error || feedback?.tone === "danger" ? "alert" : "status"}
              className={cn(
                "text-caption mt-5 flex items-start gap-2",
                error || feedback?.tone === "danger" ? "text-danger" : "text-fog",
              )}
            >
              {error || feedback?.tone === "danger" ? (
                <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              ) : (
                <CheckIcon aria-hidden="true" className="text-success mt-0.5 size-3.5 shrink-0" />
              )}
              {error?.message ?? feedback?.text}
            </p>
          ) : null}
          {query.error ? (
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
