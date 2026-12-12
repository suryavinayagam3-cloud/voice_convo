import React from "react";

const BADGE_STYLES = {
  scheduled: { bg: "var(--info-bg)", color: "var(--info-text)" },
  confirmed: { bg: "var(--success-bg)", color: "var(--success-text)" },
  rescheduled: { bg: "var(--warn-bg)", color: "var(--warn-text)" },
  cancelled: { bg: "var(--error-bg)", color: "var(--error-text)" },
};

export function StatusBadge({ status }) {
  const style = BADGE_STYLES[status] || BADGE_STYLES.scheduled;
  return (
    <span
      style={{
        display: "inline-block",
        padding: "0.25rem 0.65rem",
        borderRadius: 999,
        fontSize: "0.75rem",
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.03em",
        backgroundColor: style.bg,
        color: style.color,
      }}
    >
      {status}
    </span>
  );
}

export function EmptyState({ title, description }) {
  return (
    <div style={{ textAlign: "center", padding: "2.5rem 1rem", color: "var(--text-muted)" }}>
      <div style={{ fontWeight: 600, color: "var(--text)", marginBottom: "0.25rem" }}>{title}</div>
      <div style={{ fontSize: "0.88rem" }}>{description}</div>
    </div>
  );
}
