import type { PaymentCreate } from '../api/ordersApi';

export const round2 = (n: number) => Math.round(n * 100) / 100;

export const tendersTotal = (tenders: PaymentCreate[]) => round2(tenders.reduce((sum, t) => sum + t.amount, 0));
