"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { StepsInput } from "./steps-input";

interface InstructionsSectionProps {
  description: string;
  onDescriptionChange: (description: string) => void;
  loading?: boolean;
}

export function InstructionsSection({
  description,
  onDescriptionChange,
  loading = false,
}: InstructionsSectionProps) {
  const t = useTranslations("recipeForm");

  return (
    <Card>
      <CardContent>
        <h3 className="text-lg font-semibold mb-3">{t("instructions")}</h3>
        <StepsInput
          value={description}
          onChange={onDescriptionChange}
          placeholder={t("descriptionPlaceholder")}
          disabled={loading}
        />
      </CardContent>
    </Card>
  );
}
