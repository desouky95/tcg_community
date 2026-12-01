import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import { safeImage } from "./safe-url";

export const proseClassName =
  "space-y-6 text-lg leading-[1.75] text-foreground [&_a]:font-semibold [&_a]:text-foreground [&_a]:underline [&_a]:decoration-secondary-500 [&_a]:decoration-2 [&_a]:underline-offset-4 [&_a:hover]:decoration-foreground [&_blockquote]:border-s [&_blockquote]:border-wax-line [&_blockquote]:ps-6 [&_blockquote]:font-display [&_blockquote]:text-xl [&_blockquote]:leading-snug [&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.9em] [&_del]:text-muted-foreground [&_h2]:pt-8 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:leading-tight [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-balance [&_h3]:pt-6 [&_h3]:font-display [&_h3]:text-2xl [&_h3]:leading-snug [&_h3]:font-semibold [&_h3]:text-balance [&_h4]:pt-4 [&_h4]:font-display [&_h4]:text-xl [&_h4]:font-semibold [&_h5]:font-display [&_h5]:font-semibold [&_h6]:font-display [&_h6]:font-semibold [&_hr]:my-12 [&_hr]:border-wax-line [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl [&_li]:ps-1 [&_li+li]:mt-2 [&_ol]:list-decimal [&_ol]:ps-6 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-primary-500 [&_pre]:p-5 [&_pre]:text-base [&_pre]:text-paper-50 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_strong]:font-semibold [&_table]:w-full [&_table]:border-collapse [&_table]:text-base [&_td]:border-b [&_td]:border-wax-line [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-top [&_th]:border-b [&_th]:border-foreground [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-start [&_th]:font-display [&_th]:font-semibold [&_ul]:list-disc [&_ul]:ps-6 [&_.contains-task-list]:list-none [&_.contains-task-list]:ps-0 [&_input[type=checkbox]]:me-2 [&_input[type=checkbox]]:accent-secondary-500";

export function EditorialMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      skipHtml
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => <h2>{children}</h2>,
        table: ({ children }) => (
          <div className="overflow-x-auto">
            <table>{children}</table>
          </div>
        ),
      }}
      urlTransform={(url, key) =>
        key === "src" && url.startsWith("/uploads/")
          ? safeImage(url)
          : defaultUrlTransform(url)
      }
    >
      {children}
    </ReactMarkdown>
  );
}
