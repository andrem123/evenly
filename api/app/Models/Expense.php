<?php

namespace App\Models;

use App\Enums\Category;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Expense extends Model
{
    /** @use HasFactory<\Database\Factories\ExpenseFactory> */
    use HasFactory;

    protected $fillable = ['description', 'amount_cents', 'category', 'paid_by_member_id', 'spent_on'];

    protected function casts(): array
    {
        return [
            'amount_cents' => 'integer',
            'category' => Category::class,
            'spent_on' => 'date',
        ];
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function paidBy(): BelongsTo
    {
        return $this->belongsTo(Member::class, 'paid_by_member_id');
    }

    /** The members this expense is split between. */
    public function participants(): BelongsToMany
    {
        return $this->belongsToMany(Member::class)->orderBy('members.id');
    }
}
