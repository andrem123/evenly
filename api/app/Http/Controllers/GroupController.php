<?php

namespace App\Http\Controllers;

use App\Http\Resources\GroupResource;
use App\Models\Group;
use Illuminate\Http\Request;

class GroupController extends Controller
{
    public function index()
    {
        return GroupResource::collection(Group::withCount('members')->orderBy('name')->get());
    }

    public function store(Request $request)
    {
        $group = Group::create($this->validated($request));

        return (new GroupResource($group->load('members')))->response()->setStatusCode(201);
    }

    public function show(Group $group)
    {
        return new GroupResource($group->load('members'));
    }

    public function update(Request $request, Group $group)
    {
        $group->update($this->validated($request, partial: true));

        return new GroupResource($group->load('members'));
    }

    public function destroy(Group $group)
    {
        $group->delete();

        return response()->noContent();
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'name' => [$required, 'string', 'max:100'],
            'currency' => ['sometimes', 'string', 'size:3', 'alpha'],
        ]);
    }
}
