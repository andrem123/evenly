<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Member extends Model
{
    /** @use HasFactory<\Database\Factories\MemberFactory> */
    use HasFactory;

    protected $fillable = ['name'];

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    public function expensesPaid(): HasMany
    {
        return $this->hasMany(Expense::class, 'paid_by_member_id');
    }

    public function expensesShared(): BelongsToMany
    {
        return $this->belongsToMany(Expense::class);
    }

    public function paymentsSent(): HasMany
    {
        return $this->hasMany(Payment::class, 'from_member_id');
    }

    public function paymentsReceived(): HasMany
    {
        return $this->hasMany(Payment::class, 'to_member_id');
    }

    /** True if this member appears in any expense or payment (and so can't be removed). */
    public function isInvolved(): bool
    {
        return $this->expensesPaid()->exists()
            || $this->expensesShared()->exists()
            || $this->paymentsSent()->exists()
            || $this->paymentsReceived()->exists();
    }
}
