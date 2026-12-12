<?php

namespace App\Enums;

enum EngagementScale: string
{
    case Skirmish = 'skirmish';
    case Standard = 'standard';

    public function label(): string
    {
        return ucfirst($this->value);
    }

    public function mineralLimit(): int
    {
        return match ($this) {
            self::Skirmish => 1000,
            self::Standard => 2000,
        };
    }

    /**
     * Vespene gas is 10% of the mineral limit (rulebook 9.1.1).
     */
    public function gasLimit(): int
    {
        return intdiv($this->mineralLimit(), 10);
    }

    /**
     * Battlefield size in inches: [width, depth].
     *
     * @return array{int, int}
     */
    public function battlefield(): array
    {
        return match ($this) {
            self::Skirmish => [36, 36],
            self::Standard => [54, 36],
        };
    }
}
