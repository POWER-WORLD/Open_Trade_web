type BreadcrumbsProps = {
  items: string[];
  className?: string;
};

export function Breadcrumbs({ items, className = "" }: BreadcrumbsProps) {
  if (!items.length) {
    return null;
  }

  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        {items.map((item, index) => (
          <li key={`${item}-${index}`} className="inline-flex items-center gap-1.5">
            {index > 0 ? <i className="fa-solid fa-angle-right text-[10px] text-slate-400" aria-hidden /> : null}
            <span className={index === items.length - 1 ? "font-semibold text-slate-700" : ""}>{item}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
