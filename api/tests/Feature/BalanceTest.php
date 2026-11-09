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

    /** @param  list<string>|null  $split  names to split between; null = everyone currently in the group */
    private function addExpense(string $payer, float $amount, string $category = 'food', ?array $split = null): Expense
    {
        $expense = Expense::factory()->for($this->group)->create([
            'paid_by_member_id' => $this->members[$payer]->id,
            'amount_cents' => (int) round($amount * 100),
            'category' => $category,
        ]);

        if ($split !== null) {
            $expense->participants()->sync(array_map(fn ($n) => $this->members[$n]->id, $split));
        }

        return $expense;
    }

    private function url(string $path = ''): string
    {
        return "/api/groups/{$this->group->slug}{$path}";
    }

    private function balances(): array
    {
        return $this->getJson($this->url('/balances'))->assertOk()->json();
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
        $share = array_column($b['members'], 'share', 'name');

        $this->assertEquals(3.34, $share['Ana']);
        $this->assertEquals(3.33, $share['Ben']);
        $this->assertEquals(3.33, $share['Cy']);
        $this->assertEqualsWithDelta(10.00, array_sum($share), 0.0001);
        $this->assertEqualsWithDelta(0, array_sum(array_column($b['members'], 'net')), 0.0001);
    }

    public function test_expense_is_split_only_between_its_participants(): void
    {
        $this->addMembers('Ana', 'Ben', 'Cy');
        $this->addExpense('Ana', 100, split: ['Ana', 'Ben']);

        $b = $this->balances();

        $this->assertEquals(50, $this->netOf($b, 'Ana'));
        $this->assertEquals(-50, $this->netOf($b, 'Ben'));
        $this->assertEquals(0, $this->netOf($b, 'Cy'));
    }

    public function test_adding_a_member_later_does_not_change_past_expenses(): void
    {
        $this->addMembers('Ana', 'Ben');
        $this->addExpense('Ana', 100);
        $before = $this->balances();

        $this->postJson($this->url('/members'), ['name' => 'Latecomer'])->assertCreated();
        $after = $this->balances();

        $this->assertEquals(50, $this->netOf($after, 'Ana'));
        $this->assertEquals(-50, $this->netOf($after, 'Ben'));
        $this->assertEquals(0, $this->netOf($after, 'Latecomer'));
        $this->assertEquals($before['settlements'], $after['settlements']);
    }

    public function test_new_expense_via_api_defaults_to_everyone_or_given_participants(): void
    {
        $this->addMembers('Ana', 'Ben', 'Cy');
        $base = ['description' => 'Tacos', 'amount' => 60, 'category' => 'food', 'spent_on' => '2026-11-01'];

        $this->postJson($this->url('/expenses'), $base + ['paid_by_member_id' => $this->members['Ana']->id])
            ->assertCreated()
            ->assertJsonCount(3, 'data.participant_ids');

        $this->postJson($this->url('/expenses'), $base + [
            'paid_by_member_id' => $this->members['Ana']->id,
            'participant_ids' => [$this->members['Ben']->id],
        ])->assertCreated()->assertJsonPath('data.participant_ids', [$this->members['Ben']->id]);

        // Ana paid 120: 20 for herself + 100 the others owe. Ben owes 20 + 60, Cy owes 20.
        $b = $this->balances();
        $this->assertEquals(100, $this->netOf($b, 'Ana'));
        $this->assertEquals(-80, $this->netOf($b, 'Ben'));
        $this->assertEquals(-20, $this->netOf($b, 'Cy'));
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

        $this->getJson($this->url('/stats/categories'))
            ->assertOk()
            ->assertJsonPath('total', 82.5)
            ->assertJsonPath('categories.0.category', 'food')
            ->assertJsonPath('categories.0.total', 52.5)
            ->assertJsonPath('categories.1.category', 'transport')
            ->assertJsonPath('categories.1.total', 30);
    }

    public function test_cannot_delete_member_who_is_part_of_an_expense(): void
    {
        $this->addMembers('Ana', 'Ben', 'Cy');
        $this->addExpense('Ana', 10, split: ['Ana', 'Ben']);

        $this->deleteJson($this->url("/members/{$this->members['Ana']->id}"))->assertStatus(409);
        $this->deleteJson($this->url("/members/{$this->members['Ben']->id}"))->assertStatus(409);
        $this->deleteJson($this->url("/members/{$this->members['Cy']->id}"))->assertNoContent();
    }

    public function test_expense_payer_and_participants_must_belong_to_group(): void
    {
        $this->addMembers('Ana');
        $outsider = Member::factory()->create();
        $base = ['description' => 'Lunch', 'amount' => 20, 'category' => 'food', 'spent_on' => '2026-10-01'];

        $this->postJson($this->url('/expenses'), $base + ['paid_by_member_id' => $outsider->id])
            ->assertUnprocessable()->assertJsonValidationErrors('paid_by_member_id');

        $this->postJson($this->url('/expenses'), $base + [
            'paid_by_member_id' => $this->members['Ana']->id,
            'participant_ids' => [$outsider->id],
        ])->assertUnprocessable()->assertJsonValidationErrors('participant_ids.0');
    }
}
