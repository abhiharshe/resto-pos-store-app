import { useParams, useNavigate } from 'react-router-dom';
import { useOrder, PAYMENT_METHOD_LABELS } from '../api/ordersApi';
import IconButton from '../../../components/common/IconButton';
import { Button } from '../../../components/common/Button';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { useGetSettingsQuery } from '../../settings/api/settingsApi';
import moment from 'moment';
import BillActions from '../components/BillActions';
import OrderStatusActions from '../components/OrderStatusActions';
import OrderTableInfo from '../components/OrderTableInfo';
import VoidLineModal, { type VoidTarget } from '../components/VoidLineModal';
import { useHasPermission } from '../../../hooks/usePermission';
import { useAppSelector } from '../../../app/hooks';
import { useState } from 'react';
import { formatCurrencySymbol } from '../../../utils/currency';

const OrderShow = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { data: globalSettings } = useGetSettingsQuery();

    const currency = formatCurrencySymbol(globalSettings?.currency);

    const { data: order, isLoading } = useOrder(id || '');
    const standaloneItems = order?.items.filter(item => !item.order_deal_id) || [];

    const [voiding, setVoiding] = useState<VoidTarget | null>(null);
    const mayVoid = useHasPermission('orders:void');
    const role = useAppSelector((state) => state.auth.user?.role);
    // The server enforces all of this; here it only decides which buttons to show
    const isEditable = !!order && !['COMPLETED', 'CANCELLED'].includes(order.status)
        && !order.invoice_number && order.payment_status !== 'PAID' && role !== 'KITCHEN';
    const lineCount = order?.items.length ?? 0;
    const canVoid = (items: { status: string }[]) => {
        const started = ['PREPARING', 'READY', 'OUT_FOR_DELIVERY'].includes(order?.status ?? '')
            || items.some((i) => i.status !== 'PENDING');
        return isEditable && items.length < lineCount && (mayVoid || !started);
    };
    const voidButton = (target: VoidTarget) => (
        <button type="button" onClick={() => setVoiding(target)} className="text-xs font-semibold text-red-500 hover:underline">
            Void
        </button>
    );

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
                <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-zinc-500 font-medium">Loading order details...</p>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="p-8 text-center space-y-4">
                <h2 className="text-2xl font-semibold text-neutral-900 dark:text-white">Order Not Found</h2>
                <p className="text-zinc-500">The order you are looking for does not exist or has been deleted.</p>
                <Button onClick={() => navigate('/orders')}>Back to Orders</Button>
            </div>
        );
    }

    return (
        <div className="p-4 space-y-6 mx-auto">
            {/* Header / Navigation */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <IconButton
                        icon="ri-arrow-left-line"
                        variant="outline"
                        onClick={() => navigate('/orders')}
                        title="Back to Orders"
                    />
                    <div>
                        <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white flex items-center gap-3">
                            <span>Order {order.order_number ?? order.id}</span>
                            <span className="px-2 py-1 border border-green-700 text-green-700 bg-gray-200 text-sm rounded-full">{order.order_type}</span>
                        </h1>
                        <p className="text-sm text-zinc-500 mt-1">
                            Placed {moment(order.created_at).format('MMMM Do YYYY, h:mm a')} ({moment(order.created_at).fromNow()})
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <BillActions order={order} />
                </div>
            </div>
            {voiding && <VoidLineModal orderId={order.id} target={voiding} onClose={() => setVoiding(null)} />}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Main Content: Items */}
                <div className="lg:col-span-2 space-y-6">
                    <div>
                        <div className="p-4 border-b border-zinc-100 dark:border-mauve-800 bg-neutral-50/50 dark:bg-neutral-800/50">
                            <h3 className="font-semibold text-neutral-900 dark:text-white uppercase tracking-wider text-xs">Order Items</h3>
                        </div>
                        <div className="p-4 divide-y divide-zinc-100 dark:divide-zinc-800">
                            {/* Deals Sections */}
                            {order.deals && order.deals.length > 0 && order.deals.map((deal) => (
                                <div key={deal.id} className="py-6 first:pt-0 border-b border-zinc-100 dark:border-mauve-800 last:border-0 border-dashed">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center rounded-xl">
                                                <i className="ri-magic-line text-xl"></i>
                                            </div>
                                            <div>
                                                <h4 className="font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-tighter">{deal.deal_name}</h4>
                                                <p className="text-[10px] text-zinc-400 font-semibold uppercase tracking-widest">Bundle Offer</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-black text-neutral-900 dark:text-white leading-none">
                                                <span className='text-xs me-1'>{currency}</span>{deal.total_price.toFixed(2)}
                                            </p>
                                            {canVoid(deal.items) && voidButton({ order_deal_id: deal.id, label: deal.deal_name })}
                                            <p className="text-[10px] text-zinc-400 font-semibold uppercase tracking-tight line-through mt-1">
                                                Regular {currency}{deal.items.reduce((acc, i) => acc + i.unit_price * i.quantity, 0).toFixed(2)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="pl-12 space-y-4">
                                        {deal.items.map((item) => (
                                            <div key={item.id} className="flex justify-between items-start bg-neutral-50 dark:bg-mauve-900/30 p-3 rounded-2xl border border-zinc-100 dark:border-mauve-800/50">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[10px] font-black text-zinc-400">×{item.quantity}</span>
                                                        <span className="font-semibold text-sm text-zinc-800 dark:text-zinc-200">{item.name}</span>
                                                        {item.variant_name && item.variant_name !== 'Default' && (
                                                            <span className="text-[10px] bg-neutral-200 dark:bg-neutral-800 px-2 py-0.5 rounded-full text-zinc-600 dark:text-zinc-400 font-semibold">{item.variant_name}</span>
                                                        )}
                                                    </div>
                                                    {item.addons && item.addons.length > 0 && (
                                                        <div className="flex flex-wrap gap-1">
                                                            {item.addons.map(a => (
                                                                <span key={a.id} className="text-[9px] text-zinc-400 bg-white dark:bg-neutral-800 border border-zinc-100 dark:border-zinc-700 px-2 py-0.5 rounded-md">
                                                                    + {a.name}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                                <StatusBadge status={item.status} className="scale-75 origin-right" />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}

                            {/* Standalone Items Sections */}
                            {standaloneItems.map((item) => (
                                <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex justify-between items-start">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-3">
                                            <span className="w-8 h-8 flex items-center justify-center bg-neutral-100 dark:bg-neutral-800 rounded-lg text-sm font-semibold text-neutral-900 dark:text-white">
                                                {item.quantity}
                                            </span>
                                            <div className="flex flex-col">
                                                <span className="font-semibold text-neutral-900 dark:text-white">
                                                    {item.name}
                                                </span>
                                                {item.variant_name && item.variant_name !== 'Default' && (
                                                    <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-black uppercase tracking-widest">{item.variant_name}</span>
                                                )}
                                            </div>
                                        </div>
                                        {item.addons && item.addons.length > 0 && (
                                            <div className="pl-11 space-y-1">
                                                {item.addons.map((addon) => (
                                                    <div key={addon.id} className="text-xs text-zinc-500 flex justify-between gap-2 max-w-[240px]">
                                                        <span className="flex items-center gap-1">
                                                            <i className="ri-add-circle-line text-[10px] text-indigo-400"></i>
                                                            {addon.name}
                                                        </span>
                                                        <span><span className='text-xs me-0.5'>{currency}</span>{addon.price.toFixed(2)}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <p className="font-black text-neutral-900 dark:text-white leading-none">
                                            <span className='text-xs me-1'>{currency}</span>{item.subtotal.toFixed(2)}
                                        </p>
                                        <p className="text-[10px] text-zinc-400 font-semibold uppercase tracking-tight mt-1">@<span className='text-xs me-0.5'>{currency}</span>{item.unit_price.toFixed(2)}</p>
                                        <div className="mt-2 text-right">
                                            <StatusBadge status={item.status} className="scale-75 origin-right" />
                                        </div>
                                        {canVoid([item]) && voidButton({ order_item_id: item.id, label: `${item.quantity} × ${item.name}` })}
                                    </div>
                                </div>
                            ))}

                            {(!order.deals || order.deals.length === 0) && standaloneItems.length === 0 && (
                                <div className="py-20 text-center">
                                    <i className="ri-shopping-basket-line text-4xl text-zinc-200 mb-2"></i>
                                    <p className="text-zinc-400 text-xs font-semibold uppercase">No items found in this order</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {!!order.voids?.length && (
                        <div className="rounded-2xl p-4 border border-red-100 dark:border-red-900/40">
                            <h3 className="font-semibold uppercase tracking-wider text-xs text-zinc-400 mb-2">Voided</h3>
                            <ul className="space-y-2">
                                {order.voids.map((v) => (
                                    <li key={v.id} className="flex justify-between gap-3 text-sm">
                                        <span className="text-zinc-500">
                                            <span className="line-through">{v.quantity} × {v.name}</span>
                                            <span className="text-xs"> · {v.reason}{v.was_in_kitchen ? ' · kitchen had started' : ''}
                                                {v.created_at ? ` · ${moment(v.created_at).format('h:mm A')}` : ''}</span>
                                        </span>
                                        <span className="font-semibold text-red-500">{currency}{v.amount.toFixed(2)}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Summary / Internal Info */}
                    <div className="bg-neutral-50 dark:bg-mauve-900/50 rounded-2xl p-6 border border-mauve-200 dark:border-mauve-800">
                        <div className="flex items-center gap-2 text-zinc-400 mb-4">
                            <i className="ri-information-line"></i>
                            <span className="text-xs font-semibold uppercase tracking-widest">Order Notes / Internal Info</span>
                        </div>
                        <p className="text-sm text-zinc-500 italic">No additional notes provided for this order.</p>
                    </div>
                </div>

                {/* Sidebar: Totals & Details */}
                <div className="space-y-4">
                    {/* Status & Customer info */}
                    <div className="bg-white dark:bg-mauve-900 rounded-2xl border border-mauve-200 dark:border-mauve-800 p-6 shadow-sm space-y-6">
                        <div className="space-y-4">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Order Status</h4>
                            <div className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl">
                                <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Current</span>
                                <StatusBadge status={order.status} />
                            </div>
                            <OrderStatusActions order={order} />
                        </div>

                        <OrderTableInfo order={order} />

                        <div className="space-y-4">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Customer Details</h4>
                            <div className="space-y-2">
                                <p className="font-semibold text-neutral-900 dark:text-white">
                                    {order.guest_name || order.customer?.full_name || 'Guest Customer'}
                                </p>
                                {order.guest_phone && (
                                    <p className="text-sm text-zinc-500 flex items-center gap-2">
                                        <i className="ri-phone-line"></i> {order.guest_phone}
                                    </p>
                                )}
                                {order.guest_address && (
                                    <p className="text-sm text-zinc-500 flex items-start gap-2 italic">
                                        <i className="ri-map-pin-line mt-1"></i> {order.guest_address}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Payment & Type</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl">
                                    <p className="text-[10px] font-semibold text-zinc-400 uppercase">Method</p>
                                    <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                                        {(() => {
                                            const paid = [...new Set((order.payments ?? []).filter((p) => p.amount > 0).map((p) => PAYMENT_METHOD_LABELS[p.method]))];
                                            return paid.length ? paid.join(' + ') : order.payment_method;
                                        })()}
                                    </p>
                                </div>
                                <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl">
                                    <p className="text-[10px] font-semibold text-zinc-400 uppercase">Status</p>
                                    <p className={`text-sm font-semibold ${order.payment_status === 'PAID' ? 'text-green-600' : 'text-amber-500'}`}>
                                        {order.payment_status}
                                    </p>
                                </div>
                            </div>
                            {!!order.payments?.length && (
                                <ul className="space-y-1.5 pt-2 border-t border-zinc-100 dark:border-mauve-800">
                                    {order.payments.map((p) => (
                                        <li key={p.id} className="flex justify-between gap-2 text-sm">
                                            <span className="text-zinc-500">
                                                {p.amount < 0 ? 'Refund · ' : ''}{PAYMENT_METHOD_LABELS[p.method]}
                                                {p.refund_reason && <span className="text-xs"> · {p.refund_reason}</span>}
                                                {p.reference && <span className="text-xs"> · {p.reference}</span>}
                                                {p.created_at && <span className="text-xs"> · {moment(p.created_at).format('h:mm A')}</span>}
                                            </span>
                                            <span className="font-semibold text-neutral-900 dark:text-white">{currency}{p.amount.toFixed(2)}</span>
                                        </li>
                                    ))}
                                    {!!order.balance_due && (
                                        <li className="flex justify-between text-sm font-semibold text-amber-600">
                                            <span>Still owed</span>
                                            <span>{currency}{order.balance_due.toFixed(2)}</span>
                                        </li>
                                    )}
                                </ul>
                            )}
                            {order.payment_method === 'CASH' && (order.cash_received != null || order.change_amount != null || order.change != null) && (
                                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-mauve-800">
                                    <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl">
                                        <p className="text-[10px] font-semibold text-zinc-400 uppercase">Cash Received</p>
                                        <p className="text-sm font-semibold text-neutral-900 dark:text-white">{currency}{(order.cash_received ?? 0).toFixed(2)}</p>
                                    </div>
                                    <div className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl">
                                        <p className="text-[10px] font-semibold text-zinc-400 uppercase">Change</p>
                                        <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{currency}{(order.change_amount ?? order.change ?? 0).toFixed(2)}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Financial Summary */}
                    <div className="bg-neutral-800 dark:bg-black rounded-2xl p-6 shadow-xl text-white space-y-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Financial Summary</h4>
                        <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-zinc-400">Subtotal</span>
                                <span className="font-medium"><span className='text-xs me-1'>{currency}</span>{(order.subtotal ?? order.sub_total ?? (order.total_amount - order.tax_amount - order.service_charge + order.discount_amount)).toFixed(2)}</span>
                            </div>
                            {order.tax_amount > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-zinc-400">Taxes</span>
                                    <span className="font-medium">+<span className='text-xs me-1'>{currency}</span>{order.tax_amount.toFixed(2)}</span>
                                </div>
                            )}
                            {!!order.packaging_charge && (
                                <div className="flex justify-between text-sm text-zinc-500">
                                    <span>Packaging</span>
                                    <span className="font-medium">{currency}{order.packaging_charge.toFixed(2)}</span>
                                </div>
                            )}
                            {!!order.delivery_charge && (
                                <div className="flex justify-between text-sm text-zinc-500">
                                    <span>Delivery</span>
                                    <span className="font-medium">{currency}{order.delivery_charge.toFixed(2)}</span>
                                </div>
                            )}
                            {!!order.round_off && (
                                <div className="flex justify-between text-sm text-zinc-500">
                                    <span>Round off</span>
                                    <span className="font-medium">{currency}{order.round_off.toFixed(2)}</span>
                                </div>
                            )}
                            {order.service_charge > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-zinc-400">Service Charge</span>
                                    <span className="font-medium">+<span className='text-xs me-1'>{currency}</span>{order.service_charge.toFixed(2)}</span>
                                </div>
                            )}
                            {order.discount_amount > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-zinc-400">Discount {order.applied_coupon_code ? `(${order.applied_coupon_code})` : ''}</span>
                                    <span className="text-red-400 font-medium">-<span className='text-xs me-1'>{currency}</span>{order.discount_amount.toFixed(2)}</span>
                                </div>
                            )}
                            <div className="pt-4 border-t border-mauve-800 flex justify-between items-end">
                                <span className="text-sm font-semibold text-zinc-400 uppercase">Total Amount</span>
                                <span className="text-3xl font-black text-red-500 leading-none"><span className='text-xs me-1'>{currency}</span>{order.total_amount.toFixed(2)}</span>
                            </div>
                            {order.payment_method === 'CASH' && order.cash_received != null && (
                                <div className="pt-3 border-t border-mauve-800 space-y-2 text-xs text-zinc-400">
                                    <div className="flex justify-between">
                                        <span>Cash Received:</span>
                                        <span className="font-semibold text-white"><span className='text-[10px] me-0.5'>{currency}</span>{order.cash_received.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Change Returned:</span>
                                        <span className="font-semibold text-emerald-400"><span className='text-[10px] me-0.5'>{currency}</span>{(order.change_amount ?? order.change ?? 0).toFixed(2)}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="text-center pt-8 print:hidden">
                <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest italic opacity-50">
                    Order ID: AUTH-{order.id}-{moment(order.created_at).valueOf()} • Powered by restopos POS
                </p>
            </div>

        </div>
    );
};

export default OrderShow;
