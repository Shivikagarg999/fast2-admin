import React, { useEffect, useState } from "react";
import { FiRotateCcw, FiSend, FiSearch } from "react-icons/fi";

const BASE_URL = `${(import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || 'https://admin.gmkart.com/proxy'}/api/admin/notifications`;

const CATEGORY_TABS = [
  { key: 'all', label: 'All' },
  { key: 'retention', label: 'Cart & Retention' },
  { key: 'order', label: 'Orders' },
  { key: 'payment', label: 'Payments' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'driver', label: 'Driver' },
  { key: 'account', label: 'Account' },
];

const CATEGORY_BADGES = {
  retention: 'bg-amber-100 text-amber-800',
  order: 'bg-blue-100 text-blue-800',
  payment: 'bg-emerald-100 text-emerald-800',
  delivery: 'bg-indigo-100 text-indigo-800',
  driver: 'bg-purple-100 text-purple-800',
  account: 'bg-pink-100 text-pink-800',
};

const getHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('adminToken') || localStorage.getItem('token') || ''}`,
  'Content-Type': 'application/json',
});

const DynamicNotificationTemplates = ({ showToast }) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [savingKey, setSavingKey] = useState(null);
  const [resettingKey, setResettingKey] = useState(null);
  const [runningKey, setRunningKey] = useState(null);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/templates`, { headers: getHeaders() });
      const result = await res.json();
      if (result.success) {
        setTemplates(result.data || []);
      } else {
        showToast?.(result.message || 'Failed to load notification templates', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast?.('Failed to load notification templates', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const updateField = (key, field, value) => {
    setTemplates((prev) =>
      prev.map((item) => (item.key === key ? { ...item, [field]: value } : item))
    );
  };

  const handleSave = async (tpl) => {
    setSavingKey(tpl.key);
    try {
      const payload = {
        isEnabled: Boolean(tpl.isEnabled),
        title: tpl.title,
        body: tpl.body,
      };
      if (tpl.key === 'cart_abandonment' || tpl.key === 'winback') {
        payload.whatsappEnabled = Boolean(tpl.whatsappEnabled);
        payload.whatsappTemplateName = tpl.whatsappTemplateName || '';
        payload.whatsappLanguage = tpl.whatsappLanguage || 'en_US';
      }
      if (tpl.key === 'cart_abandonment') {
        payload.abandonAfterMinutes = Number(tpl.abandonAfterMinutes) || 60;
        payload.sweepWindowMinutes = Number(tpl.sweepWindowMinutes) || 60;
        payload.cooldownHours = Number(tpl.cooldownHours ?? 24);
      }
      if (tpl.key === 'winback') {
        payload.inactiveAfterDays = Number(tpl.inactiveAfterDays) || 14;
        payload.cooldownDays = Number(tpl.cooldownDays ?? 14);
      }

      const res = await fetch(`${BASE_URL}/templates/${tpl.key}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (result.success) {
        showToast?.(`${tpl.label} saved!`);
        setTemplates((prev) =>
          prev.map((item) => (item.key === tpl.key ? result.data : item))
        );
      } else {
        showToast?.(result.message || 'Failed to save template', 'error');
      }
    } catch (err) {
      showToast?.(err.message || 'Network error', 'error');
    } finally {
      setSavingKey(null);
    }
  };

  const handleReset = async (tpl) => {
    if (!window.confirm(`Reset "${tpl.label}" back to its default text and settings?`)) return;
    setResettingKey(tpl.key);
    try {
      const res = await fetch(`${BASE_URL}/templates/${tpl.key}/reset`, {
        method: 'POST',
        headers: getHeaders(),
      });
      const result = await res.json();
      if (result.success) {
        showToast?.(`${tpl.label} reset to default`);
        setTemplates((prev) =>
          prev.map((item) => (item.key === tpl.key ? result.data : item))
        );
      } else {
        showToast?.(result.message || 'Failed to reset template', 'error');
      }
    } catch (err) {
      showToast?.(err.message || 'Network error', 'error');
    } finally {
      setResettingKey(null);
    }
  };

  const handleRunNow = async (tpl) => {
    if (!window.confirm(`Run "${tpl.label}" sweep right now?`)) return;
    setRunningKey(tpl.key);
    try {
      const res = await fetch(`${BASE_URL}/templates/${tpl.key}/run`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ ignoreCooldown: false }),
      });
      const result = await res.json();
      if (result.success) {
        showToast?.(result.message || 'Reminders sent!');
        fetchTemplates();
      } else {
        showToast?.(result.message || 'Failed to run sweep', 'error');
      }
    } catch (err) {
      showToast?.(err.message || 'Network error', 'error');
    } finally {
      setRunningKey(null);
    }
  };

  const filteredTemplates = templates.filter((tpl) => {
    if (activeCategory !== 'all' && tpl.category !== activeCategory) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      tpl.label?.toLowerCase().includes(q) ||
      tpl.description?.toLowerCase().includes(q) ||
      tpl.title?.toLowerCase().includes(q) ||
      tpl.body?.toLowerCase().includes(q) ||
      tpl.key?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mt-6 glass rounded-2xl p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4 pb-3 border-b border-gray-100">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            🛒 Cart Abandonment &amp; All Dynamic Notifications
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Edit any automated or system notification — including the abandoned cart reminder, win-back, order status, payment, delivery, and driver alerts.
          </p>
        </div>

        <div className="relative w-full lg:w-64">
          <FiSearch className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notifications..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-white text-gray-900"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveCategory(tab.key)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold transition-colors"
            style={{
              backgroundColor: activeCategory === tab.key ? 'black' : 'white',
              color: activeCategory === tab.key ? 'white' : '#374151',
              border: activeCategory === tab.key ? '1px solid black' : '1px solid #d1d5db',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-gray-400 py-8 text-center">Loading notification templates...</p>
      ) : filteredTemplates.length === 0 ? (
        <p className="text-sm text-gray-400 py-8 text-center">No matching notification templates found.</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredTemplates.map((tpl) => {
            const isRetention = tpl.key === 'cart_abandonment' || tpl.key === 'winback';
            return (
              <div
                key={tpl.key}
                className={`border rounded-xl p-4 flex flex-col justify-between space-y-3 ${
                  tpl.key === 'cart_abandonment'
                    ? 'border-amber-300 bg-amber-50/40'
                    : 'border-gray-200 bg-gray-50/40'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-gray-900">{tpl.label}</h3>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${CATEGORY_BADGES[tpl.category] || 'bg-gray-100 text-gray-700'}`}>
                          {tpl.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5">{tpl.description}</p>
                    </div>

                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold flex-shrink-0">
                      <input
                        type="checkbox"
                        checked={Boolean(tpl.isEnabled)}
                        onChange={(e) => updateField(tpl.key, 'isEnabled', e.target.checked)}
                        className="w-4 h-4 rounded accent-green-600"
                      />
                      <span className={tpl.isEnabled ? 'text-green-700' : 'text-gray-400'}>
                        {tpl.isEnabled ? 'ON' : 'OFF'}
                      </span>
                    </label>
                  </div>

                  {tpl.placeholders?.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-gray-500">
                      <span>Variables:</span>
                      {tpl.placeholders.map((ph) => (
                        <code key={ph} className="bg-white border border-gray-200 px-1.5 py-0.5 rounded text-gray-700">
                          {`{{${ph}}}`}
                        </code>
                      ))}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Title <span className="text-gray-400 text-[11px]">({(tpl.title || '').length}/120)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={tpl.title || ''}
                      onChange={(e) => updateField(tpl.key, 'title', e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-white text-gray-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Message <span className="text-gray-400 text-[11px]">({(tpl.body || '').length}/500)</span>
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={tpl.body || ''}
                      onChange={(e) => updateField(tpl.key, 'body', e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-white text-gray-900"
                    />
                  </div>

                  {tpl.key === 'cart_abandonment' && (
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600 mb-1">Wait (mins)</label>
                        <input
                          type="number"
                          min={1}
                          value={tpl.abandonAfterMinutes ?? 60}
                          onChange={(e) => updateField(tpl.key, 'abandonAfterMinutes', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white text-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600 mb-1">Window (mins)</label>
                        <input
                          type="number"
                          min={5}
                          value={tpl.sweepWindowMinutes ?? 60}
                          onChange={(e) => updateField(tpl.key, 'sweepWindowMinutes', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white text-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600 mb-1">Cooldown (hrs)</label>
                        <input
                          type="number"
                          min={0}
                          value={tpl.cooldownHours ?? 24}
                          onChange={(e) => updateField(tpl.key, 'cooldownHours', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white text-gray-900"
                        />
                      </div>
                    </div>
                  )}

                  {tpl.key === 'winback' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600 mb-1">Inactive After (days)</label>
                        <input
                          type="number"
                          min={1}
                          value={tpl.inactiveAfterDays ?? 14}
                          onChange={(e) => updateField(tpl.key, 'inactiveAfterDays', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white text-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600 mb-1">Cooldown (days)</label>
                        <input
                          type="number"
                          min={0}
                          value={tpl.cooldownDays ?? 14}
                          onChange={(e) => updateField(tpl.key, 'cooldownDays', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white text-gray-900"
                        />
                      </div>
                    </div>
                  )}

                  {isRetention && (
                    <div className="border-t border-gray-200 pt-2.5 space-y-2">
                      <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-gray-700">
                        <input
                          type="checkbox"
                          checked={Boolean(tpl.whatsappEnabled)}
                          onChange={(e) => updateField(tpl.key, 'whatsappEnabled', e.target.checked)}
                          className="w-3.5 h-3.5 rounded accent-green-600"
                        />
                        Also send WhatsApp template
                      </label>
                      {tpl.whatsappEnabled && (
                        <div className="grid grid-cols-3 gap-2">
                          <div className="col-span-2">
                            <label className="block text-[11px] font-medium text-gray-600 mb-1">WhatsApp Template Name</label>
                            <input
                              type="text"
                              value={tpl.whatsappTemplateName || ''}
                              onChange={(e) => updateField(tpl.key, 'whatsappTemplateName', e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white text-gray-900"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-gray-600 mb-1">Language</label>
                            <input
                              type="text"
                              value={tpl.whatsappLanguage || 'en_US'}
                              onChange={(e) => updateField(tpl.key, 'whatsappLanguage', e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 bg-white text-gray-900"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {isRetention && tpl.lastRunAt && (
                    <p className="text-[11px] text-gray-400">
                      Last sweep: {new Date(tpl.lastRunAt).toLocaleString('en-IN')} ({tpl.lastSentCount || 0} sent)
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => handleSave(tpl)}
                    disabled={savingKey === tpl.key}
                    className="flex-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-black hover:bg-gray-800 disabled:opacity-50"
                  >
                    {savingKey === tpl.key ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReset(tpl)}
                    disabled={resettingKey === tpl.key}
                    title="Reset to default"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 disabled:opacity-50"
                  >
                    <FiRotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                  {isRetention && (
                    <button
                      type="button"
                      onClick={() => handleRunNow(tpl)}
                      disabled={runningKey === tpl.key}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-green-600 hover:bg-green-700 disabled:opacity-50"
                    >
                      <FiSend className="w-3.5 h-3.5" />
                      {runningKey === tpl.key ? 'Sending...' : 'Send Now'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DynamicNotificationTemplates;
