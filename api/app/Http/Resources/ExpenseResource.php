<?php

namespace App\Http\Resources;

use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ExpenseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'description' => $this->description,
            'amount' => Money::fromCents($this->amount_cents),
            'category' => $this->category,
            'paid_by_member_id' => $this->paid_by_member_id,
            'paid_by' => new MemberResource($this->whenLoaded('paidBy')),
            'participant_ids' => $this->whenLoaded('participants', fn () => $this->participants->pluck('id')),
            'spent_on' => $this->spent_on->toDateString(),
        ];
    }
}
