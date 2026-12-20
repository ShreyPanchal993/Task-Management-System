const HTML_ESCAPE_MAP = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
};

export const escapeHtml = (value = "") =>
    String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char]);

const formatDueDate = (dueDate) => {
    if (!dueDate) return "N/A";
    const parsed = new Date(dueDate);
    if (Number.isNaN(parsed.getTime())) return "N/A";
    return parsed.toLocaleDateString("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

export const buildEmailLayout = ({ badge, heading, greeting, bodyHtml, taskUrl, ctaLabel }) => `
<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f3ede4;font-family:Arial,Helvetica,sans-serif;color:#162033;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#fffdf8;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:20px 24px;background:linear-gradient(135deg,#243a9c 0%,#2850d9 60%,#d97757 120%);color:#ffffff;">
          <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;">Trackora</div>
          <div style="font-size:20px;font-weight:700;margin-top:4px;">${escapeHtml(heading)}</div>
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#eef2ff;color:#2850d9;font-size:11px;font-weight:700;">${escapeHtml(badge)}</span>
          <p style="margin:16px 0 8px;font-size:14px;">${greeting}</p>
          <div style="font-size:14px;line-height:1.6;color:#334155;">${bodyHtml}</div>
          ${
              taskUrl
                  ? `<div style="margin-top:22px;">
                      <a href="${escapeHtml(taskUrl)}" style="display:inline-block;padding:11px 20px;background:#2850d9;color:#ffffff;text-decoration:none;border-radius:10px;font-size:13px;font-weight:700;">${escapeHtml(ctaLabel || "Open in Trackora")}</a>
                    </div>`
                  : ""
          }
        </td>
      </tr>
      <tr>
        <td style="padding:14px 24px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
          You can manage email notification preferences in your Trackora Profile settings.
        </td>
      </tr>
    </table>
  </body>
</html>
`;

export const renderTaskAssignedEmail = ({ recipient, task, assignedByName, taskUrl }) => {
    const dueStr = formatDueDate(task.dueDate);
    const safeTitle = escapeHtml(task.title);
    const safeActor = escapeHtml(assignedByName || "An admin");
    const safePriority = escapeHtml(task.priority || "Medium");
    const safeName = escapeHtml(recipient.name || "there");

    return {
        subject: `[Trackora] New task assigned: ${task.title}`,
        text: `Hi ${recipient.name || "there"},\n\n${assignedByName || "An admin"} assigned you to "${task.title}" (Priority: ${task.priority}, Due: ${dueStr}).\n\nOpen task: ${taskUrl}`,
        html: buildEmailLayout({
            badge: `${task.priority || "Medium"} Priority`,
            heading: "New Task Assigned",
            greeting: `Hi <strong>${safeName}</strong>,`,
            bodyHtml: `
                <p style="margin:0 0 12px;"><strong>${safeActor}</strong> assigned you a task in Trackora:</p>
                <div style="padding:14px;border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc;">
                  <div style="font-weight:700;color:#0f172a;font-size:15px;">${safeTitle}</div>
                  <div style="margin-top:6px;font-size:12px;color:#475569;">
                    Priority: <strong>${safePriority}</strong> &middot; Due: <strong>${escapeHtml(dueStr)}</strong>
                    ${typeof task.estimatedHours === "number" ? ` &middot; Est: <strong>${escapeHtml(task.estimatedHours)}h</strong>` : ""}
                  </div>
                </div>
            `,
            taskUrl,
            ctaLabel: "View Task Details",
        }),
    };
};

export const renderBlockerFlaggedEmail = ({ recipient, task, flaggedByName, taskUrl }) => {
    const safeTitle = escapeHtml(task.title);
    const safeActor = escapeHtml(flaggedByName || "A teammate");
    const safeReason = escapeHtml(task.blockerReason || "No reason specified");
    const safeName = escapeHtml(recipient.name || "there");

    return {
        subject: `[Trackora] Task blocked: ${task.title}`,
        text: `Hi ${recipient.name || "there"},\n\n${flaggedByName || "A teammate"} flagged "${task.title}" as Blocked.\nReason: ${task.blockerReason || "N/A"}\n\nInspect task: ${taskUrl}`,
        html: buildEmailLayout({
            badge: "Blocked Alert",
            heading: "Task Flagged as Blocked",
            greeting: `Hi <strong>${safeName}</strong>,`,
            bodyHtml: `
                <p style="margin:0 0 12px;"><strong>${safeActor}</strong> flagged a task as <strong>Blocked</strong>:</p>
                <div style="padding:14px;border:1px solid #fecdd3;border-radius:12px;background:#fff1f2;">
                  <div style="font-weight:700;color:#881337;font-size:15px;">${safeTitle}</div>
                  <div style="margin-top:6px;font-size:13px;color:#9f1239;">Reason: ${safeReason}</div>
                </div>
            `,
            taskUrl,
            ctaLabel: "Inspect & Unblock",
        }),
    };
};

export const renderBlockerResolvedEmail = ({ recipient, task, resolvedByName, taskUrl }) => {
    const safeTitle = escapeHtml(task.title);
    const safeActor = escapeHtml(resolvedByName || "A teammate");
    const safeName = escapeHtml(recipient.name || "there");

    return {
        subject: `[Trackora] Blocker resolved: ${task.title}`,
        text: `Hi ${recipient.name || "there"},\n\n${resolvedByName || "A teammate"} resolved the blocker on "${task.title}". The task is now ${task.status}.\n\nOpen task: ${taskUrl}`,
        html: buildEmailLayout({
            badge: "Unblocked",
            heading: "Blocker Resolved",
            greeting: `Hi <strong>${safeName}</strong>,`,
            bodyHtml: `
                <p style="margin:0 0 12px;"><strong>${safeActor}</strong> resolved the blocker on <strong>${safeTitle}</strong>. Work can now resume (${escapeHtml(task.status)}).</p>
            `,
            taskUrl,
            ctaLabel: "Resume Task",
        }),
    };
};

export const renderDueSoonReminderEmail = ({ recipient, task, taskUrl }) => {
    const dueStr = formatDueDate(task.dueDate);
    const safeTitle = escapeHtml(task.title);
    const safeName = escapeHtml(recipient.name || "there");

    return {
        subject: `[Trackora] Due soon (${dueStr}): ${task.title}`,
        text: `Hi ${recipient.name || "there"},\n\nReminder: "${task.title}" is due on ${dueStr} (${task.progress || 0}% complete).\n\nOpen task: ${taskUrl}`,
        html: buildEmailLayout({
            badge: "24h Due Reminder",
            heading: "Task Due Soon",
            greeting: `Hi <strong>${safeName}</strong>,`,
            bodyHtml: `
                <p style="margin:0 0 12px;">This is a friendly reminder that your assigned task is due soon:</p>
                <div style="padding:14px;border:1px solid #fde68a;border-radius:12px;background:#fffbeb;">
                  <div style="font-weight:700;color:#78350f;font-size:15px;">${safeTitle}</div>
                  <div style="margin-top:6px;font-size:12px;color:#92400e;">
                    Due: <strong>${escapeHtml(dueStr)}</strong> &middot; Progress: <strong>${escapeHtml(task.progress || 0)}%</strong> &middot; Status: <strong>${escapeHtml(task.status)}</strong>
                  </div>
                </div>
            `,
            taskUrl,
            ctaLabel: "Open Task",
        }),
    };
};

export const renderMemberInviteEmail = ({
    inviteeName,
    inviterName,
    role,
    acceptUrl,
    expiresInHours = 24,
}) => {
    const safeInvitee = escapeHtml(inviteeName || "there");
    const safeInviter = escapeHtml(inviterName || "An administrator");
    const safeRole = escapeHtml(role === "admin" ? "Admin" : "Member");

    return {
        subject: "[Trackora] You're invited to join Trackora",
        text: `Hi ${inviteeName || "there"},\n\n${inviterName || "An administrator"} invited you to join Trackora as a ${role === "admin" ? "Admin" : "Member"}.\n\nAccept your invitation: ${acceptUrl}\n\nThis invitation expires in ${expiresInHours} hours.`,
        html: buildEmailLayout({
            badge: "Workspace Invitation",
            heading: "You're Invited to Trackora",
            greeting: `Hi <strong>${safeInvitee}</strong>,`,
            bodyHtml: `
                <p style="margin:0 0 12px;"><strong>${safeInviter}</strong> has invited you to join Trackora as a <strong>${safeRole}</strong>.</p>
                <p style="margin:0 0 14px;">Click the button below to activate your account and set your password.</p>
                <div style="padding:12px 14px;border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc;font-size:12px;color:#475569;">
                  This invitation link is single-use and expires in <strong>${escapeHtml(expiresInHours)} hours</strong>.
                </div>
            `,
            taskUrl: acceptUrl,
            ctaLabel: "Accept Invitation",
        }),
    };
};
