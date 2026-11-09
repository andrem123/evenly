<?php

namespace Database\Seeders;

use App\Models\Group;
use Illuminate\Database\Seeder;

/**
 * The demo group, reachable at /g/demo: a week in Oaxaca, in Mexican pesos.
 * Safe to run on every boot: does nothing if the demo group already exists.
 * (Uses plain create() calls, not factories, so it works without dev dependencies.)
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        if (Group::where('slug', 'demo')->exists()) {
            return;
        }

        $group = new Group(['name' => 'Oaxaca Trip', 'currency' => 'MXN']);
        $group->slug = 'demo';
        $group->save();

        $m = collect(['Ana', 'Ben', 'Chloé', 'Diego'])
            ->mapWithKeys(fn ($name) => [$name => $group->members()->create(['name' => $name])]);
        $everyone = $m->keys()->all();

        // [description, amount (MXN), category, paid by, date, split between]
        $expenses = [
            ['ADO bus CDMX → Oaxaca', 3120.00, 'transport', 'Ben', '2026-10-30', $everyone],
            ['Airbnb in Jalatlaco (5 nights)', 6800.00, 'accommodation', 'Ana', '2026-10-30', $everyone],
            ['Tlayudas at Mercado 20 de Noviembre', 420.00, 'food', 'Diego', '2026-10-30', $everyone],
            ['Groceries at Soriana', 865.50, 'groceries', 'Chloé', '2026-10-31', $everyone],
            ['Monte Albán tickets', 380.00, 'entertainment', 'Ana', '2026-10-31', $everyone],
            ['Mezcal tasting in Santiago Matatlán', 1600.00, 'entertainment', 'Diego', '2026-11-01', ['Ana', 'Chloé', 'Diego']],
            ['Pan de muerto & cempasúchil for the altar', 340.00, 'other', 'Chloé', '2026-11-01', $everyone],
            ['Hierve el Agua day tour', 2400.00, 'transport', 'Ben', '2026-11-02', $everyone],
            ['Mole tasting dinner at Los Danzantes', 2180.00, 'food', 'Ana', '2026-11-02', $everyone],
            ['Cooking class with market tour', 3200.00, 'entertainment', 'Chloé', '2026-11-03', ['Chloé', 'Ben']],
            ['Taxis around the centro', 310.00, 'transport', 'Diego', '2026-11-03', $everyone],
            ['Hot chocolate & churros', 236.00, 'food', 'Ben', '2026-11-04', $everyone],
            ['Data top-up (Telcel)', 400.00, 'utilities', 'Ana', '2026-11-04', ['Ana', 'Ben']],
        ];

        foreach ($expenses as [$description, $amount, $category, $payer, $date, $split]) {
            $expense = $group->expenses()->create([
                'description' => $description,
                'amount_cents' => (int) round($amount * 100),
                'category' => $category,
                'paid_by_member_id' => $m[$payer]->id,
                'spent_on' => $date,
            ]);
            $expense->participants()->sync(collect($split)->map(fn ($name) => $m[$name]->id));
        }

        $group->payments()->create([
            'from_member_id' => $m['Diego']->id,
            'to_member_id' => $m['Ana']->id,
            'amount_cents' => 100000,
            'paid_on' => '2026-11-04',
        ]);
    }
}
