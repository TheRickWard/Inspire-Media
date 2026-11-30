"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { done, fail, type FormState } from "@/lib/form";
import { logoContentType, logoExtension, logoFileProblem } from "@/lib/logo";

const BUCKET = "logos";

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

/** Only the organisation's owners (and Inspire admin) can change its logo. */
async function canChangeLogo(orgId: string): Promise<boolean> {
  const user = await requireUser();
  if (user.isPlatformAdmin) return true;
  const supabase = await createSupabase();
  const { data } = await supabase.rpc("is_org_owner", { org: orgId });
  return data === true;
}

/** Step 1: a one-off link the browser uploads the logo to. */
export async function prepareLogoUpload(orgId: string, fileName: string, sizeBytes: number): Promise<Result<{ uploadUrl: string; path: string; contentType: string }>> {
  const problem = logoFileProblem(fileName, sizeBytes);
  if (problem) return { ok: false, error: problem };
  if (!(await canChangeLogo(orgId))) return { ok: false, error: "Only the organisation's owners can change its logo." };
  const ext = logoExtension(fileName)!;
  const path = `${orgId}/${randomUUID()}.${ext}`;
  const { data, error } = await createAdminSupabase().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "Logo storage isn't ready yet. Has the program logo SQL file been run?" };
  return { ok: true, uploadUrl: data.signedUrl, path, contentType: logoContentType(ext) };
}

/** Step 2: use the uploaded logo, and remove the old one. */
export async function finishLogoUpload(orgId: string, path: string): Promise<Result<{ message: string }>> {
  if (!(await canChangeLogo(orgId))) return { ok: false, error: "Only the organisation's owners can change its logo." };
  const objectName = path.slice(orgId.length + 1);
  if (!path.startsWith(`${orgId}/`) || objectName.includes("/")) return { ok: false, error: "That upload doesn't match this organisation." };

  const admin = createAdminSupabase();
  const { data: files } = await admin.storage.from(BUCKET).list(orgId, { limit: 100, search: objectName });
  if (!files?.some((f) => f.name === objectName && Number(f.metadata?.size ?? 0) > 0)) return { ok: false, error: "The upload didn't finish. Please try again." };

  const { data: org } = await admin.from("organisations").select("logo_path").eq("id", orgId).single();
  const { error } = await admin.from("organisations").update({ logo_path: path }).eq("id", orgId);
  if (error) return { ok: false, error: "We couldn't save the logo. Please try again." };
  if (org?.logo_path && org.logo_path !== path) await admin.storage.from(BUCKET).remove([org.logo_path]);
  return { ok: true, message: "Logo saved. It now appears on your printable programs." };
}

export async function removeLogo(orgId: string): Promise<FormState> {
  if (!(await canChangeLogo(orgId))) return fail("Only the organisation's owners can change its logo.");
  const admin = createAdminSupabase();
  const { data: org } = await admin.from("organisations").select("logo_path").eq("id", orgId).single();
  if (!org?.logo_path) return done("There's no logo to remove.");
  const { error } = await admin.from("organisations").update({ logo_path: null }).eq("id", orgId);
  if (error) return fail("We couldn't remove the logo. Please try again.");
  await admin.storage.from(BUCKET).remove([org.logo_path]);
  refresh();
  return done("Logo removed.");
}

// ---------------------------------------------------------------- section sponsor logos

/** The section's competition, if the signed-in person organises it. */
async function canChangeSection(sectionId: string): Promise<boolean> {
  await requireUser();
  const supabase = await createSupabase();
  const { data: section } = await supabase.from("sections").select("event_id").eq("id", sectionId).maybeSingle();
  if (!section) return false;
  const { data } = await supabase.rpc("can_manage_event", { ev: section.event_id });
  return data === true;
}

export async function prepareSponsorLogoUpload(sectionId: string, fileName: string, sizeBytes: number): Promise<Result<{ uploadUrl: string; path: string; contentType: string }>> {
  const problem = logoFileProblem(fileName, sizeBytes);
  if (problem) return { ok: false, error: problem };
  if (!(await canChangeSection(sectionId))) return { ok: false, error: "Only the competition's organisers can change a sponsor logo." };
  const ext = logoExtension(fileName)!;
  const path = `sponsors/${sectionId}/${randomUUID()}.${ext}`;
  const { data, error } = await createAdminSupabase().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "Logo storage isn't ready yet. Has the program logo SQL file been run?" };
  return { ok: true, uploadUrl: data.signedUrl, path, contentType: logoContentType(ext) };
}

export async function finishSponsorLogoUpload(sectionId: string, path: string): Promise<Result<{ message: string }>> {
  if (!(await canChangeSection(sectionId))) return { ok: false, error: "Only the competition's organisers can change a sponsor logo." };
  const folder = `sponsors/${sectionId}`;
  const objectName = path.slice(folder.length + 1);
  if (!path.startsWith(`${folder}/`) || objectName.includes("/")) return { ok: false, error: "That upload doesn't match this section." };

  const admin = createAdminSupabase();
  const { data: files } = await admin.storage.from(BUCKET).list(folder, { limit: 100, search: objectName });
  if (!files?.some((f) => f.name === objectName && Number(f.metadata?.size ?? 0) > 0)) return { ok: false, error: "The upload didn't finish. Please try again." };

  const { data: section } = await admin.from("sections").select("sponsor_logo_path").eq("id", sectionId).single();
  const { error } = await admin.from("sections").update({ sponsor_logo_path: path }).eq("id", sectionId);
  if (error) return { ok: false, error: "We couldn't save the sponsor logo. Has the section sponsors SQL file been run?" };
  if (section?.sponsor_logo_path && section.sponsor_logo_path !== path) await admin.storage.from(BUCKET).remove([section.sponsor_logo_path]);
  return { ok: true, message: "Sponsor logo saved." };
}

export async function removeSponsorLogo(sectionId: string): Promise<FormState> {
  if (!(await canChangeSection(sectionId))) return fail("Only the competition's organisers can change a sponsor logo.");
  const admin = createAdminSupabase();
  const { data: section } = await admin.from("sections").select("sponsor_logo_path").eq("id", sectionId).single();
  if (!section?.sponsor_logo_path) return done("There's no sponsor logo to remove.");
  const { error } = await admin.from("sections").update({ sponsor_logo_path: null }).eq("id", sectionId);
  if (error) return fail("We couldn't remove the sponsor logo. Please try again.");
  await admin.storage.from(BUCKET).remove([section.sponsor_logo_path]);
  refresh();
  return done("Sponsor logo removed.");
}
