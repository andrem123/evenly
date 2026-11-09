<?php

namespace Tests\Feature;

use App\Models\Expense;
use App\Models\Group;
use App\Models\Member;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BalanceTest extends TestCase
{
    use RefreshDatabase;

    private Group $group;

    /** @var array<string, Member> */
    private array $members = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->group = Group::factory()->create();
    }

    private function addMembers(string ...$names): void
    {
        foreach ($names as $name) {
            $this->members[$name] = Member::factory()->for($this->group)->create(['name' => $name]);
        }
    }

    private function addExpense(string $payer, float $amount, string $category = 'food'): void
    {
        Expense::factory()->for($this->group)->create([
            'paid_by_member_id' => $this->members[$payer]->id,
            'amount_cents' => (int) round($amount * 100),
            'category' => $category,
        ]);
    }

    private function balances(): array
    {
        return $this->getJson("/api/groups/{$this->group->id}/balances")->assertOk()->json();
    }

    private function netOf(array $balances, string $name): float
    {
        return collect($balances['members'])->firstWhere('name', $name)['net'];
    }

    public function test_single_expense_is_split_equally(): void
    {
        $this->addMembers('Ana', 'Ben', 'Cy');
        $this->addExpense('Ana', 90);

        $b = $this->balances();

        $this->assertEquals(60, $this->netOf($b, 'Ana'));
        $this->assertEquals(-30, $this->netOf($b, 'Ben'));
        $this->assertEquals(-30, $this->netOf($b, 'Cy'));
        $this->assertEquals(0, array_sum(array_column($b['members'], 'net')));

        $this->assertCount(2, $b['settlements']);
        foreach ($b['settlements'] as $s) {
            $this->assertSame('Ana', $s['to']['name']);
            $this->assertEquals(30, $s['amount']);
        }
    }

    public function test_uneven_split_distributes_leftover_cents_exactly(): void
    {
        $this->addMembers('Ana', 'Ben', 'Cy');
        $this->addExpense('Ben', 10.00); // 3.34 + 3.33 + 3.33

        $b = $this->balances();
        $owed = array_column($b['members'], 'owed', 'name');

        $this->assertEquals(3.34, $owed['Ana']);
        $this->assertEquals(3.33, $owed['Ben']);
        $this->assertEquals(3.33, $owed['Cy']);
        $this->assertEqualsWithDelta(10.00, array_sum($owed), 0.0001);
        $this->assertEqualsWithDelta(0, array_sum(array_column($b['members'], 'net')), 0.0001);
    }

    public function test_multiple_payers_settle_with_minimal_transfers(): void
    {
        $this->addMembers('Ana', 'Ben', 'Cy', 'Dee');
        $this->addExpense('Ana', 100); // everyone owes 25
        $this->addExpense('Ben', 60);  // everyone owes 15
        // Nets: Ana +60, Ben +20, Cy -40, Dee -40

        $b = $this->balances();

        $this->assertEquals(60, $this->netOf($b, 'Ana'));
        $this->assertEquals(20, $this->netOf($b, 'Ben'));
        $this->assertEquals(-40, $this->netOf($b, 'Cy'));
        $this->assertEquals(-40, $this->netOf($b, 'Dee'));

        $this->assertLessThanOrEqual(3, count($b['settlements']));

        // Applying every settlement must bring everyone to exactly zero.
        $nets = array_column($b['members'], 'net', 'name');
        foreach ($b['settlements'] as $s) {
            $nets[$s['from']['name']] += $s['amount'];
            $nets[$s['to']['name']] -= $s['amount'];
        }
        foreach ($nets as $net) {
            $this->assertEqualsWithDelta(0, $net, 0.0001);
        }
    }

    public function test_group_without_expenses_is_all_settled(): void
    {
        $this->addMembers('Ana', 'Ben');

        $b = $this->balances();

        $this->assertEquals([0, 0], array_column($b['members'], 'net'));
        $this->assertSame([], $b['settlements']);
    }

    public function test_category_stats_sum_per_category(): void
    {
        $this->addMembers('Ana', 'Ben');
        $this->addExpense('Ana', 40, 'food');
        $this->addExpense('Ben', 12.5, 'food');
        $this->addExpense('Ben', 30, 'transport');

        $this->getJson("/api/groups/{$this->group->id}/stats/categories")
            ->assertOk()
            ->assertJsonPath('total', 82.5)
            ->assertJsonPath('categories.0.category', 'food')
            ->assertJsonPath('categories.0.total', 52.5)
            ->assertJsonPath('categories.1.category', 'transport')
            ->assertJsonPath('categories.1.total', 30);
    }

    public function test_cannot_delete_member_who_paid_an_expense(): void
    {
        $this->addMembers('Ana', 'Ben');
        $this->addExpense('Ana', 10);

        $this->deleteJson("/api/members/{$this->members['Ana']->id}")->assertStatus(409);
        $this->deleteJson("/api/members/{$this->members['Ben']->id}")->assertNoContent();
    }

    public function test_expense_payer_must_belong_to_group(): void
    {
        $this->addMembers('Ana');
        $outsider = Member::factory()->create();

        $this->postJson("/api/groups/{$this->group->id}/expenses", [
            'description' => 'Lunch',
            'amount' => 20,
            'category' => 'food',
            'paid_by_member_id' => $outsider->id,
            'spent_on' => '2026-10-01',
        ])->assertUnprocessable()->assertJsonValidationErrors('paid_by_member_id');
    }
}
