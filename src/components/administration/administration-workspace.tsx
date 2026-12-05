"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Building2,
  KeyRound,
  Plug,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/badge";
import { SummaryStrip } from "@/components/ui/summary-strip";
import { DemoNote } from "@/components/ui/demo-note";
import { DeferredDialog } from "@/components/ui/deferred-dialog";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import {
  PERMISSION_LEVEL_META,
  PERMISSION_MODULES,
  type MemberSummary,
} from "@/lib/data/administration";
import type {
  IntegrationStatus,
  PermissionLevel,
  SecurityChecklistItem,
  WorkspaceMember,
  WorkspaceProfile,
  WorkspaceRole,
} from "@/lib/data/types";

type Deferred = { title: string; description: string; capability: string };

const MEMBER_STATUS: Record<WorkspaceMember["status"], { label: string; tone: "positive" | "warning" | "neutral" }> = {
  active: { label: "Active", tone: "positive" },
  invited: { label: "Invited", tone: "warning" },
  suspended: { label: "Suspended", tone: "neutral" },
};

const INTEGRATION_STATUS: Record<IntegrationStatus["status"], { label: string; tone: "positive" | "warning" | "neutral" }> = {
  connected: { label: "Connected", tone: "positive" },
  planned: { label: "Planned", tone: "warning" },
  not_configured: { label: "Not configured", tone: "neutral" },
};

