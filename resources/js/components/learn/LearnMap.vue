<script setup lang="ts">
import { computed } from 'vue';
import { unitPortrait } from '@/lib/cardArt';
import {
    MARKERS,
    TABLE,
    TABLES,
    TERRAIN,
    UNIT_KEYS,
    UNITS,
    WHOLE_TABLE,
    ZONE,
} from '@/lib/learn/scene';
import type { Overlay, Point, UnitKey, View } from '@/lib/learn/scene';
import type { Moment } from '@/lib/learn/steps';

/**
 * The example table from above, in inches. Units slide to their next place and the camera moves
 * with the story. SVG y grows downwards, so every y is flipped once, here.
 */
const props = defineProps<{
    moment: Moment;
    view?: View;
    overlays?: Overlay[];
    focus?: UnitKey[];
    /** Name of the Terran table edge. */
    ownEdge: string;
}>();

const camera = computed(() => props.view ?? WHOLE_TABLE);
const flip = (y: number): number => TABLE - y;

const cameraStyle = computed(() => {
    const { x, y, size } = camera.value;

    return {
        transform: `scale(${100 / size}) translate(${size / 2 - x}px, ${size / 2 - flip(y)}px)`,
    };
});

/** Text and lines keep the same size on screen, however close the camera is. */
const unit = computed(() => camera.value.size / 100);

/** Where a unit waits off the table before it arrives. */
const reserve = (key: UnitKey): number =>
    UNITS[key].side === 'you' ? -3 : TABLE + 3;

type Anchor = 'start' | 'middle' | 'end';

/** Where a unit's name goes: outside the group, on the side where it is least likely to cover another unit. */
function nameTag(key: UnitKey, spots: Point[]) {
    const { base, side } = UNITS[key];
    const middle = spots.reduce((sum, [x]) => sum + x, 0) / spots.length;
    const low = spots.reduce((a, b) => (b[1] < a[1] ? b : a));
    const high = Math.max(...spots.map(([, y]) => y));
    const under = flip(low[1]) + base + 4 * unit.value;

    if (key === 'marauders') {
        return {
            x: low[0] + base + 1.2 * unit.value,
            y: flip(low[1]) + base * 0.9,
            anchor: 'start' as Anchor,
        };
    }

    if (key === 'medics' && low[0] < 16) {
        return {
            x: Math.min(...spots.map(([x]) => x)) - base - 1.2 * unit.value,
            y: flip(low[1]),
            anchor: 'end' as Anchor,
        };
    }

    // The enemy's name goes above, unless that is off the table.
    const above = side === 'opponent' && high + base < TABLE - 3;

    return {
        x: middle,
        y: above ? flip(high) - base - 1.8 * unit.value : under,
        anchor: 'middle' as Anchor,
    };
}

const units = computed(() =>
    UNIT_KEYS.map((key) => {
        const spots: Point[] | undefined = (
            TABLES[props.moment.table] as Partial<Record<UnitKey, Point[]>>
        )[key];
        const home: Point = [
            key === 'zerglings' ? 10 : key === 'medics' ? 14 : 20,
            reserve(key),
        ];
        const { base, models, slug, side, name } = UNITS[key];

        return {
            key,
            slug,
            side,
            name,
            base,
            here: spots !== undefined,
            faded: props.focus !== undefined && !props.focus.includes(key),
            models: Array.from({ length: models }, (_, i) => {
                const [x, y] = spots?.[i] ?? spots?.at(-1) ?? home;

                return {
                    here: spots?.[i] !== undefined,
                    style: { transform: `translate(${x}px, ${flip(y)}px)` },
                };
            }),
            damage: props.moment.damage?.[key] ?? 0,
            tag: spots ? nameTag(key, spots) : null,
        };
    }),
);

type Label = { x: number; y: number; text: string; anchor: Anchor };

const circles = computed(() =>
    (props.overlays ?? []).flatMap((o) =>
        o.kind === 'circle'
            ? [
                  {
                      tone: o.tone ?? 'info',
                      x: o.at[0],
                      y: flip(o.at[1]),
                      r: o.r,
                  },
              ]
            : [],
    ),
);
const lines = computed(() =>
    (props.overlays ?? []).flatMap((o) =>
        o.kind === 'line'
            ? [
                  {
                      tone: o.tone ?? 'info',
                      x1: o.from[0],
                      y1: flip(o.from[1]),
                      x2: o.to[0],
                      y2: flip(o.to[1]),
                  },
              ]
            : [],
    ),
);
const leaders = computed(() =>
    (props.overlays ?? []).flatMap((o) => {
        if (o.kind !== 'leader') {
            return [];
        }

        const spots = (
            TABLES[props.moment.table] as Partial<Record<UnitKey, Point[]>>
        )[o.unit];
        const at = spots?.[o.model];

        return at
            ? [{ x: at[0], y: flip(at[1]), r: UNITS[o.unit].base * 1.18 }]
            : [];
    }),
);
const labels = computed<Label[]>(() =>
    (props.overlays ?? []).flatMap((o) => {
        if (o.kind === 'leader' || !o.label) {
            return [];
        }

        return o.kind === 'circle'
            ? [
                  {
                      x: o.at[0],
                      y: flip(o.at[1]) - o.r - 2 * unit.value,
                      text: o.label,
                      anchor: 'middle',
                  },
              ]
            : [
                  {
                      x:
                          (o.from[0] + o.to[0]) / 2 +
                          (o.labelSide === 'left'
                              ? -2 * unit.value
                              : o.labelSide
                                ? 2 * unit.value
                                : 0),
                      y: flip((o.from[1] + o.to[1]) / 2),
                      text: o.label,
                      anchor:
                          o.labelSide === 'left'
                              ? 'end'
                              : o.labelSide
                                ? 'start'
                                : 'middle',
                  },
              ];
    }),
);

