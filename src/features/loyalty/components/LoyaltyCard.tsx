import React, { useState } from 'react';
import toast from 'react-hot-toast';
import Card from '../../../components/common/Card';
import { Button } from '../../../components/common/Button';
import { getApiErrorMessage } from '../../../utils/api';
import { useAdjustPoints, useLoyaltyAccount } from '../api/loyaltyApi';

const LoyaltyCard: React.FC<{ customerId?: string }> = ({ customerId }) => {
    const { data: account } = useLoyaltyAccount(customerId);
    const adjust = useAdjustPoints();
    const [points, setPoints] = useState('');
    const [reason, setReason] = useState('');

    if (!customerId || !account) return null;

    const handleAdjust = async (e: React.FormEvent) => {
        e.preventDefault();
        const pts = parseInt(points, 10);
        if (Number.isNaN(pts) || pts === 0 || !reason.trim()) return;
        try {
            await adjust.mutateAsync({ customerId, points: pts, reason: reason.trim() });
            setPoints('');
            setReason('');
            toast.success('Loyalty points updated');
        } catch (err) {
            toast.error(getApiErrorMessage(err, 'Could not update points'));
        }
    };

    return (
        <Card className="space-y-3">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase text-zinc-400">Loyalty Points</p>
                    <p className="text-2xl font-black text-indigo-600">{account.points_balance} pts</p>
                    <p className="text-xs text-zinc-500">Lifetime: {account.lifetime_points} pts (1 pt = {account.point_value})</p>
                </div>
                <form onSubmit={handleAdjust} className="flex flex-wrap gap-2 items-center">
                    <input
                        type="number"
                        value={points}
                        onChange={(e) => setPoints(e.target.value)}
                        placeholder="+/- pts"
                        className="w-24 px-2 py-1.5 rounded-lg border border-zinc-200 dark:border-mauve-800 bg-white dark:bg-neutral-800 text-sm"
                    />
                    <input
                        type="text"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Reason"
                        className="w-40 px-2 py-1.5 rounded-lg border border-zinc-200 dark:border-mauve-800 bg-white dark:bg-neutral-800 text-sm"
                    />
                    <Button type="submit" size="sm" isLoading={adjust.isPending}>Adjust</Button>
                </form>
            </div>
        </Card>
    );
};

export default LoyaltyCard;
