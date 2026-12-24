import { useChecklistCards } from "@tcg/react-query";
import { DataTable, Surface } from "@tcg/ui-web";
import { useTranslation } from "react-i18next";

export const CollectionCardsTable = ({
  checklistId,
}: {
  checklistId: string;
}) => {
  const { t, i18n } = useTranslation();
  const { data, isLoading, isError } = useChecklistCards(checklistId);
  const cards = data?.data ?? [];

  if (isLoading)
    return (
      <p role="status" className="text-wax-muted">
        {t("admin.collections.cards_loading")}
      </p>
    );
  if (isError)
    return (
      <Surface role="alert" className="rounded-xl p-6">
        {t("admin.collections.cards_error")}
      </Surface>
    );
  if (cards.length === 0)
    return (
      <Surface className="rounded-xl p-6">
        {t("admin.collections.cards_empty")}
      </Surface>
    );

  return (
    <DataTable.Root
      dir={i18n.dir()}
      scrollLabel={t("admin.collections.checklist")}
      viewportClassName="max-h-[calc(100vh-18rem)]"
    >
      <DataTable.Table className="min-w-160">
        <DataTable.Header sticky>
          <DataTable.Row>
            <DataTable.Head>
              {t("admin.collections.table.number")}
            </DataTable.Head>
            <DataTable.Head>{t("admin.collections.table.name")}</DataTable.Head>
            <DataTable.Head>
              {t("admin.collections.table.section")}
            </DataTable.Head>
            <DataTable.Head>
              {t("admin.collections.table.card_type")}
            </DataTable.Head>
          </DataTable.Row>
        </DataTable.Header>
        <DataTable.Body>
          {cards.map((card) => (
            <DataTable.Row key={card.id}>
              <DataTable.Cell className="font-mono tabular-nums">
                <bdi>{card.number}</bdi>
              </DataTable.Cell>
              <DataTable.Cell>{card.name}</DataTable.Cell>
              <DataTable.Cell>{card.section}</DataTable.Cell>
              <DataTable.Cell>{card.type}</DataTable.Cell>
            </DataTable.Row>
          ))}
        </DataTable.Body>
      </DataTable.Table>
    </DataTable.Root>
  );
};
