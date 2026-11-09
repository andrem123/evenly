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
    /** By default an expense is split between everyone in its group. */
    public function configure(): static
    {
        return $this->afterCreating(function (\App\Models\Expense $expense) {
            if ($expense->participants()->doesntExist()) {
                $expense->participants()->sync($expense->group->members()->pluck('id'));
            }
        });
    }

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
