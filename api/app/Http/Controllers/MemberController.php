<?php

namespace App\Http\Controllers;

use App\Http\Resources\MemberResource;
use App\Models\Group;
use App\Models\Member;
use Illuminate\Http\Request;

class MemberController extends Controller
{
    public function index(Group $group)
    {
        return MemberResource::collection($group->members);
    }

    public function store(Request $request, Group $group)
    {
        $member = $group->members()->create($request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]));

        return (new MemberResource($member))->response()->setStatusCode(201);
    }

    public function show(Member $member)
    {
        return new MemberResource($member);
    }

    public function update(Request $request, Member $member)
    {
        $member->update($request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]));

        return new MemberResource($member);
    }

    public function destroy(Member $member)
    {
        if ($member->expensesPaid()->exists()) {
            return response()->json([
                'message' => "{$member->name} has paid for expenses. Delete or reassign those first.",
            ], 409);
        }

        $member->delete();

        return response()->noContent();
    }
}
