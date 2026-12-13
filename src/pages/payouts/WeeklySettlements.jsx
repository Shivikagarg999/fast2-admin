import { useState, useEffect, useCallback } from 'react';
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import StatCard from "../../components/ui/StatCard";
import PageHeader from "../../components/ui/PageHeader";
import Loader from "../../components/ui/Loader";
import { FiRefreshCw, FiX, FiCheck, FiTruck, FiShoppingBag, FiCopy, FiPlay } from 'react-icons/fi';

// Weekly payouts to sellers and drivers. Every Monday the server closes the
// previous week (Mon–Sun) and emails the admins; this page is where they see
// who to pay, how much and where, and mark each one paid.
const API = 'https://admin.gmkart.com/proxy/api/admin/settlements';

const money = (n) => `₹${(Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const date = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

const WeeklySettlements = () => {
  const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const [status, setStatus] = useState('pending');
  const [partyType, setPartyType] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ settlements: [], pending: null, pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);
  const [payForm, setPayForm] = useState({ paymentMethod: 'bank_transfer', transactionId: '', notes: '' });
  const [paying, setPaying] = useState(false);
  const [running, setRunning] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ page, limit: 20, ...(status && { status }), ...(partyType && { partyType }) });
      const res = await fetch(`${API}?${qs}`, { headers });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load settlements');
      setData(json);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, partyType, page]);

  useEffect(() => { load(); }, [load]);

  const openDetail = async (id) => {
    try {
      const res = await fetch(`${API}/${id}`, { headers });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load');
      setDetail(json.settlement);
      setPayForm({
        paymentMethod: json.settlement.payTo?.upiId && !json.settlement.payTo?.accountNumber ? 'upi' : 'bank_transfer',
        transactionId: '',
        notes: ''
      });
    } catch (e) {
      showToast(e.message);
    }
  };

  const markPaid = async () => {
    setPaying(true);
    try {
      const res = await fetch(`${API}/${detail._id}/mark-paid`, { method: 'POST', headers, body: JSON.stringify(payForm) });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to mark paid');
      showToast(`${detail.partyName}: marked paid`);
      setDetail(null);
      load();
    } catch (e) {
      showToast(e.message);
    } finally {
      setPaying(false);
    }
  };

  const runNow = async () => {
    if (!window.confirm('Close last week now and create its settlements? (This normally happens automatically every Monday.)')) return;
    setRunning(true);
    try {
      const res = await fetch(`${API}/run`, { method: 'POST', headers });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed');
      showToast(json.created ? `${json.created} new settlement(s) created` : 'Nothing new to settle for last week');
      load();
    } catch (e) {
      showToast(e.message);
    } finally {
      setRunning(false);
    }
  };

  const copy = (text) => {
    navigator.clipboard?.writeText(text);
    showToast('Copied');
  };

  const pending = data.pending || { seller: { count: 0, amount: 0 }, driver: { count: 0, amount: 0 } };
  const Pill = ({ value, current, set, children }) => (
    <button
      onClick={() => { set(value); setPage(1); }}
      className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${current === value ? 'bg-black text-white border-black' : 'bg-white text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-slate-200 dark:border-white/10'}`}
    >
      {children}
    </button>
  );

  return (
    <div className="p-6">
      <PageHeader
        title="Weekly Settlements"
        subtitle="Every Monday last week's (Mon–Sun) earnings are settled. Pay each seller and driver, then mark it paid."
        actions={
          <>
            <Button variant="outline" onClick={load}><FiRefreshCw /> Refresh</Button>
            <Button variant="outline" onClick={runNow} disabled={running}><FiPlay /> {running ? 'Running…' : 'Run last week now'}</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard highlight label="To pay now" value={money(pending.seller.amount + pending.driver.amount)} hint={`${pending.seller.count + pending.driver.count} settlement(s) pending`} />
        <StatCard label="Sellers pending" value={money(pending.seller.amount)} hint={`${pending.seller.count} seller(s)`} icon={<FiShoppingBag />} />
        <StatCard label="Drivers pending" value={money(pending.driver.amount)} hint={`${pending.driver.count} driver(s)`} icon={<FiTruck />} />
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <Pill value="pending" current={status} set={setStatus}>Pending</Pill>
        <Pill value="paid" current={status} set={setStatus}>Paid</Pill>
        <Pill value="" current={status} set={setStatus}>All</Pill>
        <span className="w-px bg-gray-200 mx-1" />
        <Pill value="" current={partyType} set={setPartyType}>Sellers & drivers</Pill>
        <Pill value="seller" current={partyType} set={setPartyType}>Sellers</Pill>
        <Pill value="driver" current={partyType} set={setPartyType}>Drivers</Pill>
      </div>

      <Card padded={false}>
        {loading ? (
          <div className="p-10 flex justify-center"><Loader /></div>
        ) : error ? (
          <div className="p-6 text-red-600 text-sm">{error}</div>
        ) : data.settlements.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            {status === 'pending' ? 'Nothing to pay right now. 🎉' : 'No settlements yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-gray-500 border-b border-gray-100 dark:border-white/10">
                  <th className="px-4 py-3">Week</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {data.settlements.map((s) => (
                  <tr key={s._id} className="border-b border-gray-50 dark:border-white/5 hover:bg-gray-50/60 dark:hover:bg-white/5">
                    <td className="px-4 py-3 whitespace-nowrap">{s.weekLabel}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{s.partyType === 'seller' ? 'Seller' : 'Driver'}</Badge>
                    </td>
                    <td className="px-4 py-3 font-medium">{s.partyName}</td>
                    <td className="px-4 py-3 text-right">{s.itemCount}</td>
                    <td className="px-4 py-3 text-right font-bold">{money(s.amount)}</td>
                    <td className="px-4 py-3">
                      {s.status === 'paid'
                        ? <Badge variant="success">Paid {date(s.paidAt)}</Badge>
                        : <Badge variant="gold">Pending</Badge>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant={s.status === 'pending' ? 'secondary' : 'outline'} onClick={() => openDetail(s._id)}>
                        {s.status === 'pending' ? 'Pay' : 'View'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {data.pagination?.pages > 1 && (
        <div className="flex justify-end items-center gap-2 mt-4 text-sm">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</Button>
          <span>Page {page} of {data.pagination.pages}</span>
          <Button variant="outline" disabled={page >= data.pagination.pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setDetail(null)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="text-xs uppercase tracking-wide text-gray-500">{detail.partyType === 'seller' ? 'Seller' : 'Driver'} · {detail.weekLabel}</div>
                <h2 className="text-xl font-bold">{detail.partyName}</h2>
              </div>
              <button onClick={() => setDetail(null)} className="p-1 cursor-pointer"><FiX size={20} /></button>
            </div>

            <div className="rounded-xl bg-gold-50 dark:bg-white/5 p-4 mb-4">
              <div className="text-xs text-gray-500">Amount to pay</div>
              <div className="text-3xl font-bold">{money(detail.amount)}</div>
              {detail.partyType === 'seller' && (
                <div className="text-xs text-gray-500 mt-1">
                  Orders {money(detail.grossAmount)} − platform fee {money(detail.platformFee)} − GST on fee {money(detail.gstOnPlatformFee)} − TDS {money(detail.tdsDeduction)}
                </div>
              )}
            </div>

            <div className="mb-4">
              <div className="text-sm font-semibold mb-2">Pay to</div>
              {[
                ['Account holder', detail.payTo?.accountHolder],
                ['Account number', detail.payTo?.accountNumber],
                ['IFSC', detail.payTo?.ifscCode],
                ['Bank', detail.payTo?.bankName],
                ['UPI ID', detail.payTo?.upiId],
                ['Phone', detail.payTo?.phone],
              ].filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="flex justify-between items-center text-sm py-1 border-b border-gray-50 dark:border-white/5">
                  <span className="text-gray-500">{k}</span>
                  <span className="font-medium flex items-center gap-2">{v}
                    <button className="text-gray-400 hover:text-black cursor-pointer" onClick={() => copy(v)} title="Copy"><FiCopy size={13} /></button>
                  </span>
                </div>
              ))}
              {!detail.payTo?.accountNumber && !detail.payTo?.upiId && (
                <div className="text-sm text-red-600">No bank or UPI details saved for this {detail.partyType}. Ask them before paying.</div>
              )}
            </div>

            <div className="mb-4">
              <div className="text-sm font-semibold mb-2">Orders ({detail.itemCount})</div>
              <div className="max-h-48 overflow-y-auto text-sm">
                {detail.items.map((i) => (
                  <div key={String(i.ref)} className="flex justify-between py-1 border-b border-gray-50 dark:border-white/5">
                    <span>{i.orderId || '—'} <span className="text-gray-400 text-xs">· delivered {date(i.deliveredAt)}</span></span>
                    <span className="font-medium">{money(i.amount)}</span>
                  </div>
                ))}
              </div>
            </div>

            {detail.status === 'paid' ? (
              <div className="rounded-xl bg-emerald-50 text-emerald-800 p-4 text-sm">
                Paid on {date(detail.paidAt)} by {detail.paidBy?.name || 'admin'} via {detail.paymentMethod?.replace('_', ' ')}
                {detail.transactionId && <> · Ref <b>{detail.transactionId}</b></>}
                {detail.notes && <div className="mt-1">{detail.notes}</div>}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-sm font-semibold">After paying, record it</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={payForm.paymentMethod}
                    onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-gray-200 bg-white dark:bg-slate-800 dark:border-white/10 text-sm"
                  >
                    <option value="bank_transfer">Bank transfer</option>
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                  </select>
                  <input
                    value={payForm.transactionId}
                    onChange={(e) => setPayForm({ ...payForm, transactionId: e.target.value })}
                    placeholder={payForm.paymentMethod === 'cash' ? 'Reference (optional)' : 'UTR / transaction ID'}
                    className="px-3 py-2 rounded-xl border border-gray-200 bg-white dark:bg-slate-800 dark:border-white/10 text-sm"
                  />
                </div>
                <input
                  value={payForm.notes}
                  onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                  placeholder="Note (optional)"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white dark:bg-slate-800 dark:border-white/10 text-sm"
                />
                <Button
                  variant="secondary"
                  className="w-full py-3"
                  disabled={paying || (payForm.paymentMethod !== 'cash' && !payForm.transactionId.trim())}
                  onClick={markPaid}
                >
                  <FiCheck /> {paying ? 'Saving…' : `Mark ${money(detail.amount)} as paid`}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] bg-black text-white text-sm px-4 py-3 rounded-xl shadow-lg">{toast}</div>
      )}
    </div>
  );
};

export default WeeklySettlements;
