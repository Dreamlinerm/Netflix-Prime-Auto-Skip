<template>
	<!-- the picker takes back the object it emits, but its types only allow plain colors -->
	<Sketch
		:model-value="color as unknown as string"
		@update:model-value="color = $event"
	></Sketch>
</template>

<script lang="ts">
import { Sketch } from "@ckpack/vue-color"
export default {
	components: {
		Sketch,
	},
	props: {
		modelValue: {
			type: String,
			default: "#000",
		},
	},
	emits: ["update:modelValue"],
	data() {
		return {
			color: "#000" as string | { hex8: string },
		}
	},
	watch: {
		color() {
			this.$emit("update:modelValue", typeof this.color === "string" ? this.modelValue : this.color.hex8)
		},
	},
	mounted() {
		this.color = this.modelValue
	},
}
</script>

<style scoped></style>
