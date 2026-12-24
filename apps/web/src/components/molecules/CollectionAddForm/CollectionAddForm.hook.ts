import { zodResolver } from "@hookform/resolvers/zod";
import { useAddChecklist } from "@tcg/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  collectionFormSchema,
  type CollectionFormValues,
} from "../collectionFormSchema";

export const useCollectionAddForm = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const addChecklist = useAddChecklist();
  const [checklistFile, setChecklistFile] = useState<File | null>(null);

  const schema = collectionFormSchema(t);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CollectionFormValues>({
    mode: "all",
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      type: "sticker",
      year: String(new Date().getFullYear()),
      totalCards: "0",
      categoryId: "",
      coverImage: null,
    },
  });

  const saving = addChecklist.isPending;

  const onSubmit = handleSubmit(async (data) => {
    try {
      const payload = new FormData();
      payload.append("name", data.name.trim());
      payload.append("type", data.type);
      payload.append("year", data.year);
      payload.append("totalCards", data.totalCards);
      payload.append("categoryId", data.categoryId);
      if (checklistFile) payload.append("file", checklistFile);
      if (data.coverImage) payload.append("coverImage", data.coverImage);

      await addChecklist.mutateAsync(payload);
      toast.success(t("admin.collections.created"));

      navigate("/admin/collections");
    } catch {
      toast.error(t("admin.collections.errors.save"));
    }
  });
  return {
    saving,
    handleSubmit: onSubmit,
    control,
    checklistFile,
    setChecklistFile,
    t,
    errors,
  };
};
