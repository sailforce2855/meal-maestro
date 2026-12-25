"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/app/i18n/routing";
import { MenuDetail } from "@/components/menus/menu-detail";
import { MenuMessage } from "@/components/menus/menu-message";
import { Button } from "@/components/ui/button";
import { PageLoading } from "@/components/ui/page-loading";
import { PageWrapper } from "@/components/ui/page-wrapper";
import { useMenusQuery } from "@/lib/hooks/use-menus-query";
import { useRecipesQuery } from "@/lib/hooks/use-recipes-query";
import { useRequireLogin } from "@/lib/hooks/use-require-login";

export default function MenuPage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations("menus");
  const loggedIn = useRequireLogin(`/menus/${id}`);
  const menus = useMenusQuery();
  const recipes = useRecipesQuery();

  if (!loggedIn || menus.isLoading || recipes.isLoading) return <PageLoading />;

  const menu = menus.data?.find((item) => item.id === id);
  const loaded = !!menus.data && !!recipes.data;

  return (
    <PageWrapper>
      {menu && recipes.data ? (
        <MenuDetail menu={menu} recipes={recipes.data.recipes} />
      ) : (
        <MenuMessage title={t(loaded ? "notFound" : "loadFailed")}>
          <Button variant="outline" asChild>
            <Link href="/menus">{t("back")}</Link>
          </Button>
        </MenuMessage>
      )}
    </PageWrapper>
  );
}
