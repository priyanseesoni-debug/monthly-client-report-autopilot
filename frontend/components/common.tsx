import {
  Flower2,
  Utensils,
  Dumbbell,
  Layers,
  ShoppingBag,
  Building2,
  CheckCircle2,
  AlertTriangle,
  Clock3,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { Button as B } from "./ui/button";
import type { Client, Data } from "../types";
import type { Store } from "../services/store";
export type Context = {
  db: Store;
  data: Data;
  go: (path: string) => void;
  update: (event?: string) => void;
  start: (clients: Client[], mode?: string, force?: boolean) => void;
  popup: (name: string, c?: Client) => void;
  busy: boolean;
};
export function Badge({ text }: { text: string }) {
  const color = /Failed|Invalid|Blocked|Missing/.test(text)
    ? "red"
    : /Approved|Exported|Verified|Healthy|^Completed$/.test(text)
      ? "green"
      : /Attention|Warning|outage|Changes|warnings/.test(text)
        ? "orange"
        : /Pending|Running/.test(text)
          ? "blue"
          : "gray";
  const Icon =
    color === "green"
      ? CheckCircle2
      : color === "orange" || color === "red"
        ? AlertTriangle
        : Clock3;
  return (
    <span className={"pill " + color}>
      <Icon size={13} />
      {text}
    </span>
  );
}
export function Identity({ c }: { c: Client }) {
  const i = [
    "bloomnest",
    "urbanbite",
    "fitsphere",
    "techbridge",
    "glowcart",
  ].indexOf(c.id);
  const I = [Flower2, Utensils, Dumbbell, Layers, ShoppingBag][i] || Building2;
  return (
    <span className="row identity">
      <i className={["green", "orange", "blue", "violet", "pink"][i] || "gray"}>
        <I size={19} />
      </i>
      <span>
        <strong>{c.name}</strong>
        <small>{c.industry}</small>
      </span>
    </span>
  );
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <div className="between">
        <h2>{title}</h2>
        <B variant="ghost" onClick={close} aria-label="Close">
          <X />
        </B>
      </div>
      {children}
    </dialog>
  );
}
export function Heading({
  title,
  sub,
  children,
}: {
  title: string;
  sub: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="between heading">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      <div className="row wrap">{children}</div>
    </div>
  );
}
