import React from 'react';
import moment from 'moment';
import { orderTablesLabel, PAYMENT_METHOD_LABELS } from '../api/ordersApi';
import type { Order, OrderItem } from '../api/ordersApi';
import type { GeneralSettings } from './types';
import { getMediaURL } from '../../../utils/api';

const Rule = () => <div style={{ borderTop: '1px dashed #000', margin: '4px 0' }} />;

const Row = ({ left, right, bold }: { left: React.ReactNode; right: React.ReactNode; bold?: boolean }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: bold ? 700 : 400 }}>
        <span>{left}</span>
        <span style={{ whiteSpace: 'nowrap' }}>{right}</span>
    </div>
);

const Centre = ({ children, bold }: { children: React.ReactNode; bold?: boolean }) => (
    <div style={{ textAlign: 'center', fontWeight: bold ? 700 : 400, whiteSpace: 'pre-line' }}>{children}</div>
);

const itemName = (item: OrderItem) =>
    item.variant_name && item.variant_name !== 'Default' ? `${item.name} (${item.variant_name})` : item.name;

const standalone = (order: Order) => order.items.filter(item => !item.order_deal_id);

interface BillProps {
    order: Order;
    settings?: GeneralSettings;
    currency: string;
    duplicate: boolean;
}

export const BillSlip: React.FC<BillProps> = ({ order, settings, currency, duplicate }) => {
    // Orders from before GST billing have no details and print as a plain receipt
    const bill = order.billing_details;
    const money = (value?: number | null) => (value ?? 0).toFixed(2);
    const taxed = bill?.gst_scheme === 'REGULAR';

    return (
        <div>
            {bill?.declaration && <Centre bold>{bill.declaration}</Centre>}
            <Centre bold>{(bill?.title ?? 'Receipt').toUpperCase()}</Centre>
            {duplicate && <Centre bold>** DUPLICATE **</Centre>}
            {order.status === 'CANCELLED' && <Centre bold>** CANCELLED **</Centre>}
            {settings?.receipt_logo_url && (
                <img src={getMediaURL(settings.receipt_logo_url)} alt="" style={{ width: 48, height: 48, objectFit: 'contain', display: 'block', margin: '4px auto' }} />
            )}
            {settings?.receipt_header && <Centre>{settings.receipt_header}</Centre>}
            <Centre bold>{bill?.legal_name ?? order.store?.name}</Centre>
            {bill?.store_name && bill.store_name !== bill.legal_name && <Centre>{bill.store_name}</Centre>}
            <Centre>{bill?.address ?? order.store?.address}</Centre>
            {(bill?.phone ?? order.store?.phone) && <Centre>Tel: {bill?.phone ?? order.store?.phone}</Centre>}
            {bill?.gstin && <Centre>GSTIN: {bill.gstin}</Centre>}
            {bill?.fssai_number && <Centre>FSSAI: {bill.fssai_number}</Centre>}
            <Rule />
            {order.invoice_number && <Row left="Invoice" right={order.invoice_number} bold />}
            <Row left="Date" right={moment(order.invoice_date ?? order.created_at).format('DD-MM-YYYY HH:mm')} />
            <Row left="Order" right={order.order_number} />
            <Row left="Type" right={order.order_type.replace('_', ' ')} />
            {orderTablesLabel(order) && <Row left="Table" right={orderTablesLabel(order)} />}
            {order.guest_name && <Row left="Customer" right={order.guest_name} />}
            {order.guest_phone && <Row left="Phone" right={order.guest_phone} />}
            {order.order_type === 'DELIVERY' && order.guest_address && <div>{order.guest_address}</div>}
            <Rule />
            {order.deals?.map(deal => (
                <div key={deal.id}>
                    <div>{deal.deal_name}</div>
                    {deal.items.map(item => <div key={item.id} style={{ paddingLeft: 8 }}>- {item.quantity} x {itemName(item)}</div>)}
                    <Row left={`1 x ${money(deal.total_price)}`} right={money(deal.total_price)} />
                </div>
            ))}
            {standalone(order).map(item => (
                <div key={item.id}>
                    <div>{itemName(item)}</div>
                    {item.addons?.map(addon => <div key={addon.id} style={{ paddingLeft: 8 }}>+ {addon.name}</div>)}
                    <Row left={`${item.quantity} x ${money(item.unit_price)}`} right={money(item.subtotal)} />
                </div>
            ))}
            <Rule />
            <Row left="Subtotal" right={money(order.subtotal)} />
            {order.discount_amount > 0 && <Row left={`Discount ${order.applied_coupon_code ?? ''}`} right={`-${money(order.discount_amount)}`} />}
            {!!order.packaging_charge && <Row left="Packaging" right={money(order.packaging_charge)} />}
            {!!order.delivery_charge && <Row left="Delivery" right={money(order.delivery_charge)} />}
            {order.service_charge > 0 && <Row left="Service charge" right={money(order.service_charge)} />}
            {taxed && !bill.prices_include_tax && (
                <>
                    <Row left="Taxable value" right={money(order.taxable_value)} />
                    <Row left="CGST 2.5%" right={money(order.cgst_amount)} />
                    <Row left="SGST 2.5%" right={money(order.sgst_amount)} />
                </>
            )}
            {!bill && order.tax_amount > 0 && <Row left="Tax" right={money(order.tax_amount)} />}
            {!!order.round_off && <Row left="Round off" right={money(order.round_off)} />}
            <Rule />
            <Row left="TOTAL" right={`${currency}${money(order.total_amount)}`} bold />
            {taxed && bill.prices_include_tax && (
                <>
                    <div>Total includes GST:</div>
                    <Row left="Taxable value" right={money(order.taxable_value)} />
                    <Row left="CGST 2.5%" right={money(order.cgst_amount)} />
                    <Row left="SGST 2.5%" right={money(order.sgst_amount)} />
                </>
            )}
            <Rule />
            {order.payments && order.payments.length > 0 ? (
                <>
                    {order.payments.map((p) => (
                        <Row key={p.id} left={`${p.amount < 0 ? 'Refund' : 'Paid'} ${PAYMENT_METHOD_LABELS[p.method]}`} right={money(p.amount)} />
                    ))}
                    {order.cash_received != null && (
                        <>
                            <Row left="Cash received" right={money(order.cash_received)} />
                            <Row left="Change" right={money(order.change_amount)} />
                        </>
                    )}
                    {!!order.balance_due && <Row left="Balance due" right={money(order.balance_due)} bold />}
                </>
            ) : (
                <>
                    <Row left="Payment" right={`${order.payment_method} (${order.payment_status})`} />
                    {order.payment_method === 'CASH' && order.cash_received != null && (
                        <>
                            <Row left="Cash received" right={money(order.cash_received)} />
                            <Row left="Change" right={money(order.change_amount)} />
                        </>
                    )}
                </>
            )}
            {bill?.sac_code && <div>SAC: {bill.sac_code}</div>}
            <Rule />
            <Centre>{settings?.receipt_footer || 'Thank you! Visit again'}</Centre>
        </div>
    );
};

