import moment from "moment";
import { MenuItemProps, OrderResponse } from "../api/posApi";
import { CartDeal, CartItem, CartState, SelectedAddon } from "../slices/cartSlice";

/**
 * Turn a saved order (a draft) back into a cart, at current menu prices because
 * the server bills at current prices. Throws when an item is no longer on the menu.
 */
export const orderToCart = (
    draft: OrderResponse,
    menuItems: MenuItemProps[],
    { selectedStoreId, selectedStore, activePromotions }: Pick<CartState, 'selectedStoreId' | 'selectedStore' | 'activePromotions'>,
): CartState => {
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

    const tables = draft.tables || [];
    return {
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
        orderType: draft.order_type as CartState['orderType'],
        paymentMode: draft.payment_method as CartState['paymentMode'],
        couponCode: '',
        discountAmount: 0,
        subtotal: 0, // totals are recalculated by loadOrder
        tax: 0,
        total: 0,
        tableId: draft.table_id || null,
        combinedTableIds: tables.filter(t => t.id !== draft.table_id).map(t => t.id),
        tableLabel: tables.map(t => t.name || t.table_number).join(' + '),
        covers: draft.covers ?? null,
        appendToOrder: null,
    };
};