const summary = computed(() => {
    const present = units.value.filter((item) => item.here);

    return present.length
        ? `The table from above, with ${present
              .map(
                  (item) =>
                      `${item.name}${item.damage ? ` (${item.damage} damage)` : ''}`,
              )
              .join(', ')}`
        : 'The table from above, still empty';
});
</script>

<template>
    <svg class="lt-map" viewBox="0 0 100 100" role="img" :aria-label="summary">
        <defs>
            <pattern
                id="lt-grid"
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
            >
                <path d="M6 0H0V6" class="lt-gridline" />
            </pattern>
            <clipPath id="lt-disc"><circle r="0.86" /></clipPath>
        </defs>

        <g class="lt-camera" :style="cameraStyle">
            <rect :width="TABLE" :height="TABLE" class="lt-table" />
            <rect :width="TABLE" :height="TABLE" fill="url(#lt-grid)" />
            <rect :width="TABLE" :height="ZONE" class="lt-zone opponent" />
            <rect
                :y="TABLE - ZONE"
                :width="TABLE"
                :height="ZONE"
                class="lt-zone you"
            />
            <path
                :d="`M0 0H${TABLE}`"
                class="lt-edge opponent"
                :stroke-width="unit"
            />
            <path
                :d="`M0 ${TABLE}H${TABLE}`"
                class="lt-edge you"
                :stroke-width="unit"
            />

            <rect
                v-for="(piece, i) in TERRAIN"
                :key="i"
                :x="piece.x"
                :y="flip(piece.y + piece.h)"
                :width="piece.w"
                :height="piece.h"
                :class="['lt-terrain', piece.kind]"
            />

            <g v-for="marker in MARKERS" :key="marker.number">
                <circle
                    :cx="marker.at[0]"
                    :cy="flip(marker.at[1])"
                    r="0.95"
                    class="lt-marker"
                    :stroke="marker.colour"
                />
                <text
                    text-anchor="middle"
                    :x="marker.at[0]"
                    :y="flip(marker.at[1]) + 0.42"
                    font-size="1.2"
                    :fill="marker.colour"
                >
                    {{ marker.number }}
                </text>
            </g>

            <circle
                v-for="(circle, i) in circles"
                :key="`c${i}`"
                :cx="circle.x"
                :cy="circle.y"
                :r="circle.r"
                :class="['lt-circle', circle.tone]"
                :stroke-width="unit * 0.5"
            />

            <g
                v-for="item in units"
                :key="item.key"
                :class="['lt-unit', item.side, { faded: item.faded }]"
            >
                <g
                    v-for="(model, i) in item.models"
                    :key="i"
                    class="lt-model"
                    :class="{ gone: !model.here }"
                    :style="model.style"
                >
                    <g :transform="`scale(${item.base})`">
                        <circle r="1" class="lt-base" />
                        <image
                            :href="unitPortrait(item.slug)"
                            x="-0.95"
                            y="-1"
                            width="1.9"
                            height="2.46"
                            preserveAspectRatio="xMidYMin slice"
                            clip-path="url(#lt-disc)"
                        />
                    </g>
                </g>
            </g>

            <line
                v-for="(line, i) in lines"
                :key="`l${i}`"
                :x1="line.x1"
                :y1="line.y1"
                :x2="line.x2"
                :y2="line.y2"
                :class="['lt-line', line.tone]"
                :stroke-width="unit * 0.7"
                :stroke-dasharray="`${unit * 2} ${unit * 1.2}`"
            />
            <circle
                v-for="(leader, i) in leaders"
                :key="`r${i}`"
                :cx="leader.x"
                :cy="leader.y"
                :r="leader.r"
                class="lt-leader"
                :stroke-width="unit * 0.9"
            />

            <template v-for="item in units" :key="`t${item.key}`">
                <text
                    v-if="item.tag"
                    :x="item.tag.x"
                    :y="item.tag.y"
                    :text-anchor="item.tag.anchor"
                    :font-size="unit * 3.6"
                    :stroke-width="unit * 0.9"
                    :class="['lt-tag', item.side, { faded: item.faded }]"
                >
                    {{ item.name
                    }}<tspan v-if="item.damage" class="lt-damage">
                        · {{ item.damage }} damage</tspan
                    >
                </text>
            </template>
            <text
                v-for="(label, i) in labels"
                :key="`n${i}`"
                :x="label.x"
                :y="label.y"
                :text-anchor="label.anchor"
                :font-size="unit * 3.8"
                :stroke-width="unit * 1.1"
                class="lt-label"
            >
                {{ label.text }}
            </text>
            <template v-if="moment.table === 'empty'">
                <text
                    x="18"
                    y="3.7"
                    font-size="1.5"
                    text-anchor="middle"
                    class="lt-tag opponent"
                >
                    Zerg edge
                </text>
                <text
                    x="18"
                    y="33.3"
                    font-size="1.5"
                    text-anchor="middle"
                    class="lt-tag you"
                >
                    {{ ownEdge }}
                </text>
            </template>
        </g>
    </svg>
</template>
