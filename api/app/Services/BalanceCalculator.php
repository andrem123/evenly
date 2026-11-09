<?php

namespace App\Services;

use App\Models\Group;

/**
 * Works out who owes what in a group.
 *
 * Every expense is split equally between all members of the group. All math
 * is done in integer cents; any leftover cents from an uneven split go one
 * each to the members with the lowest ids, so totals always add up exactly.
 */
class BalanceCalculator
{
    /**
     * @return array{members: list<array{id:int,name:string,paid:int,owed:int,net:int}>, settlements: list<array{from:int,to:int,amount:int}>}
     */
    public function forGroup(Group $group): array
    {
        $members = $group->members()->get(['id', 'name']);
        $expenses = $group->expenses()->get(['paid_by_member_id', 'amount_cents']);

        $paid = $owed = array_fill_keys($members->pluck('id')->all(), 0);
        $ids = array_keys($paid);
        $count = count($ids);

        foreach ($expenses as $expense) {
            $paid[$expense->paid_by_member_id] += $expense->amount_cents;

            if ($count === 0) {
                continue;
            }

            $share = intdiv($expense->amount_cents, $count);
            $remainder = $expense->amount_cents % $count;

            foreach ($ids as $i => $id) {
                $owed[$id] += $share + ($i < $remainder ? 1 : 0);
            }
        }

        $rows = $members->map(fn ($m) => [
            'id' => $m->id,
            'name' => $m->name,
            'paid' => $paid[$m->id],
            'owed' => $owed[$m->id],
            'net' => $paid[$m->id] - $owed[$m->id],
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
