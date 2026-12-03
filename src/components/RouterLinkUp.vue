<script setup lang="ts">
const router = useRouter()
const route = useRoute()
function back() {
	const currentPath = route.fullPath
	const previousPath = router.options.history.state.back
	if (previousPath != null && currentPath !== previousPath) {
		router.back()
	} else {
		router.push("/action-popup")
	}
}
</script>

<template>
	<button
		class="btn btn-square h-10 w-12 rounded-xl"
		aria-label="Back"
		@click="back"
	>
		<i-mdi-arrow-left class="h-6 w-6" />
	</button>
</template>

<style scoped></style>
