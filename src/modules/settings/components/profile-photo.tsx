"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CameraIcon } from "lucide-react";
import { Button } from "@/common-components/ui/button";
import { Skeleton } from "@/common-components/ui/skeleton";
import { toInitials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { announceAccountChange } from "@/modules/account/components/account-provider";
import { avatarDeliveryUrl } from "@/modules/account/utils/avatar-url";
import { preloadImage, sendImage } from "@/modules/media/data/image-upload-client";
import { IMAGE_MIME_TYPES, MAX_IMAGE_BYTES } from "@/modules/media/constants";
import { imageFileError } from "@/modules/media/utils/image-paths";
import type { ImageUploadTicket } from "@/modules/media/types";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";

async function photoRequest<T>(method: "POST" | "PUT" | "DELETE", body?: unknown): Promise<T> {
  const response = await fetch("/api/account/photo", {
    method,
    ...(body
      ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      : {}),
  });
  const result = (await response.json().catch(() => null)) as
    (T & { error?: { message?: string } }) | null;
  if (!response.ok) throw new Error(result?.error?.message ?? "Your photo couldn’t be saved.");
  return result as T;
}

/**
 * The profile photo in Settings: the current avatar (or initials), with upload and remove. Changes
 * apply straight away rather than waiting for Save changes, like a file you drop somewhere.
 */
export function ProfilePhoto({
  name,
  image,
  loading,
}: {
  name: string;
  image: string | null;
  loading: boolean;
}) {
  const router = useRouter();
  const { notify } = useWorkspaceChrome();
  const input = React.useRef<HTMLInputElement>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [removing, setRemoving] = React.useState(false);
  const [error, setError] = React.useState("");
  const busy = progress !== null || removing;
  const shown = preview ?? image;

  function settle(message: string) {
    router.refresh();
    announceAccountChange();
    notify(message);
  }

  async function upload(file: File) {
    const problem = imageFileError(file);
    if (problem) return setError(problem);
    setError("");
    const local = URL.createObjectURL(file);
    setPreview(local);
    setProgress(0);
    try {
      const ticket = await photoRequest<ImageUploadTicket>("POST");
      const { version } = await sendImage(ticket, file, setProgress);
      const src = avatarDeliveryUrl(ticket.cloudName, ticket.publicId, version);
      await preloadImage(src);
      await photoRequest("PUT", { src });
      settle("Profile photo updated");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Your photo couldn’t be uploaded.");
    } finally {
      URL.revokeObjectURL(local);
      setPreview(null);
      setProgress(null);
    }
  }

  async function remove() {
    setError("");
    setRemoving(true);
    try {
      await photoRequest("DELETE");
      settle("Profile photo removed");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Your photo couldn’t be removed.");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative size-16 shrink-0">
        <div
          aria-hidden="true"
          className="bg-obsidian text-mist text-lead grid size-16 place-items-center overflow-hidden rounded-full font-medium ring-1 ring-white/8"
        >
          {loading ? (
            <Skeleton className="size-6 rounded-full" />
          ) : shown ? (
            // eslint-disable-next-line @next/next/no-img-element -- a remote or local photo, already sized
            <img src={shown} alt="" className="size-full object-cover" />
          ) : (
            toInitials(name)
          )}
        </div>
        {progress !== null ? (
          <span
            role="progressbar"
            aria-label="Uploading photo"
            aria-valuenow={Math.round(progress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="bg-void/65 text-paper text-meta absolute inset-0 grid place-items-center rounded-full font-medium tabular-nums"
          >
            {Math.round(progress * 100)}%
          </span>
        ) : null}
      </div>
      <div className="min-w-0">
        <div className="text-body-sm text-bone truncate font-medium">
          {loading ? <Skeleton className="h-5 w-40" /> : name || "Your name"}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || busy}
            onClick={() => input.current?.click()}
          >
            <CameraIcon aria-hidden="true" />
            {progress !== null ? "Uploading…" : image ? "Change photo" : "Upload photo"}
          </Button>
          {image && !preview ? (
            <Button
              type="button"
              variant="subtle"
              size="sm"
              disabled={loading || busy}
              onClick={() => void remove()}
            >
              {removing ? "Removing…" : "Remove"}
            </Button>
          ) : null}
          <input
            ref={input}
            type="file"
            accept={IMAGE_MIME_TYPES.join(",")}
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void upload(file);
            }}
          />
        </div>
        <p
          role={error ? "alert" : undefined}
          className={cn("text-caption mt-2", error ? "text-danger" : "text-ash")}
        >
          {error ||
            `PNG, JPEG, WebP or GIF, up to ${MAX_IMAGE_BYTES / 1024 / 1024} MB. Cropped square around your face.`}
        </p>
      </div>
    </div>
  );
}