/** What to cook: no prices. */
export const KitchenSlip: React.FC<{ order: Order }> = ({ order }) => {
    const line = (item: OrderItem) => (
        <div key={item.id} style={{ marginBottom: 4 }}>
            <div style={{ fontWeight: 700 }}>{item.quantity} x {itemName(item)}</div>
            {item.addons?.map(addon => <div key={addon.id} style={{ paddingLeft: 16 }}>+ {addon.name}</div>)}
        </div>
    );

    return (
        <div style={{ fontSize: '1.2em' }}>
            <Centre bold>KITCHEN ORDER</Centre>
            {order.status === 'CANCELLED' && <Centre bold>** CANCELLED **</Centre>}
            <Row left={order.order_number} right={moment(order.created_at).format('HH:mm')} bold />
            <div>{order.order_type.replace('_', ' ')}{order.guest_name ? ` - ${order.guest_name}` : ''}</div>
            {orderTablesLabel(order) && <Row left={`TABLE ${orderTablesLabel(order)}`} right={order.covers ? `${order.covers} pax` : ''} bold />}
            <Rule />
            {standalone(order).map(line)}
            {order.deals?.map(deal => (
                <div key={deal.id}>
                    <div>[{deal.deal_name}]</div>
                    {deal.items.map(line)}
                </div>
            ))}
        </div>
    );
};
