import React from "react";
import { motion } from "motion/react";
import { useOrders, useStoreFrontMenuItems, OrderResponse } from "../api/posApi";
import { useAppDispatch, useAppSelector } from "../../../app/hooks";
import { loadOrder, CartItem, CartDeal, SelectedAddon } from "../slices/cartSlice";
import IconButton from "../../../components/common/IconButton";
import { Button } from "../../../components/common/Button";
import { toast } from "react-hot-toast";
import moment from "moment";

interface DraftOrdersModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const DraftOrdersModal: React.FC<DraftOrdersModalProps> = ({ isOpen, onClose }) => {
    const dispatch = useAppDispatch();
    const { selectedStoreId, selectedStore, activePromotions } = useAppSelector((state) => state.cart);
    const { data: drafts, isLoading } = useOrders({ store_id: selectedStoreId || '', status: 'DRAFT' });
    const { data: menuItems } = useStoreFrontMenuItems();

    if (!isOpen) return null;

    const handleResume = (draft: OrderResponse) => {
        if (!menuItems) return;

        try {
            const findMenuItem = (id: string) => {
                const menuItem = menuItems.find(m => m.id === id);
                if (!menuItem) throw new Error(`Menu item ${id} not found`);
                return menuItem;
            };

            // Current add-on prices, because the server bills at current prices
            const toAddons = (item: any): SelectedAddon[] => item.addons.map((a: any) => {
                const current = findMenuItem(item.menu_item_id).addon_groups
                    ?.flatMap(group => group.addons)
                    .find(addon => addon.id === a.addon_id);
                return { id: a.addon_id, name: current?.name || 'Unknown Addon', price: current?.price ?? a.price };
            });

            // Deal lines are restored with their deal, and free lines are re-added by the promotion
            const items: CartItem[] = draft.items
                .filter((item: any) => !item.order_deal_id && !(Number(item.unit_price) === 0
                    && activePromotions.some(p => p.type === 'BXGY' && p.get_item_id === item.menu_item_id)))
                .map((item: any) => {
                    const menuItem = findMenuItem(item.menu_item_id);
                    const variant = menuItem.variants.find(v => v.id === item.variant_id);
                    if (!variant) throw new Error(`Size of ${menuItem.name} is no longer available`);
                    const storePrice = variant.store_prices?.find(sp => sp.store_id === selectedStoreId && sp.is_active !== false);
                    const selectedAddons = toAddons(item);
                    const price = storePrice ? storePrice.price : variant.price;

                    return {
                        cartId: `cart-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
                        uniqueId: `${item.menu_item_id}-${selectedAddons.map(a => a.id).sort().join(',')}`,
                        id: item.menu_item_id,
                        name: menuItem.name,
                        variantId: item.variant_id,
                        variantName: item.variant_name,
                        price,
                        quantity: item.quantity,
                        selectedAddons,
                        totalItemPrice: (price + selectedAddons.reduce((sum, a) => sum + a.price, 0)) * item.quantity,
                        originalItem: menuItem,
                        timeStamp: moment().unix()
                    };
                });

            const deals: CartDeal[] = (draft.deals || []).map((deal: any) => ({
                cartId: `deal-${deal.id}`,
                id: deal.deal_id,
                name: deal.deal_name,
                price: deal.base_price,
                quantity: 1,
                totalDealPrice: deal.total_price,
                timeStamp: moment().unix(),
                items: deal.items.map((item: any) => {
                    const selectedAddons = toAddons(item);
                    const addonsPrice = selectedAddons.reduce((sum, a) => sum + a.price, 0);
                    return {
                        cartId: `deal-item-${item.id}`,
                        id: item.menu_item_id,
                        name: item.name,
                        variantId: item.variant_id,
                        variantName: item.variant_name,
                        groupId: item.deal_selection_group_id,
                        optionId: item.deal_selection_option_id,
                        selectionUpcharge: item.unit_price - addonsPrice,
                        selectedAddons,
                        addonsPrice,
                        quantity: item.quantity,
                        totalItemPrice: item.subtotal,
                    };
                }),
            }));

            dispatch(loadOrder({
                items,
                deals,
                activePromotions,
                activeOrderId: draft.id,
                selectedStoreId: draft.store_id || selectedStoreId,
                selectedStore,
                customerName: draft.guest_name || '',
                customerPhone: draft.guest_phone || '',
                customerAddress: draft.guest_address || '',
                isWalkIn: !draft.guest_name,
                orderType: draft.order_type as any,
                paymentMode: draft.payment_method as any,
                couponCode: '',
                discountAmount: 0,
                subtotal: 0, // totals are recalculated by loadOrder
                tax: 0,
                total: 0
            }));

            toast.success("Draft order resumed!");
            onClose();
        } catch (error) {
            console.error("Error resuming draft:", error);
            toast.error("Failed to resume draft. Some items might be unavailable.");
        }
    };

    return (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-slate-400/30 dark:bg-slate-900/30 backdrop-blur-sm p-4">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-white dark:bg-mauve-900 rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden border border-zinc-100 dark:border-mauve-800"
            >
                <div className="p-6 border-b border-zinc-50 dark:border-mauve-800 flex justify-between items-center bg-neutral-50 dark:bg-mauve-900/50">
                    <div>
                        <h2 className="text-xl font-black dark:text-white">Draft Orders</h2>
                        <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Saved pending orders</p>
                    </div>
                    <IconButton icon="ri-close-line" variant="ghost" onClick={onClose} />
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-12 space-y-4">
                            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-sm font-semibold text-gray-400 uppercase">Fetching drafts...</p>
                        </div>
                    ) : drafts?.length === 0 ? (
                        <div className="text-center py-12 space-y-4">
                            <i className="ri-draft-line text-6xl text-gray-200 dark:text-gray-700"></i>
                            <p className="text-gray-400 font-semibold uppercase text-sm">No draft orders found</p>
                        </div>
                    ) : (
                        drafts?.map((draft) => (
                            <motion.div
                                key={draft.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="p-4 bg-neutral-50 dark:bg-mauve-900 border border-zinc-100 dark:border-mauve-800 rounded-2xl flex items-center justify-between group hover:border-indigo-500 transition-all hover:shadow-lg"
                            >
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-black dark:text-white">#{draft.id}</span>
                                        <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 text-[10px] font-black rounded-lg uppercase">{draft.order_type}</span>
                                    </div>
                                    <p className="text-xs font-semibold text-gray-500">
                                        {draft.guest_name || 'Walk-in Customer'} • {new Date().toLocaleTimeString()}
                                    </p>
                                    <p className="text-sm font-black text-indigo-600 dark:text-indigo-400">₹{draft.total_amount.toFixed(2)}</p>
                                </div>
                                <Button
                                    size="sm"
                                    className="rounded-xl px-6 font-black"
                                    onClick={() => handleResume(draft)}
                                >
                                    Resume
                                </Button>
                            </motion.div>
                        ))
                    )}
                </div>
                <div className="absolute bottom-4">
                    <p className="text-xs text-center font-semibold text-zinc-400 uppercase tracking-widest">Powered by restopos POS</p>
                </div>
            </motion.div>
        </div>
    );
};

export default DraftOrdersModal;
