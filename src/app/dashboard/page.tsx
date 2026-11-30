import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createSupabase } from "@/lib/supabase/server";
import { formatDateRange } from "@/lib/format";
import { button, buttonSecondary, card, h1, h2, link, muted } from "@/components/ui";

async function Dashboard() {
  const user = await requireUser();
  const supabase = await createSupabase();
  const { data: memberships } = await supabase
    .from("organisation_members")
    .select("role, organisations(id, name)")
    .eq("user_id", user.id);

  // Competitions this person has entries in, for the "Programs" box.
  const { data: entered } = await supabase
    .from("entries")
    .select("events(id, name, starts_on, ends_on, schedule_public)")
    .eq("entered_by", user.id);
  const programEvents = [...new Map((entered ?? []).flatMap((e) => (e.events ? [[e.events.id, e.events] as const] : []))).values()]
    .sort((a, b) => a.starts_on.localeCompare(b.starts_on));

  const orgs = (memberships ?? []).flatMap((m) => (m.organisations ? [{ ...m.organisations, role: m.role }] : []));

  return (
    <div className="space-y-8">
      <div>
        <h1 className={h1}>Welcome{user.fullName ? `, ${user.fullName}` : ""}</h1>
        <p className={muted}>{user.email}</p>
      </div>

      {user.isPlatformAdmin && (
        <section className={card}>
          <h2 className={h2}>Inspire Media Admin</h2>
          <p className="mt-1 text-sm text-slate-600">Set up organisers and give people access.</p>
          <Link href="/admin" className={`${link} mt-2 inline-block text-sm font-medium`}>Open admin →</Link>
        </section>
      )}

      {orgs.length > 0 && (
        <section className="space-y-3">
          <h2 className={h2}>Your Organisations</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {orgs.map((o) => (
              <li key={o.id} className={card}>
                <Link href={`/org/${o.id}`} className={`${link} text-lg font-semibold`}>{o.name}</Link>
                <p className={muted}>{o.role === "owner" ? "Owner" : "Staff"}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <div className={card}>
          <h2 className={h2}>My Dancers</h2>
          <p className="mt-1 text-sm text-slate-600">Add your dancers once, then enter them in any competition.</p>
          <Link href="/dancers" className={`${link} mt-2 inline-block text-sm font-medium`}>Manage dancers →</Link>
        </div>
        <div className={card}>
          <h2 className={h2}>Enter a Competition</h2>
          <p className="mt-1 text-sm text-slate-600">See which competitions are taking entries and fill your cart.</p>
          <Link href="/enter" className={`${link} mt-2 inline-block text-sm font-medium`}>Enter now →</Link>
        </div>
      </section>

      {programEvents.length > 0 && (
        <section className={`${card} space-y-3`}>
          <h2 className={h2}>Competition Programs</h2>
          <p className="text-sm text-slate-600">The running order for each competition you have entries in, to print or save as PDF.</p>
          <ul className="divide-y divide-slate-100">
            {programEvents.map((ev) => (
              <li key={ev.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <div>
                  <p className="font-medium">{ev.name}</p>
                  <p className="text-sm text-slate-600">{formatDateRange(ev.starts_on, ev.ends_on)}</p>
                </div>
                {ev.schedule_public ? (
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/events/${ev.id}/program`} target="_blank" rel="noopener" className={buttonSecondary}>View program</Link>
                    <a href={`/events/${ev.id}/program?print=1`} target="_blank" rel="noopener" className={button}>Print program</a>
                  </div>
                ) : (
                  <p className={muted}>The organiser hasn&apos;t published the program yet.</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={card}>
        <h2 className={h2}>My Entries and Receipts</h2>
        <p className="mt-1 text-sm text-slate-600">Upload music for each paid entry, listen to and download adjudicators&apos; critiques, and print receipts.</p>
        <div className="mt-2 flex flex-wrap gap-4 text-sm font-medium">
          <Link href="/my-entries" className={link}>My entries, music and critiques →</Link>
          <Link href="/receipts" className={link}>My receipts →</Link>
        </div>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className={muted}>Loading…</p>}>
      <Dashboard />
    </Suspense>
  );
}
