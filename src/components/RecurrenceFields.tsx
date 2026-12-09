import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { REMINDERS, WEEKDAYS, type RecurrenceDraft } from "@/lib/recurrence";

export function Choice({ on, children, onClick }: { on: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("min-h-11 rounded-full px-4 text-[15px] font-semibold", on ? "bg-navy text-white" : "bg-surface")}
    >
      {children}
    </button>
  );
}

const INPUT = "mt-1 h-12 w-full rounded-[14px] border border-line bg-surface px-3 text-[17px] text-ink";

/** Daily, weekly, monthly, or a custom interval with weekday picks and an end rule. Shared by tasks and maintenance. */
export function RecurrenceFields({ value, onChange }: { value: RecurrenceDraft; onChange: (next: RecurrenceDraft) => void }) {
  const set = (patch: Partial<RecurrenceDraft>) => onChange({ ...value, ...patch });
  const { repeat, unit, weekdays, ends } = value;
  return (
    <div>
      <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-soft">Repeat</p>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["none", "Does not repeat"],
            ["daily", "Daily"],
            ["weekly", "Weekly"],
            ["monthly", "Monthly"],
            ["custom", "Custom"],
          ] as const
        ).map(([v, label]) => (
          <Choice key={v} on={repeat === v} onClick={() => set({ repeat: v })}>
            {label}
          </Choice>
        ))}
      </div>
      {(repeat === "weekly" || (repeat === "custom" && unit === "weeks")) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {WEEKDAYS.map((day) => (
            <Choice
              key={day}
              on={weekdays.includes(day)}
              onClick={() => set({ weekdays: weekdays.includes(day) ? weekdays.filter((d) => d !== day) : [...weekdays, day] })}
            >
              {day}
            </Choice>
          ))}
        </div>
      )}
      {repeat === "custom" && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="block text-[13px] text-soft">
            Every
            <input aria-label="Repeat interval" inputMode="numeric" value={value.every} onChange={(e) => set({ every: e.target.value })} className={INPUT} />
          </label>
          <label className="block text-[13px] text-soft">
            Unit
            <select aria-label="Repeat unit" value={unit} onChange={(e) => set({ unit: e.target.value as RecurrenceDraft["unit"] })} className={INPUT}>
              <option value="days">Days</option>
              <option value="weeks">Weeks</option>
              <option value="months">Months</option>
            </select>
          </label>
        </div>
      )}
      {repeat !== "none" && (
        <div className="mt-3">
          <p className="mb-2 text-[13px] text-soft">Ends</p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["never", "Never"],
                ["after", "After"],
                ["on", "On a date"],
              ] as const
            ).map(([v, label]) => (
              <Choice key={v} on={ends === v} onClick={() => set({ ends: v })}>
                {label}
              </Choice>
            ))}
          </div>
          {ends === "after" && (
            <label className="mt-3 block text-[13px] text-soft">
              Number of occurrences
              <input aria-label="Number of occurrences" inputMode="numeric" value={value.afterCount} onChange={(e) => set({ afterCount: e.target.value })} className={INPUT} />
            </label>
          )}
          {ends === "on" && (
            <label className="mt-3 block text-[13px] text-soft">
              End date
              <input aria-label="Schedule end date" type="date" value={value.endDate} onChange={(e) => set({ endDate: e.target.value })} className={INPUT} />
            </label>
          )}
        </div>
      )}
    </div>
  );
}

export function ReminderChips({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  return (
    <div>
      <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-soft">Reminder</p>
      <div className="flex flex-wrap gap-2">
        {REMINDERS.map((item) => (
          <Choice key={item} on={value === item} onClick={() => onChange(item)}>
            {item}
          </Choice>
        ))}
      </div>
    </div>
  );
}

/** Picks photos from the camera roll and returns them as data URLs. */
export function PhotoPicker({ photos, onChange, label = "Photos" }: { photos: string[]; onChange: (next: string[]) => void; label?: string }) {
  return (
    <div>
      <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-soft">{label}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {photos.map((p, i) => (
          <button
            key={`${i}-${p.slice(-12)}`}
            type="button"
            aria-label={`Remove photo ${i + 1}`}
            onClick={() => onChange(photos.filter((_, n) => n !== i))}
            className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[12px] ring-1 ring-line"
          >
            <img src={p} alt="" className="h-full w-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 bg-black/55 text-[11px] font-semibold text-white">Remove</span>
          </button>
        ))}
        <label className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-[12px] bg-surface text-[12px] font-semibold text-gold-text ring-1 ring-line">
          Add
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length === 0) return;
              Promise.all(
                files.map(
                  (file) =>
                    new Promise<string>((resolve) => {
                      const reader = new FileReader();
                      reader.onload = () => resolve(String(reader.result));
                      reader.readAsDataURL(file);
                    }),
                ),
              ).then((list) => onChange([...photos, ...list]));
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <p className="mt-1 text-[13px] text-soft">{photos.length ? `${photos.length} attached` : "Attach reference photos for the team."}</p>
    </div>
  );
}
