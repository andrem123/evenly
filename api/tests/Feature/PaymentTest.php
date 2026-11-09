<?php

namespace Tests\Feature;

use App\Models\Expense;
use App\Models\Group;
use App\Models\Member;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentTest extends TestCase
{
    use RefreshDatabase;

    private Group $group;

    private Member $ana;

    private Member $ben;

    protected function setUp(): void
    {
        parent::setUp();
        $this->group = Group::factory()->create();
        $this->ana = Member::factory()->for($this->group)->create(['name' => 'Ana']);
        $this->ben = Member::factory()->for($this->group)->create(['name' => 'Ben']);

        // Ana paid 100 for both: Ben owes Ana 50.
        Expense::factory()->for($this->group)->create([
            'paid_by_member_id' => $this->ana->id,
            'amount_cents' => 10000,
        ]);
    }

    private function url(string $path): string
    {
        return "/api/groups/{$this->group->slug}{$path}";
    }

    private function pay(Member $from, Member $to, float $amount)
    {
        return $this->postJson($this->url('/payments'), [
            'from_member_id' => $from->id,
            'to_member_id' => $to->id,
            'amount' => $amount,
        ]);
    }

    private function nets(): array
    {
        return array_column($this->getJson($this->url('/balances'))->json('members'), 'net', 'name');
    }

    public function test_partial_payment_moves_both_members_toward_zero(): void
    {
        $this->pay($this->ben, $this->ana, 20)->assertCreated()->assertJsonPath('data.amount', 20);

        $this->assertEquals(['Ana' => 30, 'Ben' => -30], $this->nets());
        $this->getJson($this->url('/balances'))
            ->assertJsonPath('settlements.0.amount', 30)
            ->assertJsonPath('members.1.sent', 20)
            ->assertJsonPath('members.0.received', 20);
    }

    public function test_paying_the_settlement_amount_settles_the_group(): void
    {
        $settlement = $this->getJson($this->url('/balances'))->json('settlements.0');

        $this->postJson($this->url('/payments'), [
            'from_member_id' => $settlement['from']['id'],
            'to_member_id' => $settlement['to']['id'],
            'amount' => $settlement['amount'],
        ])->assertCreated();

        $this->assertEquals(['Ana' => 0, 'Ben' => 0], $this->nets());
        $this->getJson($this->url('/balances'))->assertJsonPath('settlements', []);
    }

    public function test_deleting_a_payment_restores_the_balance(): void
    {
        $id = $this->pay($this->ben, $this->ana, 50)->json('data.id');
        $this->assertEquals(['Ana' => 0, 'Ben' => 0], $this->nets());

        $this->deleteJson($this->url("/payments/{$id}"))->assertNoContent();

        $this->assertEquals(['Ana' => 50, 'Ben' => -50], $this->nets());
    }

    public function test_payments_are_listed_with_names_and_default_to_today(): void
    {
        $this->pay($this->ben, $this->ana, 10)->assertCreated();

        $this->getJson($this->url('/payments'))
            ->assertOk()
            ->assertJsonPath('data.0.from.name', 'Ben')
            ->assertJsonPath('data.0.to.name', 'Ana')
            ->assertJsonPath('data.0.paid_on', now()->toDateString());
    }

    public function test_payment_validation(): void
    {
        $outsider = Member::factory()->create();

        $this->pay($this->ana, $this->ana, 10)->assertUnprocessable()->assertJsonValidationErrors('to_member_id');
        $this->pay($outsider, $this->ana, 10)->assertUnprocessable()->assertJsonValidationErrors('from_member_id');
        $this->pay($this->ben, $this->ana, 0)->assertUnprocessable()->assertJsonValidationErrors('amount');
    }

    public function test_cannot_delete_a_payment_through_another_group(): void
    {
        $id = $this->pay($this->ben, $this->ana, 10)->json('data.id');
        $other = Group::factory()->create();

        $this->deleteJson("/api/groups/{$other->slug}/payments/{$id}")->assertNotFound();
    }
}
