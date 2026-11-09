<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('groups', function (Blueprint $table) {
            $table->string('slug', 32)->nullable()->after('id');
        });

        // Give existing groups a private link before making the column required.
        DB::table('groups')->whereNull('slug')->orderBy('id')->each(function ($group) {
            DB::table('groups')->where('id', $group->id)->update(['slug' => Str::lower(Str::random(10))]);
        });

        Schema::table('groups', function (Blueprint $table) {
            $table->string('slug', 32)->nullable(false)->unique()->change();
            $table->string('currency', 3)->default('MXN')->change();
        });
    }

    public function down(): void
    {
        Schema::table('groups', function (Blueprint $table) {
            $table->dropUnique(['slug']);
            $table->dropColumn('slug');
            $table->string('currency', 3)->default('EUR')->change();
        });
    }
};
