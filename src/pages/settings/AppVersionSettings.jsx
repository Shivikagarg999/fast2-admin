import { useState, useEffect } from "react";
import { FiSmartphone, FiCheck, FiAlertCircle } from "react-icons/fi";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import PageHeader from "../../components/ui/PageHeader";

const BASE_URL = `${(import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || 'https://admin.gmkart.com/proxy'}/api/app-config`;

const APPS = [
  { value: 'customer', label: 'Customer App (GMKart)' },
  { value: 'driver', label: 'Driver App (GMKart Captain)' },
];

const emptyForm = {
  minVersionCode: '',
  latestVersionCode: '',
  playStoreUrl: '',
  updateMessage: '',
  productServiceRadiusKm: '5',
  freeDeliveryThreshold: '199',
  deliverySlabs: [{ fromKm: 0, toKm: 5, chargeType: 'flat', rate: 20 }],
  driverPayoutSlabs: [
    { fromKm: 0, toKm: 3, chargeType: 'flat', rate: 30 },
    { fromKm: 3, toKm: 100, chargeType: 'per_km', rate: 10 }
  ],
  headerGradientStart: '',
  headerGradientEnd: '',
  homeAnimationUrl: '',
  whatsappWelcomeMessage: '',
};

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

const AppVersionSettings = () => {
  const [selectedApp, setSelectedApp] = useState('customer');
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchConfig(selectedApp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedApp]);

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('adminToken') || localStorage.getItem('token') || ''}`
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchConfig = async (app) => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}?app=${app}`);
      const result = await res.json();
      if (result.success) {
        setForm({
          minVersionCode: String(result.minVersionCode ?? ''),
          latestVersionCode: String(result.latestVersionCode ?? ''),
          playStoreUrl: result.playStoreUrl || '',
          updateMessage: result.updateMessage || '',
          productServiceRadiusKm: String(result.productServiceRadiusKm ?? 5),
          freeDeliveryThreshold: String(result.freeDeliveryThreshold ?? 199),
          deliverySlabs: result.deliverySlabs?.length
            ? result.deliverySlabs
            : [{ fromKm: 0, toKm: 5, chargeType: 'flat', rate: 20 }],
          driverPayoutSlabs: result.driverPayoutSlabs?.length
            ? result.driverPayoutSlabs
            : [
                { fromKm: 0, toKm: 3, chargeType: 'flat', rate: 30 },
                { fromKm: 3, toKm: 100, chargeType: 'per_km', rate: 10 }
              ],
          homeAnimationUrl: result.homeAnimationUrl || '',
          headerGradientStart: result.headerGradientStart || '',
          headerGradientEnd: result.headerGradientEnd || '',
          whatsappWelcomeMessage: result.whatsappWelcomeMessage || '',
        });
      } else {
        showToast('Failed to load app version settings.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to load app version settings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSlabChange = (slabsField, index, field, value) => {
    setForm((prev) => {
      const slabs = prev[slabsField].map((slab, i) => {
        if (i !== index) return slab;
        return { ...slab, [field]: field === 'chargeType' ? value : Number(value) };
      });
      // Keep each row's "From" locked to the previous row's "To" so slabs stay contiguous.
      for (let i = 1; i < slabs.length; i++) {
        slabs[i] = { ...slabs[i], fromKm: slabs[i - 1].toKm };
      }
      return { ...prev, [slabsField]: slabs };
    });
  };

  const handleAddSlab = (slabsField, defaultRate = 5) => {
    setForm((prev) => {
      const lastToKm = prev[slabsField][prev[slabsField].length - 1]?.toKm ?? 0;
      return {
        ...prev,
        [slabsField]: [
          ...prev[slabsField],
          { fromKm: lastToKm, toKm: lastToKm + 5, chargeType: 'per_km', rate: defaultRate },
        ],
      };
    });
  };

  const handleRemoveSlab = (slabsField, index) => {
    setForm((prev) => {
      if (prev[slabsField].length <= 1) return prev;
      const slabs = prev[slabsField].filter((_, i) => i !== index);
      for (let i = 1; i < slabs.length; i++) {
        slabs[i] = { ...slabs[i], fromKm: slabs[i - 1].toKm };
      }
      return { ...prev, [slabsField]: slabs };
    });
  };

  const validateSlabs = (slabs) => {
    if (!slabs.length) return 'Add at least one delivery slab.';
    if (slabs[0].fromKm !== 0) return 'The first slab must start at 0 km.';
    for (let i = 0; i < slabs.length; i++) {
      const slab = slabs[i];
      if (!(slab.toKm > slab.fromKm)) return `Slab ${i + 1}: "To" must be greater than "From".`;
      if (!(slab.rate >= 0)) return `Slab ${i + 1}: rate must be 0 or greater.`;
      if (i > 0 && slab.fromKm !== slabs[i - 1].toKm) return `Slab ${i + 1} must start where slab ${i} ends.`;
    }
    return null;
  };

  const handleAnimationUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const body = new FormData();
    body.append('animation', file);
    try {
      const res = await fetch(`${BASE_URL}/home-animation`, {
        method: 'POST',
        headers: getHeaders(),
        body,
      });
      const result = await res.json();
      if (result.success) {
        handleChange('homeAnimationUrl', result.url);
        showToast('Home animation uploaded');
      } else {
        showToast(result.message || 'Upload failed', 'error');
      }
    } catch {
      showToast('Upload failed', 'error');
    }
  };

  const removeAnimation = async () => {
    try {
      const res = await fetch(`${BASE_URL}/home-animation`, { method: 'DELETE', headers: getHeaders() });
      const result = await res.json();
      if (result.success) {
        handleChange('homeAnimationUrl', '');
        showToast('Home animation removed');
      } else {
        showToast('Failed to remove animation', 'error');
      }
    } catch {
      showToast('Failed to remove animation', 'error');
    }
  };

  const handleSave = async () => {
    if (!form.minVersionCode || isNaN(Number(form.minVersionCode))) {
      showToast('Minimum required version code must be a number.', 'error');
      return;
    }
    if (selectedApp === 'customer' &&
        (form.freeDeliveryThreshold === '' || Number(form.freeDeliveryThreshold) < 0)) {
      showToast('Free delivery threshold must be 0 or greater.', 'error');
      return;
    }
    if (selectedApp === 'customer') {
      const slabError = validateSlabs(form.deliverySlabs);
      if (slabError) {
        showToast(slabError, 'error');
        return;
      }
      if (form.headerGradientStart && !HEX_COLOR_PATTERN.test(form.headerGradientStart)) {
        showToast('Header gradient start must be a valid hex color.', 'error');
        return;
      }
      if (form.headerGradientEnd && !HEX_COLOR_PATTERN.test(form.headerGradientEnd)) {
        showToast('Header gradient end must be a valid hex color.', 'error');
        return;
      }
      if (!!form.headerGradientStart !== !!form.headerGradientEnd) {
        showToast('Set both header gradient colors, or clear both.', 'error');
        return;
      }
    }
    if (selectedApp === 'driver') {
      const payoutSlabError = validateSlabs(form.driverPayoutSlabs);
      if (payoutSlabError) {
        showToast(payoutSlabError, 'error');
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch(BASE_URL, {
        method: 'PUT',
        headers: { ...getHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          app: selectedApp,
          minVersionCode: Number(form.minVersionCode),
          latestVersionCode: form.latestVersionCode ? Number(form.latestVersionCode) : undefined,
          playStoreUrl: form.playStoreUrl,
          updateMessage: form.updateMessage,
          ...(selectedApp === 'customer' && {
            freeDeliveryThreshold: Number(form.freeDeliveryThreshold),
            deliverySlabs: form.deliverySlabs,
            headerGradientStart: form.headerGradientStart,
            headerGradientEnd: form.headerGradientEnd,
            whatsappWelcomeMessage: form.whatsappWelcomeMessage
          }),
          ...(selectedApp === 'driver' && {
            driverPayoutSlabs: form.driverPayoutSlabs
          }),
        })
      });
      const result = await res.json();
      if (result.success) {
        showToast('App version settings updated successfully!');
      } else {
        showToast(result.error || 'Failed to update app version settings.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to update app version settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-7 max-w-3xl bg-[var(--page)] text-slate-900 dark:text-slate-100 min-h-screen">
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <FiSmartphone className="w-6 h-6" />
            App Version / Force Update
          </span>
        }
        subtitle={
          <>
            Set the minimum app version users must have installed. Anyone on an older
            version will see a mandatory "Update Required" screen and won't be able to
            use the app until they update. Only raise this <strong>after</strong> the new
            version is live and downloadable on the Play Store — not right after building it.
          </>
        }
      />

      {toast && (
        <div className={`mb-4 p-3 rounded-xl flex items-center gap-2 text-sm ${toast.type === 'error' ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'}`}>
          {toast.type === 'error' ? <FiAlertCircle className="w-4 h-4" /> : <FiCheck className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">App</label>
        <div className="flex gap-2 bg-white rounded-full p-1 border border-gray-100 w-fit">
          {APPS.map((app) => (
            <button
              key={app.value}
              onClick={() => setSelectedApp(app.value)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                selectedApp === app.value
                  ? 'bg-black text-white'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {app.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-gray-500">Loading...</div>
      ) : (
        <div className="space-y-5">
          {selectedApp === 'customer' && (
            <Card className="!border-gold-300 !bg-gold-50 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Delivery Charge Slabs
                </label>
                <p className="text-xs text-gray-600 mb-3">
                  Delivery charge is based on the customer's distance from the shop. Rates are
                  cumulative across bands (like tax brackets). The last band's "To" also sets
                  how far customers can be to see this shop's products.
                </p>
                <div className="space-y-2">
                  <div className="grid grid-cols-[1fr_1fr_1.2fr_1fr_auto] gap-2 text-xs font-semibold text-gray-600 px-1">
                    <span>From (km)</span>
                    <span>To (km)</span>
                    <span>Type</span>
                    <span>Rate (₹)</span>
                    <span></span>
                  </div>
                  {form.deliverySlabs.map((slab, index) => (
                    <div key={index} className="grid grid-cols-[1fr_1fr_1.2fr_1fr_auto] gap-2 items-center">
                      <input
                        type="number"
                        value={slab.fromKm}
                        disabled
                        className="w-full px-3 py-2 border border-gray-200 bg-gray-100 rounded-lg text-gray-500"
                      />
                      <input
                        type="number"
                        min={slab.fromKm}
                        step="0.1"
                        value={slab.toKm}
                        onChange={(e) => handleSlabChange('deliverySlabs', index, 'toKm', e.target.value)}
                        className="w-full px-3 py-2 border border-gold-300 rounded-lg focus:ring-2 focus:ring-gold-400 focus:border-transparent"
                      />
                      <select
                        value={slab.chargeType}
                        onChange={(e) => handleSlabChange('deliverySlabs', index, 'chargeType', e.target.value)}
                        className="w-full px-3 py-2 border border-gold-300 rounded-lg focus:ring-2 focus:ring-gold-400 focus:border-transparent"
                      >
                        <option value="flat">Flat</option>
                        <option value="per_km">Per km</option>
                      </select>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={slab.rate}
                        onChange={(e) => handleSlabChange('deliverySlabs', index, 'rate', e.target.value)}
                        className="w-full px-3 py-2 border border-gold-300 rounded-lg focus:ring-2 focus:ring-gold-400 focus:border-transparent"
                      />
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() => handleRemoveSlab('deliverySlabs', index)}
                        disabled={form.deliverySlabs.length <= 1}
                        className="!px-3 !py-2 !rounded-lg text-xs"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleAddSlab('deliverySlabs', 5)}
                  className="!rounded-lg mt-3 text-xs"
                >
                  + Add Slab
                </Button>
                <p className="text-xs text-gray-600 mt-3">
                  Customers within <strong>{form.deliverySlabs[form.deliverySlabs.length - 1]?.toKm ?? 0} km</strong> will see this shop's products.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Free Delivery Above
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.freeDeliveryThreshold}
                  onChange={(e) => handleChange('freeDeliveryThreshold', e.target.value)}
                  className="w-full px-3 py-2 border border-gold-300 rounded-lg focus:ring-2 focus:ring-gold-400 focus:border-transparent"
                />
                <p className="text-xs text-gray-600 mt-1">Applied per shop. Set 0 to disable default free delivery.</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  App Header Gradient
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={form.headerGradientStart || '#F0FAFF'}
                    onChange={(e) => handleChange('headerGradientStart', e.target.value)}
                    className="h-10 w-14 rounded border border-gray-300 cursor-pointer"
                  />
                  <span className="text-xs text-gray-500">Start</span>
                  <input
                    type="color"
                    value={form.headerGradientEnd || '#D6F0FB'}
                    onChange={(e) => handleChange('headerGradientEnd', e.target.value)}
                    className="h-10 w-14 rounded border border-gray-300 cursor-pointer"
                  />
                  <span className="text-xs text-gray-500">End</span>
                  <div
                    className="h-10 flex-1 rounded-lg border border-gray-300"
                    style={{
                      background: `linear-gradient(135deg, ${form.headerGradientStart || '#F0FAFF'}, ${form.headerGradientEnd || '#D6F0FB'})`
                    }}
                  />
                  {(form.headerGradientStart || form.headerGradientEnd) && (
                    <button
                      type="button"
                      onClick={() => {
                        handleChange('headerGradientStart', '');
                        handleChange('headerGradientEnd', '');
                      }}
                      className="text-xs font-medium text-gray-500 hover:text-gray-700 underline whitespace-nowrap"
                    >
                      Reset to default
                    </button>
                  )}
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  Colors the customer app's home header background (like Blinkit's seasonal header colors). Leave unset to use the app's built-in default.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  App Home Animation (GIF)
                </label>
                {form.homeAnimationUrl && (
                  <div className="flex items-center gap-3 mb-2">
                    <img src={form.homeAnimationUrl} alt="Home animation" className="h-20 rounded border border-gray-300" />
                    <button
                      type="button"
                      onClick={removeAnimation}
                      className="text-xs font-medium text-red-600 hover:text-red-800 underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/gif,image/webp,image/png,image/jpeg"
                  onChange={handleAnimationUpload}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
                <p className="text-xs text-gray-600 mt-1">
                  Shown only in the customer app home page, below the search bar. Upload an animated GIF. Recommended width 1200 px.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  WhatsApp Welcome Message
                </label>
                <textarea
                  value={form.whatsappWelcomeMessage}
                  onChange={(e) => handleChange('whatsappWelcomeMessage', e.target.value)}
                  rows={3}
                  placeholder="Welcome to GMKart! 🛒 Tap below to browse products."
                  className="w-full px-3 py-2 border border-gold-300 rounded-lg focus:ring-2 focus:ring-gold-400 focus:border-transparent"
                />
                <p className="text-xs text-gray-600 mt-1">
                  First message a WhatsApp customer sees when they say hi / "start". A "View Catalog" button is shown below it automatically. Leave blank to use the built-in default.
                </p>
              </div>
            </Card>
          )}

          {selectedApp === 'driver' && (
            <Card className="!border-gray-200 !bg-gray-50 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Driver Payout Slabs
                </label>
                <p className="text-xs text-gray-600 mb-3">
                  What a driver earns for a delivery, based on the distance from the shop
                  (pickup) to the customer (drop). A trip longer than the last band's "To"
                  is still paid, at that last band's rate.
                </p>
                <div className="space-y-2">
                  <div className="grid grid-cols-[1fr_1fr_1.2fr_1fr_auto] gap-2 text-xs font-semibold text-gray-600 px-1">
                    <span>From (km)</span>
                    <span>To (km)</span>
                    <span>Type</span>
                    <span>Rate (₹)</span>
                    <span></span>
                  </div>
                  {form.driverPayoutSlabs.map((slab, index) => (
                    <div key={index} className="grid grid-cols-[1fr_1fr_1.2fr_1fr_auto] gap-2 items-center">
                      <input
                        type="number"
                        value={slab.fromKm}
                        disabled
                        className="w-full px-3 py-2 border border-gray-200 bg-gray-100 rounded-lg text-gray-500"
                      />
                      <input
                        type="number"
                        min={slab.fromKm}
                        step="0.1"
                        value={slab.toKm}
                        onChange={(e) => handleSlabChange('driverPayoutSlabs', index, 'toKm', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                      <select
                        value={slab.chargeType}
                        onChange={(e) => handleSlabChange('driverPayoutSlabs', index, 'chargeType', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                      >
                        <option value="flat">Flat</option>
                        <option value="per_km">Per km</option>
                      </select>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={slab.rate}
                        onChange={(e) => handleSlabChange('driverPayoutSlabs', index, 'rate', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() => handleRemoveSlab('driverPayoutSlabs', index)}
                        disabled={form.driverPayoutSlabs.length <= 1}
                        className="!px-3 !py-2 !rounded-lg text-xs"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleAddSlab('driverPayoutSlabs', 10)}
                  className="!rounded-lg mt-3 text-xs"
                >
                  + Add Slab
                </Button>
              </div>
            </Card>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Minimum Required Version Code *
            </label>
            <input
              type="number"
              value={form.minVersionCode}
              onChange={(e) => handleChange('minVersionCode', e.target.value)}
              placeholder="e.g. 7"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              This is the build number (the number after the + in pubspec.yaml's version, e.g. 1.0.0+7 → 7).
              Anyone below this is forced to update.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Latest Version Code (informational)
            </label>
            <input
              type="number"
              value={form.latestVersionCode}
              onChange={(e) => handleChange('latestVersionCode', e.target.value)}
              placeholder="e.g. 7"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Play Store URL
            </label>
            <input
              type="text"
              value={form.playStoreUrl}
              onChange={(e) => handleChange('playStoreUrl', e.target.value)}
              placeholder="https://play.google.com/store/apps/details?id=..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Update Message
            </label>
            <textarea
              value={form.updateMessage}
              onChange={(e) => handleChange('updateMessage', e.target.value)}
              rows={3}
              placeholder="A new version of the app is available. Please update to continue."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
            />
          </div>

          <Button onClick={handleSave} disabled={saving} variant="primary">
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      )}
    </div>
  );
};

export default AppVersionSettings;
