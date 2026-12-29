import React from 'react';
import moment from 'moment';
import { shiftLabel, type ShiftReport } from '../api/shiftsApi';

const Row: React.FC<{ left: string; right: string; bold?: boolean }> = ({ left, right, bold }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: bold ? 700 : 400 }}>
        <span>{left}</span>
        <span style={{ whiteSpace: 'nowrap' }}>{right}</span>
    </div>
);

const Rule = () => <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />;

const money = (v?: number | null) => (v ?? 0).toFixed(2);

/** End-of-shift Z report for thermal receipt printers. */
const ShiftReportSlip: React.FC<{ report: ShiftReport; currency?: string }> = ({ report, currency = '₹' }) => {
    const { shift } = report;
    const t = shift.totals;
    return (
        <div>
            <div style={{ textAlign: 'center', fontWeight: 700 }}>{report.store_name}</div>
            <div style={{ textAlign: 'center' }}>{shift.is_open ? 'SHIFT SUMMARY (X)' : 'SHIFT Z REPORT'}</div>
            <div style={{ textAlign: 'center' }}>{shiftLabel(shift)}</div>
            <Rule />
            <Row left="Opened" right={moment(shift.opened_at).format('DD MMM, h:mm A')} />
            {shift.opened_by_name && <Row left="Opened by" right={shift.opened_by_name} />}
            {shift.closed_at && <Row left="Closed" right={moment(shift.closed_at).format('DD MMM, h:mm A')} />}
            {shift.closed_by_name && <Row left="Closed by" right={shift.closed_by_name} />}
            <Rule />
            <Row left="Opening float" right={`${currency}${money(shift.opening_float)}`} />
            <Row left="Cash sales" right={`${currency}${money(t?.cash_sales)}`} />
            {!!t?.cash_refunds && <Row left="Cash refunds" right={`-${currency}${money(t.cash_refunds)}`} />}
            {!!t?.pay_ins && <Row left="Pay ins" right={`${currency}${money(t.pay_ins)}`} />}
            {!!t?.pay_outs && <Row left="Pay outs" right={`-${currency}${money(t.pay_outs)}`} />}
            <Rule />
            <Row left="Expected cash" right={`${currency}${money(shift.expected_cash ?? t?.expected_cash)}`} bold />
            {!shift.is_open && (
                <>
                    <Row left="Counted cash" right={`${currency}${money(shift.counted_cash)}`} />
                    <Row left="Variance" right={`${currency}${money(shift.variance)}`} bold />
                </>
            )}
            <Rule />
            <Row left="Card (net)" right={`${currency}${money(t?.card_net)}`} />
            <Row left="Online (net)" right={`${currency}${money(t?.online_net)}`} />
            <Row left="Total sales" right={`${currency}${money(t?.total_sales)}`} />
            {!!t?.total_refunds && <Row left="Total refunds" right={`-${currency}${money(t.total_refunds)}`} />}
            <Row left="Net collected" right={`${currency}${money(t?.total_net)}`} bold />
            <Row left="Orders paid" right={String(t?.order_count ?? 0)} />
            <Rule />
            <Row left={`Voids (${report.void_count})`} right={`${currency}${money(report.void_total)}`} />
            <Row left={`Cancelled (${report.cancelled_count})`} right={`${currency}${money(report.cancelled_total)}`} />
            {shift.notes && (
                <>
                    <Rule />
                    <div>Notes: {shift.notes}</div>
                </>
            )}
            <Rule />
            <div style={{ textAlign: 'center' }}>Printed {moment().format('DD MMM YYYY, h:mm A')}</div>
        </div>
    );
};

export default ShiftReportSlip;
