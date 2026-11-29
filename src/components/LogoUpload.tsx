"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { finishLogoUpload, prepareLogoUpload } from "@/app/org/logo-actions";
import { logoFileProblem } from "@/lib/logo";
import { uploadToSignedUrl } from "@/lib/upload-client";
import { buttonSecondary } from "@/components/ui";

/** Organisation owner: upload or replace the company logo. */
export function LogoUpload({ orgId, hasLogo }: { orgId: string; hasLogo: boolean }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function upload(file: File) {
    setMessage(null);
    const problem = logoFileProblem(file.name, file.size);
    if (problem) return setMessage({ kind: "error", text: problem });
    setProgress(0);
    try {
      const prep = await prepareLogoUpload(orgId, file.name, file.size);
      if (!prep.ok) throw new Error(prep.error);
      await uploadToSignedUrl(prep.uploadUrl, file, prep.contentType, setProgress);
      const result = await finishLogoUpload(orgId, prep.path);
      if (!result.ok) throw new Error(result.error);
      setMessage({ kind: "ok", text: result.message });
      router.refresh();
    } catch (e) {
      setMessage({ kind: "error", text: e instanceof Error ? e.message : "Something went wrong. Please try again." });
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <input ref={inputRef} type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      <button type="button" className={buttonSecondary} disabled={progress !== null} onClick={() => inputRef.current?.click()}>
        {progress !== null ? `Uploading… ${progress}%` : hasLogo ? "Replace logo" : "Upload logo"}
      </button>
      {message && <p role={message.kind === "error" ? "alert" : "status"} className={`text-sm font-medium ${message.kind === "error" ? "text-red-700" : "text-emerald-700"}`}>{message.text}</p>}
    </div>
  );
}
