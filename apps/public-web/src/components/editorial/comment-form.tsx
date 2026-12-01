"use client";

import { Button, Field, Textarea } from "@tcg/ui-web/components/primitives";
import { useActionState, useEffect, useRef } from "react";
import { postBlogComment, type CommentFormState } from "../../lib/cms/comment-actions";

const copy = {
  en: {
    label: "Your comment",
    hint: "Comments appear after review. Be kind and on topic.",
    submit: "Post comment",
    pending: "Thanks. Your comment will appear once it has been reviewed.",
    signin: "Your session ended. Sign in again to comment.",
    blocked: "Your account can't post comments right now.",
    invalid: "Write between 2 and 1,000 characters, without offensive language.",
    rate: "You just posted. Wait a moment before posting again.",
    failed: "We couldn't post your comment. Please try again.",
  },
  ar: {
    label: "تعليقك",
    hint: "تظهر التعليقات بعد المراجعة. التزم باللطف وموضوع المقال.",
    submit: "نشر التعليق",
    pending: "شكرًا. سيظهر تعليقك بعد مراجعته.",
    signin: "انتهت جلستك. سجّل الدخول مرة أخرى للتعليق.",
    blocked: "لا يمكن لحسابك نشر تعليقات حاليًا.",
    invalid: "اكتب من ٢ إلى ١٬٠٠٠ حرف بدون ألفاظ مسيئة.",
    rate: "نشرت تعليقًا للتو. انتظر قليلًا قبل النشر مرة أخرى.",
    failed: "تعذّر نشر تعليقك. حاول مرة أخرى.",
  },
};

export function CommentForm({ blogDocumentId, locale }: { blogDocumentId: string; locale: "en" | "ar" }) {
  const [state, action, isPending] = useActionState<CommentFormState, FormData>(postBlogComment, { status: "idle" });
  const formRef = useRef<HTMLFormElement>(null);
  const t = copy[locale];

  useEffect(() => {
    if (state.status === "pending") formRef.current?.reset();
  }, [state]);

  const error = state.status === "error" ? t[state.code] : undefined;

  return (
    <form ref={formRef} action={action} className="grid gap-4">
      <input type="hidden" name="blogDocumentId" value={blogDocumentId} />
      <Field label={t.label} hint={t.hint} error={error}>
        <Textarea name="content" required minLength={2} maxLength={1000} rows={4} />
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={isPending}>{t.submit}</Button>
        <p role="status" aria-live="polite" className="text-sm font-semibold text-success-600">
          {state.status === "pending" ? t.pending : ""}
        </p>
      </div>
    </form>
  );
}
