/**
 * ============================================================
 * PhishNix Dashboard - Loading Spinner Component
 * ============================================================
 */

export default function LoadingSpinner({ size = 'md', text = '' }) {
  const sizes = {
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-8">
      <div className={`${sizes[size]} border-surface-light border-t-primary rounded-full animate-spin`} />
      {text && <p className="text-sm text-muted">{text}</p>}
    </div>
  );
}
