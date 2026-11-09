<?php

namespace App\Http\Requests;

use App\Enums\Category;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ExpenseRequest extends FormRequest
{
    public function rules(): array
    {
        $groupId = $this->route('group')->id;
        $inGroup = Rule::exists('members', 'id')->where('group_id', $groupId);
        $required = $this->isMethod('PATCH') ? 'sometimes' : 'required';

        return [
            'description' => [$required, 'string', 'max:255'],
            'amount' => [$required, 'numeric', 'min:0.01', 'max:10000000', 'decimal:0,2'],
            'category' => [$required, Rule::enum(Category::class)],
            'paid_by_member_id' => [$required, 'integer', $inGroup],
            'spent_on' => [$required, 'date'],
            // Who the expense is split between. Leave out to split between everyone.
            'participant_ids' => ['sometimes', 'array', 'min:1'],
            'participant_ids.*' => ['integer', 'distinct', $inGroup],
        ];
    }

    public function messages(): array
    {
        return [
            'paid_by_member_id.exists' => 'The payer must be a member of this group.',
            'participant_ids.min' => 'Pick at least one person to split with.',
            'participant_ids.*.exists' => 'Everyone in the split must be a member of this group.',
        ];
    }
}
