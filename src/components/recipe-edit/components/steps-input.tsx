"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { useTranslations } from "next-intl";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Grip, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  formatSteps,
  parseSteps,
  splitLines,
  tidyTemperatures,
} from "@/lib/recipe-steps";
import { cn } from "@/lib/utils";

interface Row {
  id: string;
  text: string;
}

interface Content {
  rows: Row[];
  remark: string;
}

interface Caret {
  id: string;
  position: number;
}

/** Array.toSpliced is missing on older tablets. */
const splice = (rows: Row[], index: number, count: number, ...added: Row[]) => [
  ...rows.slice(0, index),
  ...added,
  ...rows.slice(index + count),
];

let lastId = 0;
const createRow = (text = ""): Row => ({ id: `step-${++lastId}`, text });

/** There is always at least one field to type in. */
function toContent(instructions: string): Content {
  const { steps, remark } = parseSteps(instructions);
  return {
    rows: (steps.length ? steps : [""]).map((step) =>
      createRow(tidyTemperatures(step))
    ),
    remark,
  };
}

interface GrowingTextareaProps {
  id?: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onBlur?: () => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}

/** An invisible copy of the text gives the field its height. */
function GrowingTextarea({ label, ...props }: GrowingTextareaProps) {
  return (
    <div className="grid min-w-0 flex-1">
      <div
        aria-hidden="true"
        className="invisible col-start-1 row-start-1 min-w-0 border px-3 py-2 text-base leading-normal whitespace-pre-wrap wrap-anywhere"
      >
        {`${props.value || props.placeholder || ""} `}
      </div>
      <Textarea
        {...props}
        rows={1}
        aria-label={label}
        className="col-start-1 row-start-1 h-full min-h-0 overflow-hidden bg-card leading-normal wrap-anywhere md:text-base"
      />
    </div>
  );
}

interface StepRowProps {
  row: Row;
  index: number;
  placeholder?: string;
  disabled: boolean;
  onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onBlur: () => void;
  onRemove: () => void;
}

function StepRow({
  row,
  index,
  placeholder,
  disabled,
  onChange,
  onKeyDown,
  onBlur,
  onRemove,
}: StepRowProps) {
  const t = useTranslations("recipeForm");
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.id, disabled });
  const number = index + 1;

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform && { ...transform, x: 0 }),
        transition,
      }}
      className={cn(
        "flex items-start gap-1 rounded-lg bg-muted/30 p-2 sm:gap-2 sm:p-3",
        isDragging && "relative z-10 bg-muted opacity-90 shadow-md"
      )}
    >
      {/* On a phone the number goes above the handle to keep the field wide */}
      <div className="flex shrink-0 flex-col-reverse items-center sm:flex-row sm:items-start sm:gap-2">
        <button
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          type="button"
          disabled={disabled}
          aria-label={t("moveStep", { number })}
          title={t("moveStep", { number })}
          className="flex h-10 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded select-none hover:bg-muted active:cursor-grabbing"
        >
          <Grip className="size-4 text-muted-foreground" />
        </button>
        <span className="min-w-6 pt-2 text-center text-base font-medium text-muted-foreground sm:text-right">
          {number}.
        </span>
      </div>
      <GrowingTextarea
        id={row.id}
        value={row.text}
        onChange={onChange}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        label={t("step", { number })}
        placeholder={placeholder}
        disabled={disabled}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-10 w-8 shrink-0 sm:w-10"
        onClick={onRemove}
        disabled={disabled}
        aria-label={t("removeStep", { number })}
        title={t("removeStep", { number })}
      >
        <X className="size-4" />
      </Button>
    </li>
  );
}

