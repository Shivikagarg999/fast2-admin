const VARIANTS = {
  primary: "neon-btn border border-gold-500 font-semibold",
  secondary: "bg-gold-600 hover:bg-gold-700 text-white border border-gold-600",
  outline: "border border-gray-200 bg-white hover:bg-gray-50 text-gray-900 dark:bg-slate-800 dark:text-slate-200 dark:border-white/10",
  danger: "bg-red-50 hover:bg-red-100 text-red-600 border border-red-200",
  ghost: "bg-transparent hover:bg-gray-100 dark:hover:bg-white/5 text-gray-700 dark:text-slate-300 border border-transparent",
};

const Button = ({ children, variant = "primary", className = "", ...props }) => (
  <button
    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${className}`}
    {...props}
  >
    {children}
  </button>
);

export default Button;
