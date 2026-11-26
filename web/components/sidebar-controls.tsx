"use client";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function SidebarControls({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  useEffect(
    () => setTarget(document.getElementById("controles-laterales")),
    [],
  );
  return target ? createPortal(children, target) : null;
}
