"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CopyIcon, GlobeIcon, MailIcon, Trash2Icon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/common-components/ui/dialog";
import { Button } from "@/common-components/ui/button";
import { Input } from "@/common-components/ui/input";
import { Switch } from "@/common-components/ui/switch";
import { articleRequest, ArticleRequestError } from "@/modules/articles/data/articles-client";
import type { SharingState } from "@/modules/sharing/types";
import { cn } from "@/lib/utils";

const SELECT_CLASS =
  "bg-carbon border-graphite text-ui text-bone h-10 min-w-0 rounded-lg border px-2 disabled:opacity-50";
const DELIVERY_LABEL = {
  queued: "Email pending",
  accepted: "Email sent for delivery",
  failed: "Email failed",
  unknown: "Email unconfirmed",
};
export function ShareDialog({
  articleId,
  open,
  onOpenChange,
  beforeShare,
}: {
  articleId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  beforeShare?: () => Promise<boolean>;
}) {
  const client = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"Viewer" | "Editor">("Viewer");
  const [feedback, setFeedback] = useState("");
  const path = `/api/articles/${articleId}`;
  const query = useQuery({
    queryKey: ["sharing", articleId],
    queryFn: () => articleRequest<SharingState>(`${path}/sharing`),
    enabled: open,
    retry: false,
  });
  const state = query.data;
  const mutation = useMutation({
    mutationFn: async ({
      endpoint,
      method,
      values,
      flush = false,
    }: {
      endpoint: string;
      method: string;
      values: Record<string, unknown>;
      flush?: boolean;
    }) => {
      setFeedback("");
      if (flush && beforeShare && !(await beforeShare()))
        throw new Error("Save your draft before sharing it. Removing access remains available.");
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
  async function copyLink() {
    try {
      if (beforeShare && !(await beforeShare()))
        throw new Error("Save your draft before copying the public link.");
      await navigator.clipboard.writeText(`${window.location.origin}/view/${articleId}`);
      setFeedback("Public link copied.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not copy the link. Try again.");
    }
  }
  const busy = mutation.isPending;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-32px)] max-w-[calc(100vw-32px)] overflow-y-auto p-5 motion-reduce:animate-none sm:p-6">
        <DialogTitle className="pr-10">Share article</DialogTitle>
        <DialogDescription className="mt-2 pr-6">
          Choose who can read or edit this article.
        </DialogDescription>
        {state ? (
          <>
            <form
              className="mt-6"
              onSubmit={(event) => {
                event.preventDefault();
                mutation.mutate(
                  { endpoint: "shares", method: "POST", values: { email, role }, flush: true },
                  {
                    onSuccess: () => {
                      setEmail("");
                      setFeedback("Access saved. Email status appears below.");
                    },
                  },
                );
              }}
            >
              <label htmlFor={`share-email-${articleId}`} className="text-ui text-bone mb-2 block">
                Invite by email
              </label>
              <Input
                id={`share-email-${articleId}`}
                type="email"
                autoComplete="email"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                maxLength={254}
                disabled={busy}
                className="h-10"
              />
              <div className="mt-3 flex items-center gap-3">
                <select
                  aria-label="Invitation role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as typeof role)}
                  disabled={busy}
                  className={cn(SELECT_CLASS, "flex-1")}
                >
                  <option>Viewer</option>
                  <option>Editor</option>
                </select>
                <Button type="submit" variant="primary" disabled={busy || !email.trim()}>
                  <MailIcon aria-hidden="true" />
                  {busy ? "Working…" : "Share"}
                </Button>
              </div>
              <p className="text-caption text-fog mt-2">
                Viewers read. Editors can change the title and body. Edits do not sync live.
              </p>
            </form>
            <section aria-label="People with access" className="mt-6">
              <h2 className="text-ui text-bone font-medium">People with access</h2>
              <div className="border-graphite-soft text-ui mt-3 flex items-center justify-between gap-3 border-b pb-3">
                <span className="min-w-0 truncate">
                  {state.ownerName} <span className="text-fog">(you)</span>
                </span>
                <span className="text-caption text-fog">Owner</span>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {state.shares
                  .filter((s) => s.state !== "revoked")
                  .map((s) => (
                    <div
                      key={s.id}
                      className="border-graphite-soft flex flex-wrap items-center gap-2 border-b py-3 last:border-b-0"
                    >
                      <div className="min-w-0 flex-1 basis-40">
                        <p className="text-ui text-bone break-all">{s.email}</p>
                        <p className="text-caption text-fog mt-1">
                          {s.state === "active"
                            ? "Active"
                            : s.state === "expired"
                              ? "Expired"
                              : "Pending verification"}
                          {s.delivery ? ` · ${DELIVERY_LABEL[s.delivery]}` : ""}
                        </p>
                      </div>
                      <select
                        aria-label={`Role for ${s.email}`}
                        value={s.role}
                        disabled={busy || s.state === "expired"}
                        onChange={(e) =>
                          mutation.mutate({
                            endpoint: `shares/${s.id}`,
                            method: "PATCH",
                            values: { role: e.target.value },
                          })
                        }
                        className={SELECT_CLASS}
                      >
                        <option>Viewer</option>
                        <option>Editor</option>
                      </select>
                      <Button
                        size="sm"
                        variant="subtle"
                        disabled={busy}
                        onClick={() =>
                          mutation.mutate({
                            endpoint: `shares/${s.id}/resend`,
                            method: "POST",
                            values: {},
                            flush: true,
                          })
                        }
                      >
                        {s.state === "expired"
                          ? "Reissue"
                          : s.canRetryEmail
                            ? "Retry email"
                            : s.delivery === "unknown"
                              ? "Reissue email"
                              : "Resend"}
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="subtle"
                        aria-label={`Remove access for ${s.email}`}
                        disabled={busy}
                        onClick={() =>
                          mutation.mutate({
                            endpoint: `shares/${s.id}`,
                            method: "DELETE",
                            values: {},
                          })
                        }
                      >
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                      {s.delivery === "unknown" && !s.canRetryEmail ? (
                        <p className="text-caption text-fog basis-full">
                          Earlier delivery is unconfirmed. Reissuing may send another copy.
                        </p>
                      ) : null}
                    </div>
                  ))}
              </div>
              {state.shares.every((s) => s.state === "revoked") ? (
                <p className="text-caption text-fog py-3">Only you have account access.</p>
              ) : null}
            </section>
            <section aria-label="Public viewing" className="border-graphite mt-6 border-t pt-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-ui text-bone flex items-center gap-2 font-medium">
                    <GlobeIcon aria-hidden="true" className="size-4" />
                    Public viewing
                  </h2>
                  <p className="text-caption text-fog mt-2">
                    Anyone with the link can view the article and its embedded images and links.
                  </p>
                </div>
                <Switch
                  aria-label="Enable public viewing"
                  checked={state.publicViewEnabled}
                  disabled={busy}
                  onCheckedChange={(checked) =>
                    mutation.mutate({
                      endpoint: "sharing",
                      method: "PATCH",
                      values: { publicViewEnabled: checked },
                      flush: checked,
                    })
                  }
                />
              </div>
              {state.publicViewEnabled ? (
                <div className="mt-3">
                  <Button variant="outline" size="sm" onClick={() => void copyLink()}>
                    <CopyIcon aria-hidden="true" />
                    Copy public link
                  </Button>
                  <p className="text-caption text-fog mt-3">
                    Removing someone’s account access still lets them read through this public link.
                    Re-enabling public viewing reuses the same link.
                  </p>
                </div>
              ) : null}
              <div className="mt-5 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-ui text-bone">Allow viewers to download</h3>
                  <p className="text-caption text-fog mt-1">
                    Plain-text downloads for email and public viewers.
                  </p>
                </div>
                <Switch
                  aria-label="Allow viewers to download"
                  checked={state.allowViewerDownloads}
                  disabled={busy}
                  onCheckedChange={(checked) =>
                    mutation.mutate({
                      endpoint: "sharing",
                      method: "PATCH",
                      values: { allowViewerDownloads: checked },
                    })
                  }
                />
              </div>
            </section>
          </>
        ) : (
          <p role="status" className="text-ui text-fog py-8">
            {query.isPending ? "Loading sharing settings…" : "Could not load sharing settings."}
          </p>
        )}
        {mutation.error || query.error ? (
          <p role="alert" className="text-ui text-danger mt-4">
            {(mutation.error ?? query.error)?.message}
          </p>
        ) : null}
        {query.error ? (
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void query.refetch()}>
            Reload sharing
          </Button>
        ) : null}
        {feedback ? (
          <p role="status" className="text-ui text-fog mt-4">
            {feedback}
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
