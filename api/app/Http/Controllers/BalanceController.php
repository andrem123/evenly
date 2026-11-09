<?php

namespace App\Http\Controllers;

use App\Models\Group;
use App\Services\BalanceCalculator;
use App\Support\Money;

class BalanceController extends Controller
{
    public function __invoke(Group $group, BalanceCalculator $calculator)
    {
        $result = $calculator->forGroup($group);
        $names = array_column($result['members'], 'name', 'id');

        return response()->json([
            'currency' => $group->currency,
            'members' => array_map(fn ($m) => [
                'id' => $m['id'],
                'name' => $m['name'],
                'paid' => Money::fromCents($m['paid']),
                'share' => Money::fromCents($m['share']),
                'sent' => Money::fromCents($m['sent']),
                'received' => Money::fromCents($m['received']),
                'net' => Money::fromCents($m['net']),
            ], $result['members']),
            'settlements' => array_map(fn ($s) => [
                'from' => ['id' => $s['from'], 'name' => $names[$s['from']]],
                'to' => ['id' => $s['to'], 'name' => $names[$s['to']]],
                'amount' => Money::fromCents($s['amount']),
            ], $result['settlements']),
        ]);
    }
}