interface StepsInputProps {
  /** The numbered steps as one text, the way a recipe stores them. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function StepsInput({
  value,
  onChange,
  placeholder,
  disabled = false,
}: StepsInputProps) {
  const t = useTranslations("recipeForm");
  const dndId = useId();
  const [content, setContent] = useState(() => toContent(value));
  const [knownValue, setKnownValue] = useState(value);
  const caret = useRef<Caret | null>(null);

  // The text was replaced from outside, for example by the assistant
  if (value !== knownValue) {
    setKnownValue(value);
    setContent(toContent(value));
  }

  useLayoutEffect(() => {
    if (!caret.current) return;
    const { id, position } = caret.current;
    caret.current = null;
    const field = document.getElementById(id) as HTMLTextAreaElement | null;
    field?.focus();
    field?.setSelectionRange(position, position);
  }, [content]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const { rows, remark } = content;

  const update = (next: Content, nextCaret: Caret | null = null) => {
    const text = formatSteps({
      steps: next.rows.map((row) => row.text),
      remark: next.remark,
    });
    caret.current = nextCaret;
    setContent(next);
    setKnownValue(text);
    if (text !== knownValue) onChange(text);
  };
  const updateRows = (next: Row[], nextCaret?: Caret) =>
    update({ rows: next.length ? next : [createRow()], remark }, nextCaret);

  const handleChange = (
    index: number,
    { target }: ChangeEvent<HTMLTextAreaElement>
  ) => {
    const row = rows[index];
    const afterCaret = target.value.length - target.selectionStart;

    if (!target.value.includes("\n")) {
      const text = tidyTemperatures(target.value, true);
      updateRows(
        splice(rows, index, 1, { ...row, text }),
        // Changing the text ourselves would move the caret to the end
        text === target.value
          ? undefined
          : { id: row.id, position: Math.max(0, text.length - afterCaret) }
      );
      return;
    }

    // Enter splits a step in two; a pasted list gets a field for every line
    const lines = splitLines(target.value);
    const texts = lines.length === 2 ? lines : lines.filter(Boolean);
    const added = (texts.length ? texts : [""]).map((text, i) =>
      i === 0 ? { ...row, text } : createRow(text)
    );
    const last = added[added.length - 1];
    updateRows(splice(rows, index, 1, ...added), {
      id: last.id,
      position: Math.max(0, last.text.length - afterCaret),
    });
  };

  const handleKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLTextAreaElement>
  ) => {
    const { selectionStart, selectionEnd } = event.currentTarget;
    if (event.key !== "Backspace" || index === 0) return;
    if (selectionStart !== 0 || selectionEnd !== 0) return;

    event.preventDefault();
    const previous = rows[index - 1];
    const text = [previous.text.trimEnd(), rows[index].text]
      .filter(Boolean)
      .join(" ");
    updateRows(splice(rows, index - 1, 2, { ...previous, text }), {
      id: previous.id,
      position: previous.text.trimEnd().length,
    });
  };

  const handleBlur = (index: number) => {
    const text = tidyTemperatures(rows[index].text);
    if (text !== rows[index].text) {
      updateRows(splice(rows, index, 1, { ...rows[index], text }));
    }
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    updateRows(
      arrayMove(
        rows,
        rows.findIndex(({ id }) => id === active.id),
        rows.findIndex(({ id }) => id === over.id)
      )
    );
  };

  const handleAdd = () => {
    const row = createRow();
    updateRows([...rows, row], { id: row.id, position: 0 });
  };

  return (
    <div className="space-y-3">
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={rows.map(({ id }) => id)}
          strategy={verticalListSortingStrategy}
        >
          <ol className="space-y-2">
            {rows.map((row, index) => (
              <StepRow
                key={row.id}
                row={row}
                index={index}
                placeholder={rows.length === 1 ? placeholder : undefined}
                disabled={disabled}
                onChange={(event) => handleChange(index, event)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                onBlur={() => handleBlur(index)}
                onRemove={() => updateRows(splice(rows, index, 1))}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAdd}
          disabled={disabled}
        >
          <Plus className="size-4" />
          {t("addStep")}
        </Button>
        <p className="text-xs text-muted-foreground">{t("stepsHint")}</p>
      </div>

      {remark && (
        <div className="space-y-1">
          <label
            htmlFor={`${dndId}-remark`}
            className="text-sm font-medium leading-none"
          >
            {t("stepsRemark")}
          </label>
          <GrowingTextarea
            id={`${dndId}-remark`}
            value={remark}
            onChange={({ target }) => update({ rows, remark: target.value })}
            disabled={disabled}
          />
        </div>
      )}
    </div>
  );
}
