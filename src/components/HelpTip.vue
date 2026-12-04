<script setup lang="ts">
defineProps<{ text: string }>()

// only rendered while open and shifted into the window, otherwise it causes a horizontal scrollbar
const MAX_WIDTH = 224 // max-w-56
const MARGIN = 8
const tip = ref<HTMLElement | null>(null)
const open = ref(false)
const left = ref(-MARGIN)
function show() {
	const iconLeft = tip.value?.getBoundingClientRect().left ?? 0
	const maxLeft = document.documentElement.clientWidth - MARGIN - MAX_WIDTH - iconLeft
	left.value = Math.min(-MARGIN, maxLeft)
	open.value = true
}
function hide() {
	open.value = false
}
// lets the label next to the icon open the tooltip as well
defineExpose({ show, hide })
</script>

<template>
	<span
		ref="tip"
		class="tooltip help-tip"
		:class="{ 'tooltip-open': open }"
		tabindex="0"
		:aria-label="text"
		@mouseenter="show"
		@mouseleave="hide"
		@focus="show"
		@blur="hide"
	>
		<i-mdi-help-circle-outline class="h-4 w-4" />
		<span
			v-if="open"
			class="tooltip-content help-tip-content"
			:style="{ transform: 'unset', inset: `auto auto var(--tt-off) ${left}px` }"
		>
			{{ text }}
		</span>
	</span>
</template>

<style scoped>
@reference "@/assets/base.css";

.help-tip {
	--tt-bg: var(--color-base-content);
	@apply inline-flex shrink-0 cursor-pointer rounded-full text-base-content/45 hover:text-base-content focus-visible:text-base-content;
}
.help-tip-content {
	@apply w-max max-w-56 rounded-lg bg-base-content text-base-100 px-3 py-2 text-left text-xs leading-relaxed font-normal whitespace-normal;
}
</style>
