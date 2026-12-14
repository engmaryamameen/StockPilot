import React, { useEffect, useId, useRef } from "react";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import type { Movement } from "../api/types";
import { date } from "./format";

export function Stat({
  icon,
  label,
  value,
  note,
  color,
  onViewAll,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  note: string;
  color: string;
  onViewAll?: () => void;
}) {
  return (
    <div className={`stat card stat-surface-${color}`}>
      <div className={"stat-icon " + color}>{icon}</div>
      <div className="stat-label">{label}</div>
      <strong>{value}</strong>
      <div className="stat-foot">
        <small>{note}</small>
        {onViewAll && (
          <button type="button" className="stat-link" onClick={onViewAll}>
            View all <ArrowRight size={14} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
export function Empty({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="empty">
      <span>{icon}</span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}
export function Status({ status }: { status: string }) {
  return <span className={"status " + status}>{status}</span>;
}
export function MovementRow({ m }: { m: Movement }) {
  return (
    <div className="list-row movement">
      <span className={"product-icon " + (m.delta > 0 ? "mint" : "amber")}>
        {m.delta > 0 ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
      </span>
      <div className="row-main">
        <strong>
          {m.product_name} <span className="muted">· {m.kind}</span>
        </strong>
        <small>
          {m.reason} · {m.actor_name} · {date(m.created_at)}
        </small>
      </div>
      <strong className={m.delta > 0 ? "positive" : "negative"}>
        {m.delta > 0 ? "+" : ""}
        {m.delta}
      </strong>
    </div>
  );
}
export function Modal({
  title,
  onClose,
  children,
  error,
  className,
  open = true,
  returnFocusTo,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  error?: string;
  className?: string;
  open?: boolean;
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {
  const titleId = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(
    typeof document !== "undefined" &&
      document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null,
  );
  useEffect(
    () => () => {
      const target = returnFocus.current;
      if (target?.isConnected) requestAnimationFrame(() => target.focus());
    },
    [],
  );
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="modal-backdrop" />
        <Dialog.Content
          ref={contentRef}
          className={`modal app-modal${className ? ` ${className}` : ""}`}
          aria-labelledby={titleId}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (!returnFocusTo?.current) return;
            event.preventDefault();
            returnFocusTo.current.focus();
          }}
          onOpenAutoFocus={(event) => {
            const field = contentRef.current?.querySelector<HTMLElement>(
              "input, textarea, [role='combobox']",
            );
            if (field) {
              event.preventDefault();
              field.focus({ preventScroll: true });
            }
          }}
        >
          <div className="modal-head">
            <Dialog.Title id={titleId}>{title}</Dialog.Title>
            <Dialog.Close className="icon" aria-label="Close dialog">
              <X size={20} />
            </Dialog.Close>
          </div>
          <div className="modal-body">
            {error && (
              <div className="alert error" role="alert">
                {error}
              </div>
            )}
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const id = useId();
  const child = React.isValidElement<{ id?: string }>(children)
    ? React.cloneElement(children, { id: children.props.id ?? id })
    : children;
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      {child}
    </label>
  );
}
