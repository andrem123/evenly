<?php

namespace App\Http\Controllers;

use App\Http\Requests\ExpenseRequest;
use App\Http\Resources\ExpenseResource;
use App\Models\Expense;
use App\Models\Group;
use App\Support\Money;

class ExpenseController extends Controller
{
    public function index(Group $group)
    {
        return ExpenseResource::collection(
            $group->expenses()->with('paidBy')->latest('spent_on')->latest('id')->get()
        );
    }

    public function store(ExpenseRequest $request, Group $group)
    {
        $expense = $group->expenses()->create($this->attributes($request));

        return (new ExpenseResource($expense->load('paidBy')))->response()->setStatusCode(201);
    }

    public function show(Expense $expense)
    {
        return new ExpenseResource($expense->load('paidBy'));
    }

    public function update(ExpenseRequest $request, Expense $expense)
    {
        $expense->update($this->attributes($request));

        return new ExpenseResource($expense->load('paidBy'));
    }

    public function destroy(Expense $expense)
    {
        $expense->delete();

        return response()->noContent();
    }

    private function attributes(ExpenseRequest $request): array
    {
        $data = $request->validated();

        if (array_key_exists('amount', $data)) {
            $data['amount_cents'] = Money::toCents($data['amount']);
            unset($data['amount']);
        }

        return $data;
    }
}
