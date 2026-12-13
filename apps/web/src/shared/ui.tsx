import React from "react";
import { ArrowDownLeft, ArrowUpRight, X } from "lucide-react";
import type { Movement } from "../api/types";
import { date } from "./format";

export function Stat({
  icon,
  label,
  value,
  note,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  note: string;
  color: string;
}) {
  return (
    <div className="stat card">
      <div className={"stat-icon " + color}>{icon}</div>
      <div className="stat-label">{label}</div>
      <strong>{value}</strong>
      <small>{note}</small>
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
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  error?: string;
}) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {error && <div className="alert error">{error}</div>}
        {children}
      </div>
    </div>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
