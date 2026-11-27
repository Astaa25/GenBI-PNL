import { sanitizeRichHtml } from "@/lib/utils";

export function RichHtmlContent({
  html,
  className = "",
}: {
  html: string;
  className?: string;
}) {
  const safeHtml = sanitizeRichHtml(html);
  return (
    <div
      className={`genbi-prose ${className}`}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}

