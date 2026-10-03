"use client";

import * as React from "react";
import { ChevronDownIcon, TriangleAlertIcon } from "lucide-react";

import { Badge } from "@/common-components/ui/badge";
import { Button } from "@/common-components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/common-components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/common-components/ui/dropdown-menu";
import { Input } from "@/common-components/ui/input";
import { Switch } from "@/common-components/ui/switch";
import { PresenceAvatar } from "@/modules/collaboration/components/presence-avatar";
import { useWorkspaceChrome } from "@/modules/shell/state/workspace-chrome";
import { useAccount } from "@/modules/account/components/account-provider";
import { cn } from "@/lib/utils";

import { COLLABORATORS } from "../data/room";

const ROLES = ["Viewer", "Commenter", "Editor"] as const;
type ShareRole = (typeof ROLES)[number];

const ROLE_DESCRIPTION: Record<ShareRole, string> = {
  Viewer: "Read the article",
  Commenter: "Read and comment",
  Editor: "Read, comment and write",
};

function RoleSelect({
  value,
  onChange,
  label,
  variant = "subtle",
}: {
  value: ShareRole;
  onChange: (role: ShareRole) => void;
  label: string;
  variant?: "subtle" | "outline";
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant={variant} />} aria-label={label}>
        {value}
        <ChevronDownIcon aria-hidden="true" className="size-2.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {ROLES.map((role) => (
          <DropdownMenuItem key={role} onClick={() => onChange(role)}>
            <span className="flex flex-col gap-0.5">
              <span className="text-caption text-mist">{role}</span>
              <span className="text-label text-ash">{ROLE_DESCRIPTION[role]}</span>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type ShareArticleDialogProps = {
  articleTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function ShareArticleDialog({ articleTitle, open, onOpenChange }: ShareArticleDialogProps) {
  const account = useAccount();
  const { notify } = useWorkspaceChrome();
  const [inviteRole, setInviteRole] = React.useState<ShareRole>("Editor");
  const [linkRole, setLinkRole] = React.useState<ShareRole>("Viewer");
  const [linkAccess, setLinkAccess] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share Article</DialogTitle>
          <DialogDescription>Invite people to collaborate on “{articleTitle}”</DialogDescription>
        </DialogHeader>

        <form
          className="mt-5 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            onOpenChange(false);
            notify("Invite sent");
          }}
        >
          <Input
            type="email"
            name="invite-email"
            autoComplete="email"
            spellCheck={false}
            aria-label="Invite by email"
            placeholder="Email, comma separated…"
            className="flex-1"
          />
          <RoleSelect
            value={inviteRole}
            onChange={setInviteRole}
            label="Role for invited people"
            variant="outline"
          />
          <Button type="submit" variant="primary" size="lg">
            Invite
          </Button>
        </form>

        <ul className="mt-5 flex flex-col">
          {COLLABORATORS.map(({ person, role, live }) => {
            const isSelf = person.id === account.id;

            return (
              <li key={person.id} className="flex h-12 items-center gap-3">
                <PresenceAvatar person={person} live={live} surface="obsidian" size="lg" />
                <span className="min-w-0 flex-1">
                  <span className="text-caption text-bone block font-medium">
                    {person.name}
                    {isSelf ? <span className="text-ash font-normal"> (you)</span> : null}
                  </span>
                  <span className="text-meta text-ash block truncate">{person.email}</span>
                </span>
                {role === "Owner" ? (
                  <Badge variant="accent">Owner</Badge>
                ) : (
                  <RoleSelect
                    value={role as ShareRole}
                    onChange={() => notify("Role updated")}
                    label={`Role for ${person.name}`}
                  />
                )}
              </li>
            );
          })}
        </ul>

        <div className="border-graphite mt-4 rounded-lg border bg-white/2 p-3">
          <div className="flex items-center gap-3">
            <Switch
              checked={linkAccess}
              onCheckedChange={setLinkAccess}
              aria-label="Anyone with the link"
            />
            <span className="text-caption text-mist flex-1">Anyone with the link</span>
            <RoleSelect value={linkRole} onChange={setLinkRole} label="Role for link access" />
            <Button variant="outline" onClick={() => notify("Link copied")}>
              Copy Link
            </Button>
          </div>

          {linkAccess ? (
            <p
              className={cn("text-meta text-warning mt-2.5 flex items-center gap-1.5")}
              aria-live="polite"
            >
              <TriangleAlertIcon aria-hidden="true" className="size-3" />
              Anyone with this link can {linkRole.toLowerCase()} this article
            </p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { ShareArticleDialog };
