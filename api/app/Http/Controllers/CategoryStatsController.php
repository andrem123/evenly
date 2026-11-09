<?php

namespace App\Http\Controllers;

use App\Models\Group;
use App\Support\Money;

class CategoryStatsController extends Controller
{
    public function __invoke(Group $group)
    {
        $rows = $group->expenses()
            ->selectRaw('category, SUM(amount_cents) as total_cents, COUNT(*) as count')
            ->groupBy('category')
            ->orderByDesc('total_cents')
            ->toBase()
            ->get();

        return response()->json([
            'currency' => $group->currency,
            'total' => Money::fromCents((int) $rows->sum('total_cents')),
            'categories' => $rows->map(fn ($r) => [
                'category' => $r->category,
                'total' => Money::fromCents((int) $r->total_cents),
                'count' => (int) $r->count,
            ])->values(),
        ]);
    }
}
