<template>
	<label class="switch">
		<input
			:checked="props.modelValue"
			type="checkbox"
			role="switch"
			:aria-label="props.label"
			@input="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
		/>
		<span class="slider"></span>
	</label>
</template>

<script setup lang="ts">
// components emits value
const props = defineProps(["modelValue", "label"])
const emit = defineEmits(["update:modelValue"])
</script>

<style scoped>
.switch {
	position: relative;
	display: inline-block;
	width: 44px;
	height: 24px;
	flex-shrink: 0;
}
.switch input {
	position: absolute;
	opacity: 0;
	width: 100%;
	height: 100%;
	cursor: pointer;
}
.slider {
	position: absolute;
	inset: 0;
	cursor: pointer;
	border-radius: 24px;
	background-color: color-mix(in oklab, var(--color-base-content) 28%, transparent);
	transition: background-color 0.2s;
}
.slider:before {
	content: "";
	position: absolute;
	width: 18px;
	height: 18px;
	left: 3px;
	top: 3px;
	border-radius: 50%;
	background-color: white;
	box-shadow: 0 1px 2px rgb(0 0 0 / 0.35);
	transition: transform 0.2s;
}
.switch:hover .slider {
	filter: brightness(1.12);
}
input:checked + .slider {
	background-color: #12923a;
}
input:checked + .slider:before {
	transform: translateX(20px);
}
input:focus-visible + .slider {
	outline: 2px solid var(--color-secondary);
	outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
	.slider,
	.slider:before {
		transition: none;
	}
}
</style>
