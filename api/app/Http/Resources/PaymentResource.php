<?php

namespace App\Http\Resources;

use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'from_member_id' => $this->from_member_id,
            'to_member_id' => $this->to_member_id,
            'from' => new MemberResource($this->whenLoaded('from')),
            'to' => new MemberResource($this->whenLoaded('to')),
            'amount' => Money::fromCents($this->amount_cents),
            'paid_on' => $this->paid_on->toDateString(),
        ];
    }
}