export function AdministrationWorkspace({
  profile,
  members,
  roles,
  matrix,
  memberCounts,
  summary,
  integrations,
  securityChecklist,
}: {
  profile: WorkspaceProfile;
  members: WorkspaceMember[];
  roles: WorkspaceRole[];
  matrix: Record<string, Record<string, PermissionLevel>>;
  memberCounts: Record<string, number>;
  summary: MemberSummary;
  integrations: IntegrationStatus[];
  securityChecklist: SecurityChecklistItem[];
}) {
  const [deferred, setDeferred] = useState<Deferred | null>(null);

  return (
    <div className="space-y-5">
      <SummaryStrip
        items={[
          { label: "Members", value: summary.total, tone: "info" },
          { label: "Active", value: summary.active, tone: "positive" },
          { label: "Invited", value: summary.invited, tone: "warning" },
          { label: "Suspended", value: summary.suspended, tone: "neutral" },
          { label: "Roles", value: roles.length, tone: "info" },
          { label: "Modules governed", value: PERMISSION_MODULES.length, tone: "info" },
        ]}
      />

      <DemoNote tone="warning">
        Administration is a demonstration. Roles and permissions are a design reference only —
        <strong className="font-semibold"> not an access-control boundary</strong>. No real authorization exists.
      </DemoNote>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Workspace profile */}
        <Card className="min-w-0 p-5">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-md bg-forest-tint text-forest">
              <Building2 aria-hidden strokeWidth={1.6} className="size-4" />
            </span>
            <h2 className="text-ui font-semibold text-ink-2">Workspace profile</h2>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-caption">
            <Field label="Display name" value={profile.name} />
            <Field label="Legal name" value={profile.legalName} />
            <Field label="Workspace ID" value={profile.workspaceId} mono />
            <Field label="Region" value={profile.region} />
            <Field label="Plan" value={profile.plan} />
            <Field label="Reporting currency" value={profile.reportingCurrency} />
            <Field label="Created" value={formatDate(profile.createdAt)} />
            <Field label="Data residency" value={profile.dataResidency} />
          </dl>
        </Card>

        {/* Security posture */}
        <Card className="min-w-0 p-5">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-md bg-surface-sunken text-muted">
              <ShieldCheck aria-hidden strokeWidth={1.6} className="size-4" />
            </span>
            <h2 className="text-ui font-semibold text-ink-2">Security posture</h2>
          </div>
          <ul className="mt-3 space-y-2">
            {securityChecklist.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 border-b border-line pb-2 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-label font-medium text-ink-2">{item.label}</p>
                  <p className="text-[11px] text-faint">{item.note}</p>
                </div>
                <StatusPill tone={item.status === "implemented_ui" ? "positive" : "warning"} withDot={false} className="shrink-0">
                  {item.status === "implemented_ui" ? "UI implemented" : "Pending backend"}
                </StatusPill>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Members */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <div className="flex items-center gap-2">
            <Users aria-hidden strokeWidth={1.7} className="size-4 text-faint" />
            <h2 className="text-ui font-semibold text-ink-2">Members</h2>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setDeferred({
                title: "Member invitations are not available yet",
                description: "Inviting members, sending emails and provisioning accounts requires authentication and email delivery, which are not implemented in this demonstration.",
                capability: "Member invitation",
              })
            }
          >
            <UserPlus aria-hidden strokeWidth={1.8} />
            Invite member
          </Button>
        </div>
        <div className="scroll-slim overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <caption className="sr-only">Workspace members (synthetic)</caption>
            <thead>
              <tr className="bg-surface-sunken">
                {["Member", "Role", "Status", "MFA", "Last active"].map((h) => (
                  <th key={h} scope="col" className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-t border-line">
                  <td className="px-4 py-2.5">
                    <p className="text-label font-medium text-ink-2">{m.name}</p>
                    <p className="text-[11px] text-faint">{m.email}</p>
                  </td>
                  <td className="px-4 py-2.5 text-caption text-body">{m.role}</td>
                  <td className="px-4 py-2.5">
                    <StatusPill tone={MEMBER_STATUS[m.status].tone}>{MEMBER_STATUS[m.status].label}</StatusPill>
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusPill tone={m.mfa ? "positive" : "warning"} withDot={false}>{m.mfa ? "Enabled" : "Off"}</StatusPill>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-caption text-muted">{formatDate(m.lastActive)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Roles */}
      <Card className="p-5">
        <h2 className="text-ui font-semibold text-ink-2">Role catalogue</h2>
        <p className="mt-0.5 text-[11px] text-faint">Intended roles for the workspace. Design reference only.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {roles.map((r) => (
            <li key={r.id} className="rounded-md border border-line px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-label font-semibold text-ink-2">{r.name}</p>
                <span className="text-[11px] text-faint">{memberCounts[r.name] ?? 0} member{(memberCounts[r.name] ?? 0) === 1 ? "" : "s"}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">{r.description}</p>
            </li>
          ))}
        </ul>
      </Card>

      {/* Permission matrix */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound aria-hidden strokeWidth={1.7} className="size-4 text-faint" />
            <h2 className="text-ui font-semibold text-ink-2">Role–permission matrix</h2>
          </div>
          <StatusPill tone="warning" withDot={false}>Design reference · not enforced</StatusPill>
        </div>
        <div className="scroll-slim overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <caption className="sr-only">Intended role access per module. Design reference only; not enforced.</caption>
            <thead>
              <tr className="bg-surface-sunken">
                <th scope="col" className="sticky left-0 z-10 bg-surface-sunken px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Role</th>
                {PERMISSION_MODULES.map((m) => (
                  <th key={m} scope="col" className="whitespace-nowrap px-3 py-2.5 text-center text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-surface px-4 py-2.5 text-left text-label font-medium text-ink-2">{r.name}</th>
                  {PERMISSION_MODULES.map((m) => {
                    const level = matrix[r.id]?.[m] ?? "none";
                    const meta = PERMISSION_LEVEL_META[level];
                    return (
                      <td key={m} className="px-3 py-2.5 text-center">
                        <span
                          className={cn(
                            "inline-flex min-w-[3.5rem] items-center justify-center rounded-sm px-1.5 py-0.5 text-[10.5px] font-medium ring-1 ring-inset",
                            level === "none"
                              ? "text-faint ring-line"
                              : level === "full"
                                ? "bg-sage text-[color:var(--color-sage-ink)] ring-[#cadac9]"
                                : level === "approve"
                                  ? "bg-brass-soft text-brass-ink ring-[#e3d5b6]"
                                  : "bg-info-soft text-[color:var(--color-info-ink)] ring-[#cfdcdf]",
                          )}
                        >
                          {meta.short}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-line px-5 py-2.5 text-[11px] text-faint">
          Legend: Full control · Manage · Edit · View · Approve · — (no access). Intended design only.
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Integrations */}
        <Card className="min-w-0 p-5">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-md bg-surface-sunken text-muted">
              <Plug aria-hidden strokeWidth={1.6} className="size-4" />
            </span>
            <h2 className="text-ui font-semibold text-ink-2">Integrations</h2>
          </div>
          <ul className="mt-3 space-y-2">
            {integrations.map((i) => (
              <li key={i.id} className="flex items-start justify-between gap-3 border-b border-line pb-2 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-label font-medium text-ink-2">{i.name}</p>
                  <p className="text-[11px] text-faint">{i.category} · {i.note}</p>
                </div>
                <StatusPill tone={INTEGRATION_STATUS[i.status].tone} withDot={false} className="shrink-0">
                  {INTEGRATION_STATUS[i.status].label}
                </StatusPill>
              </li>
            ))}
          </ul>
        </Card>

        {/* Environment metadata + deferred save */}
        <Card className="min-w-0 p-5">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-md bg-surface-sunken text-muted">
              <BadgeCheck aria-hidden strokeWidth={1.6} className="size-4" />
            </span>
            <h2 className="text-ui font-semibold text-ink-2">Environment</h2>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-caption">
            <Field label="Workspace" value={profile.workspaceId} mono />
            <Field label="Region" value={profile.region} />
            <Field label="Data residency" value={profile.dataResidency} />
            <Field label="Plan" value={profile.plan} />
          </dl>
          <div className="mt-4 border-t border-line pt-3">
            <p className="text-[11px] text-faint">
              Workspace configuration changes (identity, security policy, role assignments) require a
              backend and are not editable in this demonstration.
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-2"
              onClick={() =>
                setDeferred({
                  title: "Configuration changes require a backend",
                  description: "Editing workspace settings, roles and security policy is not available in this front-end demonstration. These will be persisted server-side in Workstream 4.",
                  capability: "Workspace configuration",
                })
              }
            >
              Edit configuration
            </Button>
          </div>
        </Card>
      </div>

      <DeferredDialog
        open={deferred !== null}
        onOpenChange={(o) => {
          if (!o) setDeferred(null);
        }}
        title={deferred?.title ?? ""}
        description={deferred?.description ?? ""}
        capability={deferred?.capability}
      />
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-faint">{label}</dt>
      <dd className={mono ? "mt-0.5 font-mono text-[11px] text-body" : "mt-0.5 font-medium text-body"}>{value}</dd>
    </div>
  );
}
