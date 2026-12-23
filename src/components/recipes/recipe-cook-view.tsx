"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  RotateCcw,
  Sun,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWakeLock } from "@/hooks/use-wake-lock";
import {
  buildCookSections,
  loadCookProgress,
  saveCookProgress,
  type CookSection,
} from "@/lib/cook-view";
import type { IngredientDisplay } from "@/lib/ingredient-display";
import { cn } from "@/lib/utils";
import type { Recipe, RecipeIngredient } from "@/types/recipe";

type Translate = (
  key: string,
  values?: Record<string, string | number>
) => string;

interface RecipeCookViewProps {
  recipe: Recipe;
  formatIngredient: (ingredient: RecipeIngredient) => IngredientDisplay;
  t: Translate;
  onStop: () => void;
}

interface TickListProps {
  section: CookSection;
  sectionIndex: number;
  done: Set<string>;
  onToggle: (key: string) => void;
}

const tickButton =
  "w-full rounded-lg text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

function Ingredients({
  section,
  sectionIndex,
  done,
  onToggle,
  formatIngredient,
}: TickListProps & Pick<RecipeCookViewProps, "formatIngredient">) {
  return (
    <ul className="gap-x-6 md:max-lg:grid md:max-lg:grid-cols-2">
      {section.ingredients.map((ingredient, index) => {
        const key = `i${sectionIndex}-${index}`;
        const isDone = done.has(key);
        const { amount, name, notes } = formatIngredient(ingredient);
        return (
          <li key={key}>
            <button
              type="button"
              data-slot="tick"
              aria-pressed={isDone}
              onClick={() => onToggle(key)}
              className={cn(
                tickButton,
                "grid min-h-11 grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-3 px-1 py-2 text-lg leading-snug wrap-anywhere",
                isDone && "line-through opacity-50"
              )}
            >
              <span className="font-bold">{amount}</span>
              <span>
                {name}
                {notes && (
                  <span className="text-base text-muted-foreground">
                    {" "}
                    ({notes})
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Steps({ section, sectionIndex, done, onToggle }: TickListProps) {
  const keys = section.steps.map((_, index) => `s${sectionIndex}-${index}`);
  const current = keys.findIndex((key) => !done.has(key));
  return (
    <ol className="space-y-1">
      {section.steps.map((step, index) => {
        const isDone = done.has(keys[index]);
        return (
          <li key={keys[index]}>
            <button
              type="button"
              data-slot="tick"
              aria-pressed={isDone}
              aria-current={index === current ? "step" : undefined}
              onClick={() => onToggle(keys[index])}
              className={cn(
                tickButton,
                "flex items-start gap-3 border-2 border-transparent p-2 text-lg leading-relaxed md:gap-4 md:p-3 md:text-[1.375rem]",
                index === current && "border-primary bg-primary/5",
                isDone && "opacity-50"
              )}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-primary font-bold text-primary",
                  isDone && "bg-primary text-primary-foreground"
                )}
              >
                {isDone ? (
                  <Check className="size-5" aria-hidden="true" />
                ) : (
                  section.steps.length > 1 && index + 1
                )}
              </span>
              <span className="min-w-0 pt-1 wrap-anywhere">{step}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function RecipeCookView({
  recipe,
  formatIngredient,
  t,
  onStop,
}: RecipeCookViewProps) {
  const screenStaysOn = useWakeLock();
  const [done, setDone] = useState(() => loadCookProgress(recipe));
  const headings = useRef<(HTMLHeadingElement | null)[]>([]);
  const sections = useMemo(
    () =>
      buildCookSections(recipe, {
        instructions: t("instructions"),
        notes: t("notesLabel"),
      }),
    [recipe, t]
  );

  const updateDone = (next: Set<string>) => {
    setDone(next);
    saveCookProgress(recipe, next);
  };
  const toggle = (key: string) => {
    const next = new Set(done);
    if (!next.delete(key)) next.add(key);
    updateDone(next);
  };

  const goToSection = (index: number) => {
    const heading = headings.current[index];
    if (!heading) return;
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    heading.focus({ preventScroll: true });
    heading.closest("section")?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    // data-focus-view hides the menu, footer and install banner (globals.css).
    <div data-focus-view className="pb-6">
      <header className="sticky top-0 z-10 border-b bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-3 md:gap-4 md:px-5">
          <Button
            variant="outline"
            className="h-11 text-base"
            onClick={onStop}
          >
            <X className="size-5" />
            {t("cookView.stop")}
          </Button>
          <h1 className="min-w-0 flex-1 truncate text-lg font-semibold md:text-xl">
            {recipe.title}
          </h1>
          <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
            <Users className="size-5" aria-hidden="true" />
            <span className="max-md:hidden">
              {t("printPreview.servings", { count: recipe.servings })}
            </span>
            <span className="md:hidden">{recipe.servings}</span>
          </span>
          {screenStaysOn && (
            <span
              className="flex shrink-0 items-center gap-1.5 text-muted-foreground"
              title={t("cookView.screenStaysOn")}
            >
              <Sun className="size-5" aria-hidden="true" />
              <span className="max-md:sr-only">
                {t("cookView.screenStaysOn")}
              </span>
            </span>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-4 px-3 pt-4 md:px-5">
        {sections.map((section, index) => {
          const list = { section, sectionIndex: index, done, onToggle: toggle };
          const next = sections[index + 1];
          const hasIngredients = section.ingredients.length > 0;
          return (
            <section
              key={index}
              aria-labelledby={`cook-section-${index}`}
              className="scroll-mt-20 rounded-lg border bg-card p-3 shadow-sm md:p-5"
            >
              <div className="mb-3 flex min-h-12 items-center justify-between gap-3">
                <h2
                  id={`cook-section-${index}`}
                  ref={(element) => {
                    headings.current[index] = element;
                  }}
                  tabIndex={-1}
                  className="min-w-0 text-xl font-bold outline-none wrap-anywhere md:text-2xl"
                >
                  {section.title}
                </h2>
                {index > 0 && (
                  <Button
                    variant="outline"
                    className="size-12 rounded-full"
                    onClick={() => goToSection(index - 1)}
                    title={t("cookView.previous", {
                      title: sections[index - 1].title,
                    })}
                    aria-label={t("cookView.previous", {
                      title: sections[index - 1].title,
                    })}
                  >
                    <ArrowUp className="size-6" />
                  </Button>
                )}
              </div>

              <div
                className={cn(
                  "grid items-start gap-4",
                  hasIngredients && "lg:grid-cols-[21rem_minmax(0,1fr)]"
                )}
              >
                {hasIngredients && (
                  <div className="rounded-lg bg-primary/8 px-3 py-2 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
                    <Ingredients {...list} formatIngredient={formatIngredient} />
                  </div>
                )}
                <div className="min-w-0">
                  {section.steps.length > 0 && <Steps {...list} />}
                  {section.remarks.map((remark, remarkIndex) => (
                    <p
                      key={remarkIndex}
                      className="px-2 py-1 text-lg leading-relaxed wrap-anywhere md:px-3 md:text-xl"
                    >
                      {remark}
                    </p>
                  ))}
                </div>
              </div>

              {next && (
                <div className="mt-3 flex justify-end">
                  <Button
                    variant="outline"
                    className="h-12 max-w-full rounded-full pr-3 pl-5 text-base"
                    onClick={() => goToSection(index + 1)}
                    aria-label={t("cookView.next", { title: next.title })}
                  >
                    <span className="truncate">{next.title}</span>
                    <ArrowDown className="size-6" />
                  </Button>
                </div>
              )}
            </section>
          );
        })}

        {done.size > 0 && (
          <div className="flex justify-center">
            <Button
              variant="ghost"
              className="h-11 text-base text-muted-foreground"
              onClick={() => updateDone(new Set())}
            >
              <RotateCcw className="size-5" />
              {t("cookView.clear")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
