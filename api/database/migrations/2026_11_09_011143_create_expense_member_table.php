<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Who each expense is split between.
        Schema::create('expense_member', function (Blueprint $table) {
            $table->foreignId('expense_id')->constrained()->cascadeOnDelete();
            $table->foreignId('member_id')->constrained()->restrictOnDelete();
            $table->primary(['expense_id', 'member_id']);
        });

        // Existing expenses were split between everyone in the group: freeze that.
        DB::table('expenses')->orderBy('id')->each(function ($expense) {
            $memberIds = DB::table('members')->where('group_id', $expense->group_id)->pluck('id');
            DB::table('expense_member')->insert(
                $memberIds->map(fn ($id) => ['expense_id' => $expense->id, 'member_id' => $id])->all()
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expense_member');
    }
};
