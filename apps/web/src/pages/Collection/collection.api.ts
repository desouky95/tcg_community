import { useChecklist, useDownloadChecklist } from "@tcg/react-query";

export const useCollectionPageApis = (id: string) => {
  const { data: collection, isLoading } = useChecklist(id, {
    withParams: true,
    query: {
      expand: "category,category.parent,subcategory",
    },
  });

  const { mutate } = useDownloadChecklist(id);

  return { collection, isLoading, download: mutate };
};
