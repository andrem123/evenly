<?php

namespace App\Services;

use App\Models\Group;

/**
 * Works out who owes what in a group.
 *
 * Each expense is split equally between the members it was recorded for (its
 * participants), so adding a member later never changes past expenses. All math
 * is in integer cents; leftover cents from an uneven split go one each to the
 * participants with the lowest ids, so shares always add up exactly.
 *
 * Payments between members count too: the sender's balance goes up, the
 * receiver's goes down, so both move toward zero.
 */
class BalanceCalculator
{
    /**
     * @return array{members: list<array{id:int,name:string,paid:int,share:int,sent:int,received:int,net:int}>, settlements: list<array{from:int,to:int,amount:int}>}
     */
    public function forGroup(Group $group): array
    {
        $members = $group->members()->get(['id', 'name']);
        $expenses = $group->expenses()->with('participants:id')->get(['id', 'paid_by_member_id', 'amount_cents']);
        $payments = $group->payments()->get(['from_member_id', 'to_member_id', 'amount_cents']);

        $zero = array_fill_keys($members->pluck('id')->all(), 0);
        $paid = $share = $sent = $received = $zero;

        foreach ($expenses as $expense) {
            $paid[$expense->paid_by_member_id] += $expense->amount_cents;

            $ids = $expense->participants->pluck('id')->sort()->values()->all();
            $count = count($ids);
            if ($count === 0) {
                continue;
            }

            $base = intdiv($expense->amount_cents, $count);
            $remainder = $expense->amount_cents % $count;

            foreach ($ids as $i => $id) {
                $share[$id] += $base + ($i < $remainder ? 1 : 0);
            }
        }

        foreach ($payments as $payment) {
            $sent[$payment->from_member_id] += $payment->amount_cents;
            $received[$payment->to_member_id] += $payment->amount_cents;
        }

        $rows = $members->map(fn ($m) => [
            'id' => $m->id,
            'name' => $m->name,
            'paid' => $paid[$m->id],
            'share' => $share[$m->id],
            'sent' => $sent[$m->id],
            'received' => $received[$m->id],
            'net' => $paid[$m->id] - $share[$m->id] + $sent[$m->id] - $received[$m->id],
        ])->values()->all();

        return [
            'members' => $rows,
            'settlements' => $this->settle(array_column($rows, 'net', 'id')),
        ];
    }

    /**
     * Greedy settle-up: the biggest debtor pays the biggest creditor until
     * everyone is even. Produces at most (members - 1) transfers.
     *
     * @param  array<int,int>  $nets  member id => net balance in cents
     * @return list<array{from:int,to:int,amount:int}>
     */
    public function settle(array $nets): array
    {
        $debtors = array_map(fn ($n) => -$n, array_filter($nets, fn ($n) => $n < 0));
        $creditors = array_filter($nets, fn ($n) => $n > 0);
        $settlements = [];

        while ($debtors && $creditors) {
            arsort($debtors);
            arsort($creditors);
            $from = array_key_first($debtors);
            $to = array_key_first($creditors);
            $amount = min($debtors[$from], $creditors[$to]);

            $settlements[] = ['from' => $from, 'to' => $to, 'amount' => $amount];

            $debtors[$from] -= $amount;
            $creditors[$to] -= $amount;
            if ($debtors[$from] === 0) {
                unset($debtors[$from]);
            }
            if ($creditors[$to] === 0) {
                unset($creditors[$to]);
            }
        }

        return $settlements;
    }
}
