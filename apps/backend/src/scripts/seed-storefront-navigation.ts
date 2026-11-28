import type { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import ContentModule, { CONTENT_MODULE } from "medusa-plugin-content";
import {
  AdminCreateContentCollection,
  AdminCreateContentItem,
} from "medusa-plugin-content/api/validators";
import navigation from "./storefront-navigation.json";

export default async function seedStorefrontNavigation({
  container,
}: ExecArgs) {
  const content =
    container.resolve<InstanceType<typeof ContentModule.service>>(
      CONTENT_MODULE,
    );
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const slug = "storefront-navigation";
  const [existingCollection] = await content.listContentCollections(
    { slug },
    { take: 1 },
  );
  const collection =
    existingCollection ??
    (await content.createContentCollections(
      AdminCreateContentCollection.parse({
        slug,
        label: "Storefront Navigation",
        format: "json",
      }),
    ));
  const [existingItem] = await content.listContentItems(
    {
      slug: "next-pull-storefront-navigation",
      content_collection_id: collection.id,
    },
    { take: 1 },
  );
  if (!existingItem) {
    const item = AdminCreateContentItem.parse({
      title: "Next Pull Storefront Navigation",
      slug: "next-pull-storefront-navigation",
      body: JSON.stringify(navigation, null, 2),
      status: "published",
      published_at: new Date(),
    });
    await content.createContentItems({
      ...item,
      content_collection_id: collection.id,
    });
  }
  logger.info(
    existingItem
      ? "Existing storefront navigation preserved."
      : "Storefront navigation published.",
  );
}
