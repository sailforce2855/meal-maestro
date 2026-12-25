"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/app/i18n/routing";
import { MenuList } from "@/components/menus/menu-list";
import { MenuMessage } from "@/components/menus/menu-message";
import { Button } from "@/components/ui/button";
import { PageLoading } from "@/components/ui/page-loading";
import { PageWrapper } from "@/components/ui/page-wrapper";
import { useMenusQuery } from "@/lib/hooks/use-menus-query";
import { useRecipesQuery } from "@/lib/hooks/use-recipes-query";
import { useRequireLogin } from "@/lib/hooks/use-require-login";

export default function MenusPage() {
  const t = useTranslations("menus");
  const loggedIn = useRequireLogin("/menus");
  const menus = useMenusQuery();
  const recipes = useRecipesQuery();

  if (!loggedIn || menus.isLoading || recipes.isLoading) return <PageLoading />;

  return (
    <PageWrapper>
      <div className="mb-6 space-y-1">
        <h1 className="text-2xl font-bold sm:text-3xl">{t("title")}</h1>
        <p className="text-muted-foreground">
          {t("description")}
          {menus.data && ` (${menus.data.length})`}
        </p>
      </div>
      {!menus.data || !recipes.data ? (
        <MenuMessage title={t("loadFailed")}>
          <Button
            variant="outline"
            onClick={() => {
              menus.refetch();
              recipes.refetch();
            }}
          >
            {t("tryAgain")}
          </Button>
        </MenuMessage>
      ) : menus.data.length === 0 ? (
        <MenuMessage title={t("empty")} description={t("emptyDescription")}>
          <Button asChild>
            <Link href="/recipes">{t("toRecipes")}</Link>
          </Button>
        </MenuMessage>
      ) : (
        <MenuList menus={menus.data} recipes={recipes.data.recipes} />
      )}
    </PageWrapper>
  );
}
