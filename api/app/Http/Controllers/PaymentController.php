<?php

namespace App\Http\Controllers;

use App\Http\Requests\PaymentRequest;
use App\Http\Resources\PaymentResource;
use App\Models\Group;
use App\Models\Payment;
use App\Support\Money;

/** Payments record money one member sent another to settle up. */
class PaymentController extends Controller
{
    public function index(Group $group)
    {
        return PaymentResource::collection(
            $group->payments()->with(['from', 'to'])->latest('paid_on')->latest('id')->get()
        );
    }

    public function store(PaymentRequest $request, Group $group)
    {
        $payment = $group->payments()->create([
            'from_member_id' => $request->validated('from_member_id'),
            'to_member_id' => $request->validated('to_member_id'),
            'amount_cents' => Money::toCents($request->validated('amount')),
            'paid_on' => $request->validated('paid_on') ?? now()->toDateString(),
        ]);

        return (new PaymentResource($payment->load(['from', 'to'])))->response()->setStatusCode(201);
    }

    public function destroy(Group $group, Payment $payment)
    {
        $payment->delete();

        return response()->noContent();
    }
}
