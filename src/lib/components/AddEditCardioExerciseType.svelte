<script lang="ts">
  import Input from '$lib/components/ui/input/input.svelte';
  import Label from '$lib/components/ui/label/label.svelte';

  interface CardioExerciseTypeFormData {
    name: string;
    targetDurationMin: number | null;
  }

  interface Props {
    formData: CardioExerciseTypeFormData;
  }

  let { formData = $bindable() }: Props = $props();
</script>

<div class="flex flex-col gap-4">
  <div class="flex flex-col gap-2">
    <Label for="cardio-exercise-type-name">Name</Label>
    <Input id="cardio-exercise-type-name" placeholder="e.g., Incline Treadmill" bind:value={formData.name} />
  </div>
  <div class="flex flex-col gap-2">
    <Label for="cardio-target-duration">Target Duration (min)</Label>
    <Input
      id="cardio-target-duration"
      type="number"
      min={1}
      placeholder="e.g., 30"
      bind:value={formData.targetDurationMin}
    />
  </div>
</div>
