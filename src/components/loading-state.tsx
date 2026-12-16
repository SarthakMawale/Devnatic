type LoadingStateProps = {
  label?: string;
  variant?: "container" | "compact" | "page";
  className?: string;
};

export function LoadingIndicator({ className = "" }: { className?: string }) {
  return <span className={`loading-indicator ${className}`.trim()} aria-hidden="true" />;
}

export function LoadingState({
  label = "Loading...",
  variant = "container",
  className = "",
}: LoadingStateProps) {
  return (
    <div className={`loading-state loading-state-${variant} ${className}`.trim()} role="status" aria-live="polite" aria-busy="true">
      <LoadingIndicator />
      {label && <span className="loading-label">{label}</span>}
    </div>
  );
}
