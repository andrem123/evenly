<?php

namespace App\Http\Controllers;

use App\Http\Requests\ExpenseRequest;
use App\Http\Resources\ExpenseResource;
use App\Models\Expense;
use App\Models\Group;
use App\Support\Money;
use Illuminate\Support\Facades\DB;

class ExpenseController extends Controller
{
    private const RELATIONS = ['paidBy', 'participants:id'];

    public function index(Group $group)
    {
        return ExpenseResource::collection(
            $group->expenses()->with(self::RELATIONS)->latest('spent_on')->latest('id')->get()
        );
    }

    public function store(ExpenseRequest $request, Group $group)
    {
        $expense = DB::transaction(function () use ($request, $group) {
            $expense = $group->expenses()->create($this->attributes($request));
            // Freeze who this expense is split between (default: everyone in the group right now).
            $expense->participants()->sync(
                $request->validated('participant_ids') ?? $group->members()->pluck('id')->all()
            );

            return $expense;
        });

        return (new ExpenseResource($expense->load(self::RELATIONS)))->response()->setStatusCode(201);
    }

    public function show(Group $group, Expense $expense)
    {
        return new ExpenseResource($expense->load(self::RELATIONS));
    }

    public function update(ExpenseRequest $request, Group $group, Expense $expense)
    {
        DB::transaction(function () use ($request, $expense) {
            $expense->update($this->attributes($request));
            if ($request->has('participant_ids')) {
                $expense->participants()->sync($request->validated('participant_ids'));
            }
        });

        return new ExpenseResource($expense->load(self::RELATIONS));
    }

    public function destroy(Group $group, Expense $expense)
    {
        $expense->delete();

        return response()->noContent();
    }

    private function attributes(ExpenseRequest $request): array
    {
        $data = collect($request->validated())->except('participant_ids')->all();

        if (array_key_exists('amount', $data)) {
            $data['amount_cents'] = Money::toCents($data['amount']);
            unset($data['amount']);
        }

        return $data;
    }
}
