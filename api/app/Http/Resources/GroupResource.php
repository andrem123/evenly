<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GroupResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'currency' => $this->currency,
            'members_count' => $this->whenCounted('members'),
            'members' => MemberResource::collection($this->whenLoaded('members')),
            'created_at' => $this->created_at,
        ];
    }
}
