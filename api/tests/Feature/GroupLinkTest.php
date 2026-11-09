<?php

namespace Tests\Feature;

use App\Models\Expense;
use App\Models\Group;
use App\Models\Member;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GroupLinkTest extends TestCase
{
    use RefreshDatabase;

    public function test_creating_a_group_with_members_returns_a_private_slug(): void
    {
        $response = $this->postJson('/api/groups', ['name' => 'Flat 3B', 'members' => ['Ana', 'Ben']])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Flat 3B')
            ->assertJsonPath('data.currency', 'MXN')
            ->assertJsonCount(2, 'data.members');

        $slug = $response->json('data.slug');
        $this->assertMatchesRegularExpression('/^[a-z0-9]{10}$/', $slug);
        $this->getJson("/api/groups/{$slug}")->assertOk()->assertJsonPath('data.name', 'Flat 3B');
    }

    public function test_group_needs_at_least_one_member(): void
    {
        $this->postJson('/api/groups', ['name' => 'Empty', 'members' => []])
            ->assertUnprocessable()->assertJsonValidationErrors('members');
    }

    public function test_there_is_no_public_list_of_groups(): void
    {
        Group::factory()->create();

        $this->getJson('/api/groups')->assertStatus(405);
    }

    public function test_groups_are_not_reachable_by_numeric_id_or_unknown_slug(): void
    {
        $group = Group::factory()->create();

        $this->getJson("/api/groups/{$group->id}")->assertNotFound();
        $this->getJson('/api/groups/nope123456')->assertNotFound();
    }

    public function test_expense_of_another_group_is_not_reachable(): void
    {
        $mine = Group::factory()->create();
        $theirs = Group::factory()->create();
        $payer = Member::factory()->for($theirs)->create();
        $expense = Expense::factory()->for($theirs)->create(['paid_by_member_id' => $payer->id]);

        $this->getJson("/api/groups/{$mine->slug}/expenses/{$expense->id}")->assertNotFound();
        $this->deleteJson("/api/groups/{$mine->slug}/expenses/{$expense->id}")->assertNotFound();
        $this->assertDatabaseHas('expenses', ['id' => $expense->id]);
    }
}
