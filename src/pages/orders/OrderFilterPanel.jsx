import { useState } from "react";
import { FiFilter, FiX, FiChevronDown, FiChevronUp } from "react-icons/fi";

// Shared filter panel for the admin Orders and WhatsApp Orders lists.
// `fields`: [{ key, label, type: 'select'|'text'|'number'|'date', options?, placeholder? }]

const toISODate = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
};

export const DATE_PRESETS = [
    { label: "Today", range: () => { const t = new Date(); return [t, t]; } },
    { label: "Yesterday", range: () => { const y = new Date(); y.setDate(y.getDate() - 1); return [y, y]; } },
    { label: "Last 7 days", range: () => { const t = new Date(); const s = new Date(); s.setDate(s.getDate() - 6); return [s, t]; } },
    { label: "Last 30 days", range: () => { const t = new Date(); const s = new Date(); s.setDate(s.getDate() - 29); return [s, t]; } },
    { label: "This month", range: () => { const t = new Date(); return [new Date(t.getFullYear(), t.getMonth(), 1), t]; } },
    { label: "Last month", range: () => { const t = new Date(); return [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)]; } }
];

const inputClass =
    "w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-gray-900 text-sm " +
    "focus:outline-none focus:ring-2 focus:ring-gold-400 dark:bg-gray-800 dark:text-white dark:border-gray-600";

const OrderFilterPanel = ({ fields, values, onChange, onClear, defaults = {}, summary }) => {
    const [open, setOpen] = useState(true);

    const activeCount = fields.filter((f) => {
        const v = values[f.key];
        return v !== undefined && v !== "" && v !== (defaults[f.key] ?? "");
    }).length;

    const set = (key, value) => onChange({ ...values, [key]: value });

    const applyPreset = (preset) => {
        const [s, e] = preset.range();
        onChange({ ...values, startDate: toISODate(s), endDate: toISODate(e) });
    };

    const hasDates = fields.some((f) => f.key === "startDate");

    return (
        <div className="mb-6 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl shadow-sm shadow-black/5">
            <div className="flex items-center justify-between px-5 py-3">
                <button
                    type="button"
                    onClick={() => setOpen((o) => !o)}
                    className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white"
                >
                    <FiFilter className="w-4 h-4" />
                    Filters
                    {activeCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-gold-400 text-black">{activeCount} active</span>
                    )}
                    {open ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
                </button>
                <div className="flex items-center gap-3">
                    {summary && <span className="text-sm text-gray-600 dark:text-gray-300">{summary}</span>}
                    {activeCount > 0 && (
                        <button
                            type="button"
                            onClick={onClear}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200"
                        >
                            <FiX className="w-3 h-3" /> Clear all
                        </button>
                    )}
                </div>
            </div>

            {open && (
                <div className="px-5 pb-5 border-t border-gray-100 dark:border-gray-700 pt-4">
                    {hasDates && (
                        <div className="flex flex-wrap gap-2 mb-4">
                            {DATE_PRESETS.map((p) => (
                                <button
                                    key={p.label}
                                    type="button"
                                    onClick={() => applyPreset(p)}
                                    className="px-3 py-1 rounded-full text-xs font-medium border border-gray-200 text-gray-700 hover:bg-gold-50 dark:text-gray-200 dark:border-gray-600"
                                >
                                    {p.label}
                                </button>
                            ))}
                        </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
                        {fields.map((f) => (
                            <label key={f.key} className="block">
                                <span className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{f.label}</span>
                                {f.type === "select" ? (
                                    <select value={values[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} className={inputClass}>
                                        {f.options.map((o) => (
                                            <option key={o.value} value={o.value}>{o.label}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        type={f.type || "text"}
                                        value={values[f.key] ?? ""}
                                        placeholder={f.placeholder}
                                        min={f.type === "number" ? 0 : undefined}
                                        onChange={(e) => set(f.key, e.target.value)}
                                        className={inputClass}
                                    />
                                )}
                            </label>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrderFilterPanel;
