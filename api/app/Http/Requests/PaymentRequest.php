<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PaymentRequest extends FormRequest
{
    public function rules(): array
    {
        $inGroup = Rule::exists('members', 'id')->where('group_id', $this->route('group')->id);

        return [
            'from_member_id' => ['required', 'integer', $inGroup],
            'to_member_id' => ['required', 'integer', 'different:from_member_id', $inGroup],
            'amount' => ['required', 'numeric', 'min:0.01', 'max:10000000', 'decimal:0,2'],
            'paid_on' => ['sometimes', 'date'],
        ];
    }

    public function messages(): array
    {
        return [
            'from_member_id.exists' => 'The payer must be a member of this group.',
            'to_member_id.exists' => 'The recipient must be a member of this group.',
            'to_member_id.different' => 'Someone can’t pay themselves.',
        ];
    }
}
