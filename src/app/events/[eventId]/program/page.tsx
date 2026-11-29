import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createSupabase } from "@/lib/supabase/server";
import { formatDate, formatDateRange, sectionLabel } from "@/lib/format";
import { formatTime, groupProgram } from "@/lib/reports";
import { PrintButton } from "@/components/PrintButton";
import { buttonSecondary, link, muted } from "@/components/ui";

// The printable program. Anyone can see a published competition's program;
// its organisers can also print a draft (the security rules decide).
const PLACINGS = ["1st", "2nd", "3rd", "HC", "HC"];

async function PrintableProgram({ params, searchParams }: { params: Promise<{ eventId: string }>; searchParams: Promise<{ placings?: string }> }) {
  const { eventId } = await params;
  const wantsPlacings = (await searchParams).placings === "1";
  const supabase = await createSupabase();
  const { data: event } = await supabase
    .from("events")
    .select("id, name, status, schedule_public, starts_on, ends_on, venue_name, venue_address")
    .eq("id", eventId)
    .maybeSingle();
  if (!event) notFound();
  // Until the organiser shows the schedule, only they can see the program.
  const { data: canManage } = await supabase.rpc("can_manage_event", { ev: eventId });
  // The placings version (boxes to write 1st, 2nd, 3rd, HC, HC under each section) is for organisers only.
  const placings = wantsPlacings && canManage === true;
  if (!event.schedule_public && !canManage) {
    return (
      <div className="mx-auto max-w-2xl space-y-3">
        <h1 className="text-2xl font-bold text-brand-ink">{event.name}</h1>
        <p className="text-slate-700">The program (section numbers, days and times) will be published once it&apos;s set.</p>
        <p className={muted}><Link href={`/events/${event.id}`} className={link}>Back to the competition</Link></p>
      </div>
    );
  }

  const { data: entries } = await supabase
    .from("entries")
    .select("item_number, performer_name, studio_name, status, position, sections(code, name, position, max_dancers, event_sessions(id, name, session_date, starts_at, position))")
    .eq("event_id", eventId)
    .order("position");
  const sessions = groupProgram(entries ?? []);
  const { data: logoPath } = await supabase.rpc("event_logo_path", { ev: eventId });
  const logo = logoPath ? supabase.storage.from("logos").getPublicUrl(logoPath).data.publicUrl : null;
  const count = sessions.reduce((n, s) => n + s.sections.reduce((m, x) => m + x.entries.length, 0), 0);

  return (
    <div className="mx-auto max-w-4xl space-y-6 bg-white print:max-w-none">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className={muted}><Link href={`/events/${event.id}`} className={link}>Back to the competition</Link></p>
        <div className="flex flex-wrap items-center gap-3">
          {canManage && (
            <Link href={placings ? `/events/${event.id}/program` : `/events/${event.id}/program?placings=1`} className={buttonSecondary}>
              {placings ? "Program without placings" : "Program with placings"}
            </Link>
          )}
          <PrintButton />
        </div>
      </div>
      {!event.schedule_public && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800 print:hidden">
          Competitors can&apos;t see this program yet. Turn on &quot;Program details for competitors&quot; on the Details tab when it&apos;s ready.
        </p>
      )}
      {event.status !== "published" && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800 print:hidden">
          This competition is a draft. Only your organisation can see this program until you publish it.
        </p>
      )}

      {/* The logo sits in the table's header row, which browsers repeat at the top of every printed page. */}
      <table className="w-full border-collapse">
        {logo && (
          <thead>
            <tr>
              <td className="pb-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- organiser's uploaded logo, any size */}
                <img src={logo} alt="" className="h-16 w-auto max-w-[45%] object-contain object-left" />
              </td>
            </tr>
          </thead>
        )}
        <tbody>
          <tr>
            <td className="space-y-6 p-0">
          <header className="border-b-2 border-brand-ink pb-3 text-center">
            <h1 className="text-2xl font-bold text-brand-ink">{event.name}</h1>
            <p className="text-slate-700">{formatDateRange(event.starts_on, event.ends_on)}</p>
            {event.venue_name && <p className="text-sm text-slate-600">{event.venue_name}{event.venue_address && `, ${event.venue_address}`}</p>}
            <p className="mt-1 text-xs text-slate-500">{placings ? "Organiser's program with placings" : "Program"} · {count} {count === 1 ? "item" : "items"} · subject to change</p>
          </header>

          {sessions.length === 0 && <p className={muted}>The program hasn&apos;t been set yet.</p>}

          {sessions.map((s) => (
            <section key={s.key} className="space-y-4 break-inside-auto">
              <h2 className="break-after-avoid rounded bg-brand-purple/10 px-3 py-1.5 text-lg font-semibold text-brand-ink print:bg-slate-100">
                {s.name}
                {(s.date || s.startsAt) && (
                  <span className="ml-2 text-sm font-normal text-slate-600">
                    {[formatDate(s.date), s.startsAt ? `from ${formatTime(s.startsAt)}` : ""].filter(Boolean).join(", ")}
                  </span>
                )}
              </h2>
              {s.sections.map((sec, i) => {
                // Solos show the dancer's name only, never their studio (Rick's rule).
                const solo = sec.entries[0]?.sections?.max_dancers === 1 || /\bsolos?\b/i.test(sec.name);
                return (
                <div key={`${sec.code}-${i}`} className="break-inside-avoid">
                  {/* The section title is in the table's header, so it's repeated if a long section runs onto the next page. */}
                  <table className="w-full table-fixed text-sm">
                    <colgroup>
                      <col className="w-20" />
                      <col className={solo ? "" : "w-[52%]"} />
                      {!solo && <col />}
                    </colgroup>
                    <thead>
                      <tr>
                        <th colSpan={solo ? 2 : 3} className="border-b-2 border-slate-400 pb-1 pt-1 text-left text-base font-semibold text-brand-ink">
                          {sectionLabel(sec, { prefix: true })}
                        </th>
                      </tr>
                      <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                        <th className="py-1 pr-2 font-medium">Item No.</th>
                        <th className="py-1 pr-2 font-medium">Competitor</th>
                        {!solo && <th className="py-1 font-medium">Studio</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {sec.entries.map((e, j) => (
                        <tr key={j} className="border-b border-slate-100 last:border-0">
                          <td className="py-1 pr-2 align-top font-semibold tabular-nums">{e.item_number ?? "–"}</td>
                          <td className="py-1 pr-2 align-top">{e.performer_name}</td>
                          {!solo && <td className="py-1 align-top text-slate-600">{e.studio_name !== e.performer_name ? e.studio_name : ""}</td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {placings && (
                    <div className="mt-2 grid grid-cols-5 gap-2 rounded border border-slate-400 p-2 text-sm">
                      {PLACINGS.map((place, k) => (
                        <div key={k} className="flex items-end gap-1">
                          <span className="font-semibold">{place}</span>
                          <span className="h-6 flex-1 border-b border-slate-500" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                );
              })}
            </section>
          ))}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default function PrintableProgramPage({ params, searchParams }: PageProps<"/events/[eventId]/program">) {
  return (
    <Suspense fallback={<p className={muted}>Loading…</p>}>
      <PrintableProgram params={params} searchParams={searchParams as Promise<{ placings?: string }>} />
    </Suspense>
  );
}
