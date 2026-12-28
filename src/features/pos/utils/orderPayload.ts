import type { CartState } from '../slices/cartSlice';
import type { OrderCreate } from '../api/posApi';

/** The cart as the server wants it. Prices are not sent: the server works them out. */
export const toOrderPayload = (cart: CartState): OrderCreate => ({
    store_id: cart.selectedStoreId || '',
    order_type: cart.orderType,
    payment_method: cart.paymentMode,
    guest_name: cart.customerName,
    guest_phone: cart.customerPhone,
    guest_address: cart.customerAddress,
    delivery_distance_km: cart.orderType === 'DELIVERY' ? cart.deliveryDistanceKm : undefined,
    coupon_code: cart.couponCode || undefined,
    table_id: cart.orderType === 'DINE_IN' && cart.tableId ? cart.tableId : undefined,
    combined_table_ids: cart.orderType === 'DINE_IN' && cart.tableId ? cart.combinedTableIds : undefined,
    covers: cart.covers || undefined,
    // A resumed draft is cancelled by the server in the same step, handing over its table
    replaces_order_id: cart.activeOrderId || undefined,
    // Free promotion lines are added by the server
    items: cart.items.filter(item => !item.isPromoItem).map(item => ({
        menu_item_id: item.id,
        variant_id: item.variantId,
        quantity: item.quantity,
        addons: item.selectedAddons.map(a => ({ addon_id: a.id })),
    })),
    deals: cart.deals.map(deal => ({
        deal_id: deal.id,
        quantity: deal.quantity,
        items: deal.items.map(item => ({
            menu_item_id: item.id,
            variant_id: item.variantId,
            quantity: item.quantity,
            addons: item.selectedAddons.map(a => ({ addon_id: a.id })),
            deal_selection_group_id: item.groupId || item.deal_selection_group_id,
            deal_selection_option_id: item.optionId || item.deal_selection_option_id,
        })),
    })),
});
