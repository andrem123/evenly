<?php

namespace App\Support;

/** Money is stored as integer cents and exposed as decimal amounts (12.50). */
class Money
{
    public static function toCents(float|int|string $amount): int
    {
        return (int) round(((float) $amount) * 100);
    }

    public static function fromCents(int $cents): float
    {
        return round($cents / 100, 2);
    }
}
