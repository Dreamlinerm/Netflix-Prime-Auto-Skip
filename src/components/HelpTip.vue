<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
	<span
		class="tooltip help-tip"
		tabindex="0"
		:aria-label="text"
	>
		<i-mdi-help-circle-outline class="h-4 w-4" />
		<span
			class="tooltip-content help-tip-content"
			style="transform: unset; inset: auto auto var(--tt-off) -0.5rem"
		>
			{{ text }}
		</span>
	</span>
</template>

<style scoped>
@reference "@/assets/base.css";

.help-tip {
	--tt-bg: var(--color-base-content);
	@apply inline-flex shrink-0 cursor-help rounded-full text-base-content/45 hover:text-base-content focus-visible:text-base-content;
}
.help-tip-content {
	@apply w-max max-w-56 rounded-lg bg-base-content text-base-100 px-3 py-2 text-left text-xs leading-relaxed font-normal whitespace-normal;
}
</style>
