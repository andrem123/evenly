<?php

namespace App\Http\Requests;

use App\Enums\Category;
use App\Models\Group;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ExpenseRequest extends FormRequest
{
    public function rules(): array
    {
        // Creating: /groups/{group}/expenses. Updating: /expenses/{expense}.
        $group = $this->route('group') ?? $this->route('expense')->group;
        $required = $this->isMethod('PATCH') ? 'sometimes' : 'required';

        return [
            'description' => [$required, 'string', 'max:255'],
            'amount' => [$required, 'numeric', 'min:0.01', 'max:1000000', 'decimal:0,2'],
            'category' => [$required, Rule::enum(Category::class)],
            'paid_by_member_id' => [
                $required,
                'integer',
                Rule::exists('members', 'id')->where('group_id', $group instanceof Group ? $group->id : $group),
            ],
            'spent_on' => [$required, 'date'],
        ];
    }

    public function messages(): array
    {
        return ['paid_by_member_id.exists' => 'The payer must be a member of this group.'];
    }
}
