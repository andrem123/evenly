<?php

namespace Database\Factories;

use App\Models\Expense;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Expense>
 */
class ExpenseFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'group_id' => \App\Models\Group::factory(),
            'paid_by_member_id' => \App\Models\Member::factory(),
            'description' => fake()->sentence(3),
            'amount_cents' => fake()->numberBetween(500, 20000),
            'category' => fake()->randomElement(\App\Enums\Category::cases()),
            'spent_on' => fake()->dateTimeBetween('-1 month')->format('Y-m-d'),
        ];
    }
}
