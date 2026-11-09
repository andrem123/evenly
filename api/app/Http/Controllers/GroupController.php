<?php

namespace App\Http\Controllers;

use App\Http\Resources\GroupResource;
use App\Models\Group;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Groups are private: there's no list endpoint. A group is only reachable
 * through its unguessable slug, which is what the share link contains.
 */
class GroupController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'currency' => ['sometimes', 'string', 'size:3', 'alpha'],
            'members' => ['required', 'array', 'min:1', 'max:20'],
            'members.*' => ['required', 'string', 'max:100', 'distinct'],
        ]);

        $group = DB::transaction(function () use ($data) {
            $group = Group::create([
                'name' => $data['name'],
                'currency' => strtoupper($data['currency'] ?? 'MXN'),
            ]);
            foreach ($data['members'] as $name) {
                $group->members()->create(['name' => trim($name)]);
            }

            return $group;
        });

        return (new GroupResource($group->load('members')))->response()->setStatusCode(201);
    }

    public function show(Group $group)
    {
        return new GroupResource($group->load('members'));
    }

    public function update(Request $request, Group $group)
    {
        $group->update($request->validate([
            'name' => ['sometimes', 'string', 'max:100'],
            'currency' => ['sometimes', 'string', 'size:3', 'alpha'],
        ]));

        return new GroupResource($group->load('members'));
    }

    public function destroy(Group $group)
    {
        $group->delete();

        return response()->noContent();
    }
}
