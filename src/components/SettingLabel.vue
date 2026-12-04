<script setup lang="ts">
import HelpTip from "@/components/HelpTip.vue"
const props = defineProps<{ title: string; help?: string }>()
// the translations end with a colon, which is not needed next to a control
const label = computed(() => props.title.replace(/\s*[:：]\s*$/, ""))
const tip = ref<InstanceType<typeof HelpTip> | null>(null)
</script>

<template>
	<div class="flex min-w-0 items-center gap-1.5">
		<span
			class="text-sm leading-snug font-medium"
			:class="{ 'cursor-pointer': help }"
			@mouseenter="tip?.show()"
			@mouseleave="tip?.hide()"
		>
			{{ label }}
		</span>
		<HelpTip
			v-if="help"
			ref="tip"
			:text="help"
		/>
	</div>
</template>
