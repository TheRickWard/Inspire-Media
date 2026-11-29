import Link from "next/link";
import { Suspense } from "react";
import { loadManagedEvent } from "@/lib/access";
import { ActionForm } from "@/components/ActionForm";
import { EventFields } from "@/components/EventFields";
import { EventNav } from "@/components/EventNav";
import { buttonSecondary, card, h2, link, muted } from "@/components/ui";
import { setEntriesOverride, setEventStatus, setSchedulePublic, updateEvent } from "@/app/org/actions";
import { entriesStatus } from "@/lib/entries";
import { todayInSydney } from "@/lib/format";

async function EventDetails({ params }: { params: Promise<{ orgId: string; eventId: string }> }) {
  const { orgId, eventId } = await params;
  const { supabase, org, event } = await loadManagedEvent(orgId, eventId);
  const [{ count: items }, { count: scratched }, { count: sections }] = await Promise.all([
    supabase.from("entries").select("id", { count: "exact", head: true }).eq("event_id", eventId),
    supabase.from("entries").select("id", { count: "exact", head: true }).eq("event_id", eventId).eq("status", "scratched"),
    supabase.from("sections").select("id", { count: "exact", head: true }).eq("event_id", eventId),
  ]);
  const published = event.status === "published";
  const entries = entriesStatus(event, todayInSydney());
  const override = event.entries_override;

  return (
    <div className="space-y-6">
      <EventNav orgId={orgId} orgName={org.name} event={event} current="details" />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className={card}><p className={muted}>Sections</p><p className="text-2xl font-bold">{sections ?? 0}</p></div>
        <div className={card}><p className={muted}>Items in program</p><p className="text-2xl font-bold">{items ?? 0}</p></div>
        <div className={card}><p className={muted}>Scratched</p><p className="text-2xl font-bold">{scratched ?? 0}</p></div>
      </div>

      <section className={`${card} space-y-3`}>
        <h2 className={h2}>Public Page</h2>
        <p className="text-sm text-slate-600">
          {published ? (
            <>Anyone can see the event details and program overview at <Link href={`/events/${eventId}`} className={link}>the public event page</Link>.</>
          ) : (
            <>This event is a draft. Only your organisation can see it.</>
          )}
        </p>
        <div className="flex flex-wrap gap-3">
          <ActionForm
            action={setEventStatus.bind(null, orgId, eventId, published ? "draft" : "published")}
            submitLabel={published ? "Unpublish" : "Publish event"}
            pendingLabel="Saving…"
            className=""
            buttonClassName={buttonSecondary}
          />
          <a href={`/org/${orgId}/events/${eventId}/export`} className={buttonSecondary}>
            Download program CSV (for playback and critiques)
          </a>
          <Link href={`/events/${eventId}/program`} target="_blank" rel="noopener" className={buttonSecondary}>
            Printable program
          </Link>
        </div>
      </section>

      <section className={`${card} space-y-3`}>
        <h2 className={h2}>Program Details for Competitors</h2>
        <p className="text-sm">
          {event.schedule_public ? (
            <><span className="font-semibold text-emerald-700">Shown.</span> Competitors can see section numbers, sessions (days and times), item numbers and the printable program.</>
          ) : (
            <><span className="font-semibold text-slate-700">Hidden.</span> Competitors see each section&apos;s name, ages and fee only, so you can number sections and set days and times after entries close. You always see everything.</>
          )}
        </p>
        <ActionForm
          action={setSchedulePublic.bind(null, orgId, eventId, !event.schedule_public)}
          submitLabel={event.schedule_public ? "Hide from competitors" : "Show to competitors"}
          pendingLabel="Saving…"
          className=""
          buttonClassName={buttonSecondary}
          confirmText={event.schedule_public ? undefined : "Show section numbers, sessions, times and item numbers to competitors now?"}
        />
      </section>

      <section className={`${card} space-y-3`}>
        <h2 className={h2}>Online Entries</h2>
        <p className="text-sm">
          <span className={entries.open ? "font-semibold text-emerald-700" : "font-semibold text-slate-700"}>{entries.message}.</span>{" "}
          {override === "auto"
            ? "Entries open and close by themselves on the dates in the event details."
            : "You've set this by hand, so the dates are being ignored."}
          {!published && " Competitors can only enter once the event is published."}
        </p>
        <ActionForm action={setEntriesOverride.bind(null, orgId, eventId)} submitLabel="Save">
          <fieldset className="space-y-2 text-sm">
            <legend className="sr-only">When entries are open</legend>
            {[
              ["auto", "Use the open and close dates (automatic)"],
              ["open", "Open entries now, whatever the dates say"],
              ["closed", "Close entries now, whatever the dates say"],
            ].map(([value, text]) => (
              <label key={value} className="flex items-center gap-2">
                <input type="radio" name="entries_override" value={value} defaultChecked={override === value} className="h-4 w-4 accent-brand-purple" />
                {text}
              </label>
            ))}
          </fieldset>
        </ActionForm>
      </section>

      <section className={card}>
        <h2 className={`${h2} mb-4`}>Event Details</h2>
        <ActionForm action={updateEvent.bind(null, orgId, eventId)} submitLabel="Save details">
          <EventFields values={event} />
        </ActionForm>
      </section>
    </div>
  );
}

export default function EventPage({ params }: PageProps<"/org/[orgId]/events/[eventId]">) {
  return (
    <Suspense fallback={<p className={muted}>Loading…</p>}>
      <EventDetails params={params} />
    </Suspense>
  );
}
