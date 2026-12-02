const Card = ({ children, className = "", padded = true, solid = false }) => (
  <div
    className={`rounded-2xl border transition-shadow ${
      solid
        ? "bg-gold-400 border-gold-400 text-black"
        : "glass text-slate-900 dark:text-slate-100"
    } ${padded ? "p-6" : ""} ${className}`}
  >
    {children}
  </div>
);

export default Card;
