<?php

namespace Database\Seeders;

use App\Models\Group;
use Illuminate\Database\Seeder;

/**
 * One demo group with a long weekend's worth of shared costs.
 * Safe to run on every boot: does nothing if any group already exists.
 * (Uses plain create() calls, not factories, so it works without dev dependencies.)
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        if (Group::exists()) {
            return;
        }

        $group = Group::create(['name' => 'Lisbon Trip', 'currency' => 'EUR']);

        $m = collect(['Ana', 'Ben', 'Chloé', 'Dev'])
            ->mapWithKeys(fn ($name) => [$name => $group->members()->create(['name' => $name])]);

        $expenses = [
            ['Airbnb in Alfama (3 nights)', 486.00, 'accommodation', 'Ana', '2026-10-16'],
            ['Taxi from the airport', 32.40, 'transport', 'Ben', '2026-10-16'],
            ['Pingo Doce groceries', 58.75, 'groceries', 'Chloé', '2026-10-16'],
            ['Dinner at Taberna da Rua', 124.50, 'food', 'Dev', '2026-10-16'],
            ['Pastéis de nata & coffee', 14.80, 'food', 'Ana', '2026-10-17'],
            ['Tram 28 day passes', 25.60, 'transport', 'Chloé', '2026-10-17'],
            ['Jerónimos Monastery tickets', 72.00, 'entertainment', 'Ben', '2026-10-17'],
            ['Seafood lunch in Belém', 96.20, 'food', 'Ben', '2026-10-17'],
            ['Fado night', 88.00, 'entertainment', 'Dev', '2026-10-17'],
            ['Train to Sintra', 18.40, 'transport', 'Ana', '2026-10-18'],
            ['Pena Palace tickets', 80.00, 'entertainment', 'Chloé', '2026-10-18'],
            ['Wine & snacks for the flat', 27.35, 'groceries', 'Dev', '2026-10-18'],
            ['Uber back to the airport', 29.90, 'transport', 'Ben', '2026-10-19'],
        ];

        foreach ($expenses as [$description, $amount, $category, $payer, $date]) {
            $group->expenses()->create([
                'description' => $description,
                'amount_cents' => (int) round($amount * 100),
                'category' => $category,
                'paid_by_member_id' => $m[$payer]->id,
                'spent_on' => $date,
            ]);
        }
    }
}
