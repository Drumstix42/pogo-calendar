<template>
    <span class="pokemon-type-chip" :style="{ backgroundColor: POKEMON_TYPE_COLORS[type] }">{{ type }}</span>
</template>

<script setup lang="ts">
import { POKEMON_TYPE_COLORS } from '@/constants/pokemonTypeColors';
import type { PokemonType } from '@/utils/typeEffectiveness';

interface Props {
    type: PokemonType;
}

defineProps<Props>();
</script>

<style scoped>
.pokemon-type-chip {
    display: inline-block;
    padding: 1px 5px;
    font-size: 0.6rem;
    font-weight: 600;
    line-height: 1.3;
    color: #fff;
    white-space: nowrap;
    border-radius: 999px;
}
</style>
