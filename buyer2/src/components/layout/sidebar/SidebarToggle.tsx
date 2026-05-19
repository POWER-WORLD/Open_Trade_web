type SidebarToggleProps = {
  label?: string;
  onClick: () => void;
};

export function SidebarToggle({ label = "Filters", onClick }: SidebarToggleProps) {
  return (
    <button
      onClick={onClick}
      className="lg:hidden inline-flex items-center gap-2 text-sm text-primary font-semibold py-2 px-3 bg-primary/10 rounded-md"
      type="button"
      aria-label="Open filters"
    >
      <i className="fa-solid fa-sliders" />
      <span>{label}</span>
    </button>
  );
}
