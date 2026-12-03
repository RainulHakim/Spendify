"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { addAccount, addCategoryAction, type FormState } from "@/app/(app)/actions";
import { PALETTE_SLOTS, slotVar } from "@/lib/types";

function ColorPicker({
  name = "color",
  defaultValue = "blue",
}: {
  name?: string;
  defaultValue?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-[var(--text-secondary)]">Color</legend>
      <div className="flex flex-wrap gap-1.5">
        {PALETTE_SLOTS.map((slot) => (
          <label key={slot} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={slot}
              defaultChecked={slot === defaultValue}
              className="peer sr-only"
            />
            <span
              title={slot}
              className="block size-7 rounded-full ring-offset-2 ring-offset-[var(--surface-1)] peer-checked:ring-2 peer-checked:ring-[var(--text-primary)] peer-focus-visible:ring-2"
              style={{ background: slotVar(slot) }}
            />
            <span className="sr-only">{slot}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const INPUT =
  "w-full rounded-lg border border-[var(--hairline)] bg-[var(--surface-1)] px-3 py-2.5 outline-none focus:border-[var(--series-blue)]";

export function AddAccountForm() {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(addAccount, {});

  useEffect(() => {
    if (state.ok) {
      ref.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  return (
    <form ref={ref} action={action} className="space-y-3 border-t border-[var(--hairline)] pt-4">
      <p className="text-sm font-medium">Add a card</p>

      <input name="name" placeholder="Card name (e.g. Chase Freedom)" className={INPUT} />

      <div className="flex gap-3">
        <select name="kind" defaultValue="credit" className={INPUT}>
          <option value="credit">Credit</option>
          <option value="debit">Debit</option>
          <option value="cash">Cash</option>
        </select>
        <input
          name="last4"
          inputMode="numeric"
          placeholder="Last 4"
          maxLength={4}
          className={INPUT}
        />
      </div>

      <ColorPicker />

      {state.error ? (
        <p role="alert" className="text-sm text-[var(--status-critical)]">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-[var(--series-blue)] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add card"}
      </button>
    </form>
  );
}

export function AddCategoryForm({ kind }: { kind: "expense" | "income" }) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(addCategoryAction, {});

  useEffect(() => {
    if (state.ok) {
      ref.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  return (
    <form ref={ref} action={action} className="space-y-3 border-t border-[var(--hairline)] pt-4">
      <input type="hidden" name="kind" value={kind} />
      <p className="text-sm font-medium">
        {kind === "income" ? "Add an income source" : "Add a category"}
      </p>

      <div className="flex gap-3">
        <input
          name="name"
          placeholder={kind === "income" ? "e.g. Tutoring" : "e.g. Laundry"}
          className={INPUT}
        />
        {kind === "expense" ? (
          <input name="budget" inputMode="decimal" placeholder="Budget/mo" className={INPUT} />
        ) : null}
      </div>

      <ColorPicker />

      {state.error ? (
        <p role="alert" className="text-sm text-[var(--status-critical)]">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-[var(--series-blue)] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add"}
      </button>
    </form>
  );
}
