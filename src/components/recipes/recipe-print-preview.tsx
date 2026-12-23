"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import Image from "next/image";
import {
  ArrowLeft,
  Calendar,
  ChefHat,
  Clock,
  Link2,
  Printer,
  Slice,
  Tag,
  Users,
  Utensils,
  Wine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { IngredientDisplay } from "@/lib/ingredient-display";
import {
  chooseAutoSize,
  paginateColumn,
  type PrintEntry,
  type PrintSize,
  type PrintUnit,
} from "@/lib/print-layout";
import { cn, processInstructions } from "@/lib/utils";
import type { Recipe, RecipeIngredient } from "@/types/recipe";
import styles from "./recipe-print.module.css";

const PX_PER_MM = 96 / 25.4;
const SHEET_WIDTH = 210 * PX_PER_MM;
/** A4 height minus the top margin and the strip for the footer. */
const CONTENT_HEIGHT = (297 - 12 - 13) * PX_PER_MM;
const INGREDIENTS_FRAME = 6 * PX_PER_MM + 2;
const INSTRUCTIONS_FRAME = 3 * PX_PER_MM;
const SIZES: PrintSize[] = ["large", "normal"];

interface RecipePrintPreviewProps {
  recipe: Recipe;
  category: string;
  season: string | null;
  tags: string[];
  formatIngredient: (ingredient: RecipeIngredient) => IngredientDisplay;
  t: (key: string, values?: Record<string, string | number>) => string;
  onBack: () => void;
}

interface Unit extends PrintUnit {
  content: ReactNode;
}

interface Column {
  titles: string[];
  units: Unit[];
}

interface Measurement {
  header: number;
  ingredients: number[];
  instructions: number[];
}

interface Page {
  ingredients: PrintEntry[];
  instructions: PrintEntry[];
}

function buildColumns(
  recipe: Recipe,
  formatIngredient: RecipePrintPreviewProps["formatIngredient"],
  t: RecipePrintPreviewProps["t"]
): { ingredients: Column; instructions: Column } {
  const sections = recipe.sections?.length
    ? recipe.sections
    : [
        {
          title: "",
          ingredients: recipe.ingredients,
          instructions: recipe.description,
        },
      ];
  const ingredients: Column = { titles: [], units: [] };
  const instructions: Column = { titles: [], units: [] };

  const addSection = (column: Column, title: string, contents: ReactNode[]) => {
    if (contents.length === 0) return;
    const section = column.titles.push(title) - 1;
    column.units.push({ section, isHeading: true, content: title });
    contents.forEach((content) =>
      column.units.push({ section, isHeading: false, content })
    );
  };

  for (const section of sections) {
    addSection(
      ingredients,
      section.title || t("ingredients"),
      (section.ingredients ?? []).map((ingredient) => {
        const { amount, name, notes } = formatIngredient(ingredient);
        return (
          <div key={ingredient.id} className={styles.ingredient}>
            <span className={styles.strong}>{amount}</span>
            <span>
              {name}
              {notes && <span className={styles.notes}> ({notes})</span>}
            </span>
          </div>
        );
      })
    );

    const { steps, descriptiveText = [] } = processInstructions(
      section.instructions || ""
    );
    const numbered = steps.length > 1;
    addSection(instructions, section.title || t("instructions"), [
      ...steps.map((step, index) =>
        numbered ? (
          <div key={`step-${index}`} className={styles.step}>
            <span className={styles.strong}>{index + 1}.</span>
            <span>{step}</span>
          </div>
        ) : (
          step
        )
      ),
      ...descriptiveText,
    ]);
  }

  addSection(
    instructions,
    t("notesLabel"),
    (recipe.notes ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
  );

  return { ingredients, instructions };
}

function paginate(
  measurement: Measurement,
  ingredients: Column,
  instructions: Column
): Page[] {
  const firstPage = CONTENT_HEIGHT - measurement.header;
  const left = paginateColumn({
    units: ingredients.units,
    heights: measurement.ingredients,
    firstPageHeight: firstPage - INGREDIENTS_FRAME,
    nextPageHeight: CONTENT_HEIGHT - INGREDIENTS_FRAME,
  });
  const right = paginateColumn({
    units: instructions.units,
    heights: measurement.instructions,
    firstPageHeight: firstPage - INSTRUCTIONS_FRAME,
    nextPageHeight: CONTENT_HEIGHT - INSTRUCTIONS_FRAME,
  });
  return Array.from(
    { length: Math.max(left.length, right.length) },
    (_, index) => ({
      ingredients: left[index] ?? [],
      instructions: right[index] ?? [],
    })
  );
}

function UnitView({ unit }: { unit: Unit }) {
  return unit.isHeading ? (
    <h2 className={cn(styles.unit, styles.heading)}>{unit.content}</h2>
  ) : (
    <div className={styles.unit}>{unit.content}</div>
  );
}

function InfoRow({
  icon,
  wide,
  children,
}: {
  icon: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn(styles.infoRow, wide && styles.wide)}>
      {icon}
      <span>{children}</span>
    </div>
  );
}

function PrintHeader({
  recipe,
  category,
  season,
  tags,
  t,
}: Pick<
  RecipePrintPreviewProps,
  "recipe" | "category" | "season" | "tags" | "t"
>) {
  const minutes = (value: number, label: string) =>
    `${value} ${t("minutesShort")}. ${t(label).toLowerCase()}`;
  const wine = recipe.pairing_wine?.trim();
  const reference = recipe.reference?.trim();

  return (
    <div className={styles.header}>
      <div className={styles.photo}>
        <Image
          src={recipe.image_url || "/placeholder-image.webp"}
          alt={recipe.title}
          fill
          loading="eager"
          sizes="500px"
          className="object-cover"
        />
      </div>
      <div>
        <h1 className={styles.title}>{recipe.title}</h1>
        <div className={styles.info}>
          <InfoRow icon={<ChefHat />} wide={!season}>
            {category}
          </InfoRow>
          {season && <InfoRow icon={<Calendar />}>{season}</InfoRow>}
          {typeof recipe.prep_time === "number" && (
            <InfoRow
              icon={<Slice />}
              wide={typeof recipe.total_time !== "number"}
            >
              {minutes(recipe.prep_time, "prepTimeLabel")}
            </InfoRow>
          )}
          {typeof recipe.total_time === "number" && (
            <InfoRow
              icon={<Clock />}
              wide={typeof recipe.prep_time !== "number"}
            >
              {minutes(recipe.total_time, "totalTimeLabel")}
            </InfoRow>
          )}
          {tags.length > 0 && (
            <InfoRow icon={<Tag />} wide>
              <span className={styles.labels}>
                {tags.map((tag, index) => (
                  <span key={index} className={styles.label}>
                    {tag}
                  </span>
                ))}
              </span>
            </InfoRow>
          )}
          {recipe.utensils && recipe.utensils.length > 0 && (
            <InfoRow icon={<Utensils />} wide>
              <span className={styles.strong}>{t("utensilsLabel")}:</span>{" "}
              {recipe.utensils.join(", ")}
            </InfoRow>
          )}
          {wine && (
            <InfoRow icon={<Wine />} wide>
              {wine}
            </InfoRow>
          )}
          {reference && (
            <InfoRow icon={<Link2 />} wide>
              {reference}
            </InfoRow>
          )}
          <InfoRow icon={<Users />} wide>
            <strong className={styles.label}>
              {t("printPreview.servings", { count: recipe.servings })}
            </strong>
          </InfoRow>
        </div>
      </div>
    </div>
  );
}

export function RecipePrintPreview({
  recipe,
  category,
  season,
  tags,
  formatIngredient,
  t,
  onBack,
}: RecipePrintPreviewProps) {
  const { ingredients, instructions } = useMemo(
    () => buildColumns(recipe, formatIngredient, t),
    [recipe, formatIngredient, t]
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [measurements, setMeasurements] = useState<Record<
    PrintSize,
    Measurement
  > | null>(null);
  const [sizeChoice, setSizeChoice] = useState<PrintSize | "auto">("auto");
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    let cancelled = false;
    document.fonts.ready.then(() => {
      const root = measureRef.current;
      if (cancelled || !root) return;
      const heights = (selector: string) =>
        Array.from(root.querySelectorAll(selector), (element) =>
          element.getBoundingClientRect().height
        );
      const [header] = heights("[data-measure='header']");
      const measure = (size: PrintSize): Measurement => ({
        header,
        ingredients: heights(`[data-measure='${size}-ingredients'] > *`),
        instructions: heights(`[data-measure='${size}-instructions'] > *`),
      });
      setMeasurements({ large: measure("large"), normal: measure("normal") });
    });
    return () => {
      cancelled = true;
    };
  }, [ingredients, instructions, category, season, tags]);

  // Shrink the sheets on screens narrower than A4.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(([entry]) => {
      setZoom(Math.min(1, entry.contentRect.width / SHEET_WIDTH));
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const layouts = useMemo(() => {
    if (
      !measurements ||
      measurements.large.ingredients.length !== ingredients.units.length ||
      measurements.large.instructions.length !== instructions.units.length
    ) {
      return null;
    }
    return {
      large: paginate(measurements.large, ingredients, instructions),
      normal: paginate(measurements.normal, ingredients, instructions),
    };
  }, [measurements, ingredients, instructions]);

  const autoSize = layouts
    ? chooseAutoSize({
        large: layouts.large.length,
        normal: layouts.normal.length,
      })
    : "large";
  const size = sizeChoice === "auto" ? autoSize : sizeChoice;
  const pages = layouts?.[size] ?? [];

  const header = (
    <PrintHeader
      recipe={recipe}
      category={category}
      season={season}
      tags={tags}
      t={t}
    />
  );

  const renderEntries = (entries: PrintEntry[], column: Column) =>
    entries.map((entry) =>
      entry.type === "unit" ? (
        <UnitView key={entry.index} unit={column.units[entry.index]} />
      ) : (
        <h2
          key={`continued-${entry.section}`}
          className={cn(styles.unit, styles.heading)}
        >
          {t("printPreview.continued", { title: column.titles[entry.section] })}
        </h2>
      )
    );

  const footerNote = (index: number) => {
    if (index === pages.length - 1) return null;
    // Odd pages are the front of a sheet, so the text goes on overleaf.
    return index % 2 === 0
      ? t("printPreview.turnOver")
      : t("printPreview.nextSheet");
  };

  return (
    <div className={cn("container mx-auto px-4 py-4", styles.container)}>
      {/* Later than print.css, so these page settings win on this page only. */}
      <style>{"@page { size: A4 portrait; margin: 0; }"}</style>

      <div
        className={cn(
          "mb-6 flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3 shadow-sm",
          styles.toolbar
        )}
      >
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("back")}
        </Button>
        <span className="text-lg font-semibold">{t("printPreview.title")}</span>
        <div
          role="group"
          aria-label={t("printPreview.size")}
          className="flex flex-wrap gap-1"
        >
          {(["auto", ...SIZES] as const).map((option) => (
            <Button
              key={option}
              size="sm"
              variant={sizeChoice === option ? "secondary" : "ghost"}
              aria-pressed={sizeChoice === option}
              onClick={() => setSizeChoice(option)}
            >
              {t(`printPreview.${option}`)}
            </Button>
          ))}
        </div>
        <span
          className="text-sm text-muted-foreground"
          role="status"
          data-testid="print-page-count"
        >
          {layouts && t("printPreview.pages", { count: pages.length })}
        </span>
        <Button
          className="ml-auto"
          onClick={() => window.print()}
          disabled={!layouts}
        >
          <Printer className="mr-2 h-4 w-4" />
          {t("printPreview.print")}
        </Button>
      </div>

      <div ref={containerRef}>
        <div
          className={styles.sheets}
          style={{ "--sheet-zoom": zoom } as CSSProperties}
        >
          {pages.map((page, index) => (
            <section key={index} className={styles.sheet} data-print-sheet>
              {index === 0 && header}
              <div className={cn(styles.columns, styles[size])}>
                <div
                  className={cn(
                    styles.ingredients,
                    page.ingredients.length === 0 && styles.empty
                  )}
                >
                  {renderEntries(page.ingredients, ingredients)}
                </div>
                <div className={styles.instructions}>
                  {renderEntries(page.instructions, instructions)}
                </div>
              </div>
              <div className={styles.footer}>
                <span>
                  {recipe.title}
                  {pages.length > 1 && ` · ${index + 1}/${pages.length}`}
                </span>
                <span className={styles.turnOver}>{footerNote(index)}</span>
              </div>
            </section>
          ))}
        </div>
      </div>

      <div ref={measureRef} className={styles.measure} aria-hidden="true">
        <div data-measure="header">{header}</div>
        {SIZES.map((option) => (
          <div key={option} className={cn(styles.columns, styles[option])}>
            <div
              className={styles.ingredients}
              data-measure={`${option}-ingredients`}
            >
              {ingredients.units.map((unit, index) => (
                <UnitView key={index} unit={unit} />
              ))}
            </div>
            <div
              className={styles.instructions}
              data-measure={`${option}-instructions`}
            >
              {instructions.units.map((unit, index) => (
                <UnitView key={index} unit={unit} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
