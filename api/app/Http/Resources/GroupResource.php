<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GroupResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'slug' => $this->slug,
            'name' => $this->name,
            'currency' => $this->currency,
            'members' => MemberResource::collection($this->whenLoaded('members')),
            'created_at' => $this->created_at,
        ];
    }
}
