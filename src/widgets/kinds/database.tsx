// A small database. Tap a field's name to sort by it, build a filter from three choices, add a record on a form, or point
// at a record or a field. It always says how many records are on show, so that a hidden record isn't taken for a lost one.
import { Button } from "@ui-sdk/react/button";
import { type ReactNode, useState } from "react";
import { type DataWork, type Filter, isNumberField, type Op, shown, sortBy, valuesOf } from "../../core/database/database";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const OP_NAMES: Record<Op, string> = { "=": "is", "<": "less than", ">": "more than" };
const MAX_FILTERS = 3;
const describe = (f: Filter) => `${f.field} ${f.op} ${f.value}`;

export const widget = defineWidget("database", ({ spec, onAnswer, onWork }) => {
  const { can, fields, records } = spec;
  const [work, setWork] = useState<DataWork>(spec.start ?? {});
  const [open, setOpen] = useState<"filter" | "add">();
  const change = (next: DataWork) => {
    setWork(next);
    setOpen(undefined);
    onWork?.(next);
  };
  const { sort, filters = [], added = [], record, field } = work;
  const rows = shown(spec, work);
  const all = records.length + added.length;
  const [sorts, points] = [can.includes("sort"), can.includes("point")];
  const tapField = (f: string) => change(points ? { ...work, field: f, record: undefined } : sortBy(work, f));

  return (
    <div className="widget-choice db">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="db-main">
        <table className="db-table" data-point={points || undefined}>
          <thead>
            <tr>
              {fields.map((f) => (
                <th key={f} scope="col" data-picked={field === f || undefined} aria-sort={sort?.field === f ? (sort.down ? "descending" : "ascending") : undefined}>
                  {sorts || points ? (
                    <button type="button" aria-label={points ? `the field ${f}` : `sort by ${f}`} onClick={() => tapField(f)}>
                      {f}
                      {sorts && <span aria-hidden>{sort?.field === f ? (sort.down ? "▼" : "▲") : "↕"}</span>}
                    </button>
                  ) : (
                    f
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const name = String(r[0]);
              return (
                <tr key={name} data-picked={record === name || undefined} data-new={added.includes(r) || undefined} onClick={points ? () => change({ ...work, record: name, field: undefined }) : undefined}>
                  {r.map((v, i) => (
                    <td key={fields[i]} data-picked={field === fields[i] || undefined}>
                      {i === 0 && points ? (
                        <button type="button" aria-label={`the record for ${name}`} aria-pressed={record === name}>
                          {v}
                        </button>
                      ) : (
                        v
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="db-count" aria-live="polite">
          {rows.length === all ? `${all} records` : `Showing ${rows.length} of ${all} records`}
        </p>
      </div>
      <div className="db-side">
        {filters.length > 0 && (
          <div className="db-pills" role="group" aria-label="filters that are on">
            {filters.map((f) => (
              <button key={describe(f)} type="button" aria-label={`take off the filter ${describe(f)}`} onClick={() => change({ ...work, filters: filters.filter((x) => x !== f) })}>
                {describe(f)} <span aria-hidden>✕</span>
              </button>
            ))}
          </div>
        )}
        {open === "filter" && <FilterForm {...{ fields, valuesFor: (f) => valuesOf(spec, f), isNumber: (f) => isNumberField(spec, f) }} onDone={(f) => change({ ...work, filters: [...filters.filter((x) => describe(x) !== describe(f)), f] })} />}
        {open === "add" && <RecordForm {...{ fields, isNumber: (f) => isNumberField(spec, f) }} taken={[...records, ...added].map((r) => String(r[0]))} onDone={(r) => change({ ...work, added: [...added, r] })} />}
        <div className="db-tools w-check">
          {can.includes("filter") && filters.length < MAX_FILTERS && (
            <Button className="btn btn-soft" aria-expanded={open === "filter"} onClick={() => setOpen(open === "filter" ? undefined : "filter")}>
              {open === "filter" ? "Close" : "Add a filter"}
            </Button>
          )}
          {can.includes("add") && (
            <Button className="btn btn-soft" aria-expanded={open === "add"} onClick={() => setOpen(open === "add" ? undefined : "add")}>
              {open === "add" ? "Close" : "Add a record"}
            </Button>
          )}
          {!open && (
            <Button className="btn btn-go" onClick={() => onAnswer(work)}>
              Check ✓
            </Button>
          )}
        </div>
      </div>
    </div>
  );
});

function Choices<T extends string | number>({ name, options, now, onPick, label }: { name: string; options: readonly T[]; now?: T; onPick: (x: T) => void; label?: (x: T) => ReactNode }) {
  return (
    <div className="db-choices" role="group" aria-label={name}>
      {options.map((x) => (
        <button key={x} type="button" aria-pressed={x === now} onClick={() => onPick(x)}>
          {label ? label(x) : x}
        </button>
      ))}
    </div>
  );
}

/** Which field, how to compare it, and with what. */
function FilterForm({ fields, valuesFor, isNumber, onDone }: { fields: string[]; valuesFor: (f: string) => (string | number)[]; isNumber: (f: string) => boolean; onDone: (f: Filter) => void }) {
  const [field, setField] = useState<string>();
  const [op, setOp] = useState<Op>();
  const number = field !== undefined && isNumber(field);
  const compare = number ? op : "=";
  return (
    <div className="db-form" role="group" aria-label="a new filter">
      <b>Show only records where …</b>
      <Choices name="field" options={fields} now={field} onPick={(f) => (setField(f), setOp(undefined))} />
      {number && <Choices name="compare" options={["=", "<", ">"] as const} now={op} onPick={setOp} label={(o) => `${OP_NAMES[o]} ${o === "=" ? "" : o}`} />}
      {field !== undefined && compare && <Choices name="value" options={valuesFor(field)} onPick={(value) => onDone({ field, op: compare, value })} />}
    </div>
  );
}

function RecordForm({ fields, isNumber, taken, onDone }: { fields: string[]; isNumber: (f: string) => boolean; taken: string[]; onDone: (r: (string | number)[]) => void }) {
  const [values, setValues] = useState<string[]>(() => fields.map(() => ""));
  const ok = (v: string, i: number) => (isNumber(fields[i]) ? /^\d+$/.test(v.trim()) : !!v.trim()) && !(i === 0 && taken.includes(v.trim()));
  return (
    <form
      className="db-form"
      aria-label="a new record"
      onSubmit={(e) => {
        e.preventDefault();
        if (values.every(ok)) onDone(values.map((v, i) => (isNumber(fields[i]) ? Number(v) : v.trim())));
      }}
    >
      {fields.map((f, i) => (
        <label key={f}>
          {f}
          <input value={values[i]} inputMode={isNumber(f) ? "numeric" : "text"} autoComplete="off" autoCapitalize={i ? "none" : "words"} spellCheck={false} maxLength={14} onChange={(e) => setValues(values.map((v, j) => (j === i ? e.target.value : v)))} />
        </label>
      ))}
      <Button type="submit" className="btn btn-go" disabled={!values.every(ok)}>
        Save the record
      </Button>
    </form>
  );
}
