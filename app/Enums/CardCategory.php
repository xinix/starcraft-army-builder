<?php

namespace App\Enums;

enum CardCategory: string
{
    case Tactical = 'tactical';
    case Creep = 'creep';
    case Virus = 'virus';

    public function label(): string
    {
        return ucfirst($this->value);
    }
}
