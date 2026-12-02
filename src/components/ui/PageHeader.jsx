const PageHeader = ({ title, subtitle, actions }) => (
  <div className="flex items-start justify-between flex-wrap gap-3 mb-6">
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
        <span className="w-1.5 h-6 rounded-full bg-gold-500 shrink-0" />
        <span>{title}</span>
      </h1>
      {subtitle && (
        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm ml-4">{subtitle}</p>
      )}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
  </div>
);

export default PageHeader;
