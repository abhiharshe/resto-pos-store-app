import React, { useRef, useState } from "react";
import { motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "../../../app/hooks";
import {
    clearCart,
    setOrderType,
    updateCustomerDetails,
    applyCoupon,
    removeCoupon,
    toggleWalkIn,
    setDeliveryDistance
} from "../slices/cartSlice";
import { Button } from "../../../components/common/Button";
import IconButton from "../../../components/common/IconButton";
import { PhoneInput } from "../../../components/common/PhoneInput";
import { useCreateOrder, useOrderPreview } from "../api/posApi";
import { toOrderPayload } from "../utils/orderPayload";
import BillLines from "./BillLines";
import BillActions from "../../orders/components/BillActions";
import type { Order, PaymentCreate } from "../../orders/api/ordersApi";
import TenderEntry from "../../orders/components/TenderEntry";
import { tendersTotal } from "../../orders/utils/payments";
import { useValidateCoupon } from "../../coupons/api/couponsApi";
import { toast } from "react-hot-toast";
import { getApiErrorMessage } from "../../../utils/api";
import { shiftLabel, useShiftStatus } from "../../shifts/api/shiftsApi";
import { enqueueOrder } from "../utils/offlineQueue";

interface CheckoutModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const CheckoutModal: React.FC<CheckoutModalProps> = ({ isOpen, onClose }) => {
    const dispatch = useAppDispatch();
    const createOrderMutation = useCreateOrder();
    const cart = useAppSelector((state) => state.cart);
    const {
        items,
        deals,
        customerName,
        customerPhone,
        customerAddress,
        isWalkIn,
        orderType,
        couponCode: appliedCouponCode,
        selectedStoreId,
        deliveryDistanceKm,
    } = cart;
    const preview = useOrderPreview(toOrderPayload(cart));
    const bill = preview.data;
    const { data: shiftStatus } = useShiftStatus(selectedStoreId || '');
    const openShifts = shiftStatus?.open_shifts ?? [];
    const shiftBlocked = !!shiftStatus?.require_open_shift && openShifts.length === 0;
    const [selectedShiftId, setSelectedShiftId] = useState<string>('');
    const effectiveShiftId = openShifts.length === 1 ? openShifts[0].id : (selectedShiftId || undefined);

    // Holds the text only while typing, so the field can be emptied
    const [typedDistance, setDistanceKm] = useState<string | null>(null);
    const distanceKm = typedDistance ?? String(deliveryDistanceKm ?? 5);

    // Tenders count only for the total they were taken against; a new total means taking them again
    const [taken, setTaken] = useState<{ total: number; tenders: PaymentCreate[] }>({ total: 0, tenders: [] });
    const [pendingTender, setPendingTender] = useState<PaymentCreate | null>(null);
    const [couponInput, setCouponInput] = useState<string>("");
    const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
    const idempotencyKeyRef = useRef<string>('');
    const [touched, setTouched] = useState({ name: false, phone: false, address: false, distance: false });
    const [showErrors, setShowErrors] = useState(false);

    const effectiveTotal = bill?.total_amount ?? 0;
    // Never take money against a total that is missing or still being recalculated
    const isTotalReady = !!bill && !preview.isFetching && !preview.error;

    // Only mandatory for PICKUP and DELIVERY
    const isDetailsRequired = orderType !== 'DINE_IN' && !isWalkIn;

    const errors = {
        name: isDetailsRequired && !customerName.trim() ? "Customer name is required" : null,
        phone: isDetailsRequired && !customerPhone.trim() ? "Phone number is required" : null,
        address: orderType === 'DELIVERY' && !customerAddress?.trim() ? "Delivery address is required" : null,
        distance: orderType === 'DELIVERY' && (parseFloat(distanceKm) < 0 || isNaN(parseFloat(distanceKm))) ? "Valid distance is required" : null,
    };

    const isFormValid = !errors.name && !errors.phone && !errors.address && !errors.distance;
    const validateCouponMutation = useValidateCoupon();

    const tenders = taken.total === effectiveTotal ? taken.tenders : [];
    const setTenders = (next: PaymentCreate[]) => setTaken({ total: effectiveTotal, tenders: next });
    const payments = pendingTender ? [...tenders, pendingTender] : tenders;
    const needsShiftPick = openShifts.length > 1 && payments.length > 0 && !effectiveShiftId;
    const paying = tendersTotal(payments);
    const due = Math.max(0, Math.round((effectiveTotal - paying) * 100) / 100);

    const handleApplyCoupon = async () => {
        if (!couponInput.trim()) return;

        try {
            const result = await validateCouponMutation.mutateAsync({
                code: couponInput,
                store_id: selectedStoreId || '',
                subtotal: bill?.subtotal ?? 0,
                customer_phone: customerPhone || undefined
            });

            if (result.is_valid) {
                dispatch(applyCoupon({ code: couponInput, discount: result.discount_amount }));
                toast.success(result.message);
                setCouponInput("");
            } else {
                toast.error(result.message);
            }
        } catch (error) {
            toast.error("Invalid coupon code");
        }
    };

    if (!isOpen) return null;

    const finish = () => {
        idempotencyKeyRef.current = '';
        setPlacedOrder(null);
        setTenders([]);
        setPendingTender(null);
        setShowErrors(false);
        setTouched({ name: false, phone: false, address: false, distance: false });
        onClose();
    };

    if (placedOrder) {
        return (
            <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-400/30 dark:bg-slate-900/30 backdrop-blur-sm p-4">
                <div className="bg-white dark:bg-mauve-900 rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-4 text-center border border-zinc-100 dark:border-mauve-800">
                    <i className="ri-checkbox-circle-fill text-5xl text-emerald-500"></i>
                    <h2 className="text-xl font-black text-neutral-900 dark:text-white">Order {placedOrder.order_number} placed</h2>
                    <p className="text-3xl font-black text-indigo-600 dark:text-indigo-400">₹{placedOrder.total_amount.toFixed(2)}</p>
                    {!!placedOrder.change_amount && (
                        <p className="text-lg font-semibold text-neutral-900 dark:text-white">Change ₹{placedOrder.change_amount.toFixed(2)}</p>
                    )}
                    <p className="text-sm text-gray-500">
                        {placedOrder.payment_status === 'PAID'
                            ? 'Paid in full'
                            : `₹${(placedOrder.balance_due ?? placedOrder.total_amount).toFixed(2)} still to pay`}
                    </p>
                    <div className="flex justify-center">
                        <BillActions order={placedOrder} onChange={setPlacedOrder} />
                    </div>
                    <Button className="w-full" variant="outline" onClick={finish}>New Order</Button>
                </div>
            </div>
        );
    }

    const handlePlaceOrder = async () => {
        if (!isTotalReady) return;
        setShowErrors(true);
        setTouched({ name: true, phone: true, address: true, distance: true });

        if (!isFormValid) {
            toast.error("Please fill in all required fields");
            return;
        }

        if (!idempotencyKeyRef.current) {
            idempotencyKeyRef.current = typeof crypto !== 'undefined' && crypto.randomUUID
                ? `pos-${crypto.randomUUID()}`
                : `pos-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        }
        const orderData = {
            ...toOrderPayload(cart),
            payments,
            idempotency_key: idempotencyKeyRef.current,
            ...(effectiveShiftId ? { shift_id: effectiveShiftId } : {}),
        };

        try {
            const placed = await createOrderMutation.mutateAsync(orderData);
            idempotencyKeyRef.current = '';
            setPlacedOrder(placed as unknown as Order);

            // A resumed draft was cancelled by the server in the same step (replaces_order_id)
            dispatch(clearCart());
        } catch (error: unknown) {
            const hasResponse = typeof error === 'object' && error !== null && 'response' in error && !!(error as { response?: unknown }).response;
            if (!hasResponse) {
                await enqueueOrder(orderData);
                idempotencyKeyRef.current = '';
                dispatch(clearCart());
                toast.success("Offline: order queued and will sync when back online");
                onClose();
                return;
            }
            toast.error(getApiErrorMessage(error, "Failed to place order. Please try again."));
        }
    };

    const isPayDisabled = !isTotalReady || shiftBlocked || needsShiftPick || (showErrors && !isFormValid);

    return (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-400/30 dark:bg-slate-900/30 backdrop-blur-sm p-4">
            <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-white dark:bg-mauve-900 rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col border border-zinc-100 dark:border-mauve-800"
            >
                {/* Header */}
                <div className="p-6 border-b border-zinc-100 dark:border-mauve-800 flex justify-between items-center bg-indigo-600 dark:bg-mauve-900">
                    <div>
                        <h2 className="text-2xl font-black text-white">Checkout</h2>
                        <p className="text-indigo-100 text-sm">Finalize your order details</p>
                    </div>
                    <IconButton
                        icon="ri-close-line"
                        variant="ghost"
                        onClick={onClose}
                        className="text-white hover:bg-white/10"
                    />
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x border-zinc-100 dark:divide-zinc-800">
                    {/* Left Side: Order & Customer Details */}
                    <div className="flex-1 p-6 space-y-8">
                        {/* Order Type */}
                        <section className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                    <i className="ri-EBike-2-line"></i> Order Type
                                </h3>

                                {/* Walk-in Toggle in Modal */}
                                <button
                                    onClick={() => dispatch(toggleWalkIn())}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all ${isWalkIn
                                        ? 'bg-indigo-600 border-indigo-600 text-white'
                                        : 'bg-white dark:bg-neutral-800 border-mauve-200 dark:border-zinc-700 text-gray-500'
                                        }`}
                                >
                                    <i className={`ri-walk-line ${isWalkIn ? 'text-white' : 'text-gray-400'}`}></i>
                                    <span className="text-xs font-semibold">Walk-In</span>
                                </button>
                            </div>
                            <div className="flex gap-2 p-1 bg-neutral-50 dark:bg-mauve-900 rounded-2xl border border-zinc-100 dark:border-mauve-800">
                                {(['DINE_IN', 'PICKUP', 'DELIVERY'] as const).map((type) => (
                                    <button
                                        key={type}
                                        onClick={() => dispatch(setOrderType(type))}
                                        className={`flex-1 py-3 rounded-xl font-semibold text-sm transition-all duration-200 ${orderType === type
                                            ? 'bg-white dark:bg-neutral-800 text-indigo-600 dark:text-indigo-400 shadow-lg border border-zinc-100 dark:border-mauve-800'
                                            : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                                            }`}
                                    >
                                        {type === 'DINE_IN' ? 'Dine In' : type === 'PICKUP' ? 'Pickup' : 'Delivery'}
                                    </button>
                                ))}
                            </div>
                        </section>

                        {/* Customer Information */}
                        <section className="space-y-4">
                            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                <i className="ri-user-heart-line"></i> Customer Details
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-gray-500 ml-1">Name</label>
                                    <input
                                        type="text"
                                        value={customerName}
                                        disabled={isWalkIn}
                                        onBlur={() => setTouched(prev => ({ ...prev, name: true }))}
                                        onChange={(e) => dispatch(updateCustomerDetails({ name: e.target.value }))}
                                        placeholder="Enter customer name"
                                        className={`w-full px-4 py-3 bg-neutral-50 dark:bg-mauve-900 border ${isWalkIn ? 'opacity-50' : ''} ${(showErrors || touched.name) && errors.name ? 'border-red-500' : 'border-zinc-100 dark:border-mauve-800'} rounded-xl focus:border-indigo-500 focus:bg-white dark:focus:bg-neutral-800 transition-all outline-none text-sm font-medium`}
                                    />
                                    {(showErrors || touched.name) && errors.name && <p className="text-[10px] text-red-500 ml-1 font-semibold italic">{errors.name}</p>}
                                </div>
                                <div className="space-y-1.5 overflow-visible">
                                    <PhoneInput
                                        label="Phone"
                                        value={customerPhone}
                                        disabled={isWalkIn}
                                        error={(showErrors || touched.phone) && errors.phone ? errors.phone : undefined}
                                        onChange={(val) => dispatch(updateCustomerDetails({ phone: val }))}
                                    />
                                </div>
                                {orderType === 'DELIVERY' && (
                                    <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <div className="md:col-span-2 space-y-1.5">
                                            <label className="text-xs font-semibold text-gray-500 ml-1">Delivery Address</label>
                                            <textarea
                                                value={customerAddress}
                                                onBlur={() => setTouched(prev => ({ ...prev, address: true }))}
                                                onChange={(e) => dispatch(updateCustomerDetails({ address: e.target.value }))}
                                                placeholder="Enter full delivery address"
                                                rows={2}
                                                className={`w-full px-4 py-3 bg-neutral-50 dark:bg-mauve-900 border ${(showErrors || touched.address) && errors.address ? 'border-red-500' : 'border-zinc-100 dark:border-mauve-800'} rounded-xl focus:border-indigo-500 focus:bg-white dark:focus:bg-neutral-800 transition-all outline-none text-sm font-medium`}
                                            />
                                            {(showErrors || touched.address) && errors.address && <p className="text-[10px] text-red-500 ml-1 font-semibold italic">{errors.address}</p>}
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-gray-500 ml-1">Distance (KM)</label>
                                            <input
                                                type="number"
                                                min={0}
                                                step="0.1"
                                                value={distanceKm}
                                                onBlur={() => {
                                                    setTouched(prev => ({ ...prev, distance: true }));
                                                    if (parseFloat(distanceKm) >= 0) setDistanceKm(null);
                                                }}
                                                onChange={(e) => {
                                                    setDistanceKm(e.target.value);
                                                    dispatch(setDeliveryDistance(Math.max(0, parseFloat(e.target.value) || 0)));
                                                }}
                                                placeholder="e.g. 5.0"
                                                className={`w-full px-4 py-3 bg-neutral-50 dark:bg-mauve-900 border ${(showErrors || touched.distance) && errors.distance ? 'border-red-500' : 'border-zinc-100 dark:border-mauve-800'} rounded-xl focus:border-indigo-500 focus:bg-white dark:focus:bg-neutral-800 transition-all outline-none text-sm font-medium`}
                                            />
                                            {(showErrors || touched.distance) && errors.distance && <p className="text-[10px] text-red-500 ml-1 font-semibold italic">{errors.distance}</p>}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* Payment: one or more tenders */}
                        <section className="space-y-4">
                            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                <i className="ri-bank-card-line"></i> Payment
                            </h3>
                            {shiftBlocked && (
                                <div className="p-3 rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-900/40 text-xs font-semibold text-red-700 dark:text-red-300">
                                    No shift is open for this store. Ask a manager or store admin to open a shift before placing sales.
                                </div>
                            )}
                            {openShifts.length > 1 && (
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold text-zinc-500 uppercase">Register shift</label>
                                    <select
                                        value={selectedShiftId}
                                        onChange={(e) => setSelectedShiftId(e.target.value)}
                                        className="w-full px-3 py-2 bg-white dark:bg-neutral-800 border border-zinc-200 dark:border-mauve-800 rounded-xl text-sm font-semibold text-neutral-900 dark:text-white"
                                    >
                                        <option value="">Choose shift…</option>
                                        {openShifts.map((s) => (
                                            <option key={s.id} value={s.id}>{shiftLabel(s)}</option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <TenderEntry
                                balance={effectiveTotal}
                                tenders={tenders}
                                onChange={setTenders}
                                onPendingChange={setPendingTender}
                            />
                            <p className="text-xs text-gray-400">Split the bill by adding several payments. Leave it empty to take payment later.</p>
                        </section>
                    </div>

                    {/* Right Side: Summary & Payment */}
                    <div className="w-full md:w-[380px] p-6 bg-neutral-50/50 dark:bg-mauve-900/30 flex flex-col border-l border-zinc-100 dark:border-mauve-800">
                        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-6">Payment Summary</h3>

                        <div className="flex-1 space-y-6">
                            <BillLines preview={preview} />

                            {/* Coupon Section */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-gray-500 ml-1 uppercase">Promo Code</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder="SAVE50"
                                        value={appliedCouponCode || couponInput}
                                        disabled={!!appliedCouponCode}
                                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                                        className="flex-1 px-4 py-2 bg-white dark:bg-neutral-800 border border-zinc-100 dark:border-mauve-800 rounded-xl outline-none text-sm focus:border-indigo-500 disabled:opacity-50 disabled:bg-neutral-50 dark:disabled:bg-neutral-950"
                                    />
                                    {appliedCouponCode ? (
                                        <Button
                                            variant="outline"
                                            className="py-2 px-4 text-xs font-semibold text-red-500 border-red-200"
                                            onClick={() => dispatch(removeCoupon())}
                                        >
                                            Remove
                                        </Button>
                                    ) : (
                                        <Button
                                            variant="outline"
                                            className="py-2 px-4 text-xs font-semibold"
                                            onClick={handleApplyCoupon}
                                            isLoading={validateCouponMutation.isPending}
                                        >
                                            Apply
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Pay Button */}
                        <div className="mt-8">
                            <Button
                                className="w-full py-5 text-lg font-black rounded-2xl shadow-xl shadow-indigo-200 dark:shadow-none translate-y-0 active:translate-y-0px"
                                disabled={isPayDisabled || createOrderMutation.isPending || (items.length === 0 && deals.length === 0)}
                                onClick={handlePlaceOrder}
                            >
                                {createOrderMutation.isPending ? (
                                    <>
                                        <i className="ri-loader-4-line animate-spin mr-2"></i>
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <i className="ri-wallet-3-line mr-2"></i>
                                        {payments.length === 0
                                            ? 'Place Order · pay later'
                                            : due > 0
                                                ? `Pay ₹${paying.toFixed(2)} · ₹${due.toFixed(2)} due`
                                                : 'Pay & Place Order'}
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default CheckoutModal;
