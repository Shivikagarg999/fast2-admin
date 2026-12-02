const SIZES = {
  sm: "h-5 w-5 border-2",
  md: "h-8 w-8 border-2",
  lg: "h-12 w-12 border-[3px]",
};

// Standard gold-brand spinner used across every loading state in the admin
// (page loads, table sections, modals) so it looks the same everywhere.
const Loader = ({ size = "md", label, className = "", fullPage = false }) => {
  const spinner = (
    <div
      className={`animate-spin rounded-full border-gold-500 border-t-transparent ${SIZES[size] || SIZES.md} ${className}`}
    />
  );

  if (!label && !fullPage) return spinner;

  const content = (
    <div className="flex flex-col items-center justify-center gap-3">
      {spinner}
      {label && <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>}
    </div>
  );

  if (fullPage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gold-50 dark:bg-gray-900">
        {content}
      </div>
    );
  }

  return content;
};

export default Loader;
