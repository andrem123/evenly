<?php

namespace App\Enums;

enum Category: string
{
    case Food = 'food';
    case Groceries = 'groceries';
    case Transport = 'transport';
    case Accommodation = 'accommodation';
    case Entertainment = 'entertainment';
    case Utilities = 'utilities';
    case Other = 'other';
}
