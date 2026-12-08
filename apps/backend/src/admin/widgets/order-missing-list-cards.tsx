import { defineWidgetConfig } from "@medusajs/admin-sdk";
import type { DetailWidgetProps, HttpTypes } from "@medusajs/framework/types";
import { Container, Heading, Table, Text } from "@medusajs/ui";
import { useQuery } from "@tanstack/react-query";
import { sdk } from "../lib/client";

// The built-in order summary shows only the "Card" option value (a catalog ID) for missing-list items,
// so this lists the card number and name kept in each variant's metadata.
const OrderMissingListCardsWidget = ({ data }: DetailWidgetProps<HttpTypes.AdminOrder>) => {
  const order = useQuery({
    queryKey: ["order-missing-list-cards", data.id],
    queryFn: () => sdk.admin.order.retrieve(data.id, {
      fields: "id,items.id,items.quantity,items.product_title,items.variant.metadata",
    }),
  });
  const cards = (order.data?.order.items ?? [])
    .flatMap((item) => {
      const metadata = item.variant?.metadata;
      return metadata?.card_number != null
        ? [{ id: item.id, list: item.product_title ?? "", number: String(metadata.card_number), name: String(metadata.card_name ?? ""), quantity: item.quantity }]
        : [];
    })
    .sort((a, b) => a.list.localeCompare(b.list) || a.number.localeCompare(b.number, undefined, { numeric: true }));

  if (order.isError) return <Container className="px-6 py-4"><Text size="small" role="alert">Missing-list cards could not be loaded. {order.error.message}</Text></Container>;
  if (!cards.length) return null;

  return (
    <Container className="p-0">
      <div className="px-6 py-4"><Heading level="h2">Missing-list cards</Heading></div>
      <Table>
        <Table.Header>
          <Table.Row>
            <Table.HeaderCell>Number</Table.HeaderCell>
            <Table.HeaderCell>Name</Table.HeaderCell>
            <Table.HeaderCell>List</Table.HeaderCell>
            <Table.HeaderCell className="text-right">Qty</Table.HeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {cards.map((card) => (
            <Table.Row key={card.id}>
              <Table.Cell>{card.number}</Table.Cell>
              <Table.Cell>{card.name}</Table.Cell>
              <Table.Cell>{card.list}</Table.Cell>
              <Table.Cell className="text-right">{card.quantity}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </Container>
  );
};

export const config = defineWidgetConfig({ zone: "order.details.before" });

export default OrderMissingListCardsWidget;
