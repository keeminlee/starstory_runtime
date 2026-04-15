type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
};

export function EmptyState(props: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl card-glass p-12 text-center">
      <h2 className="text-2xl font-serif italic text-foreground">{props.title}</h2>
      <p className="mt-3 max-w-xl text-sm text-muted-foreground">{props.description}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {props.actionHref && props.actionLabel ? (
          <a
            href={props.actionHref}
            className="rounded-full button-primary px-5 py-2 text-xs font-bold uppercase tracking-widest"
          >
            {props.actionLabel}
          </a>
        ) : null}
        {props.secondaryHref && props.secondaryLabel ? (
          <a
            href={props.secondaryHref}
            className="rounded-full px-5 py-2 text-xs font-bold uppercase tracking-widest border border-[var(--c-border,#e5e2dc)] text-muted-foreground hover:bg-black/5"
          >
            {props.secondaryLabel}
          </a>
        ) : null}
      </div>
    </div>
  );
}
