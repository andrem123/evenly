<?php

namespace Database\Factories;

use App\Models\Group;
use App\Models\Member;
use App\Models\Payment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Payment>
 */
class PaymentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'group_id' => Group::factory(),
            'from_member_id' => Member::factory(),
            'to_member_id' => Member::factory(),
            'amount_cents' => fake()->numberBetween(1000, 50000),
            'paid_on' => fake()->dateTimeBetween('-1 month')->format('Y-m-d'),
        ];
    }
}
