"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/app/i18n/routing";
import { Button } from "@/components/ui/button";

export function RecipeLoadError() {
  const router = useRouter();
  const t = useTranslations("recipes");
  return (
    <div className="container mx-auto px-4 py-8 text-center">
      <p className="text-muted-foreground mb-6">{t("failedToLoad")}</p>
      <Button onClick={() => router.push("/recipes")} variant="outline">
        <ArrowLeft className="mr-2 h-4 w-4" />
        {t("backToRecipes")}
      </Button>
    </div>
  );
}
