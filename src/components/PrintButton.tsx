"use client";

import { useEffect } from "react";
import { buttonSecondary } from "@/components/ui";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${buttonSecondary} print:hidden`}>
      Print or save as PDF
    </button>
  );
}

/** Opens the print window once the page (and its logos) has loaded. Used by the "Print program" buttons. */
export function AutoPrint() {
  useEffect(() => {
    const go = () => setTimeout(() => window.print(), 300);
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => window.removeEventListener("load", go);
  }, []);
  return null;
}
