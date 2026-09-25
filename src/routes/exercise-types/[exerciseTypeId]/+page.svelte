<script lang="ts">
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { getContext } from 'svelte';
  import { Pencil, Plus, Trash2, Dumbbell, HeartPulse } from 'lucide-svelte';
  import { PAGE_CHROME_KEY } from '$lib/context';
  import type { PageChromeModel } from '$lib/models/page-chrome.svelte';
  import { ExerciseTypeDetailModel } from '$lib/models/exercise-type-detail.svelte';
  import { getCardioModel, isCardioExerciseTypeId } from '$lib/models/cardio.svelte';
  import Separator from '$lib/components/ui/separator/separator.svelte';
  import Button from '$lib/components/ui/button/button.svelte';
  import * as Dialog from '$lib/components/ui/dialog/index.js';
  import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
  import * as ButtonGroup from '$lib/components/ui/button-group/index.js';
  import * as Alert from '$lib/components/ui/alert/index.js';
  import * as Empty from '$lib/components/ui/empty/index.js';
  import { Spinner } from '$lib/components/ui/spinner/index.js';
  import Skeleton from '$lib/components/ui/skeleton/skeleton.svelte';
  import ExerciseCard from '$lib/components/ExerciseCard.svelte';
  import AddEditExercise from '$lib/components/AddEditExercise.svelte';
  import AddEditExerciseType from '$lib/components/AddEditExerciseType.svelte';
  import AddEditCardioExerciseType from '$lib/components/AddEditCardioExerciseType.svelte';
  import Input from '$lib/components/ui/input/input.svelte';
  import Label from '$lib/components/ui/label/label.svelte';

  const exerciseTypeId = page.params.exerciseTypeId || '';
  const isCardioRoute = isCardioExerciseTypeId(exerciseTypeId);

  const chrome = getContext<PageChromeModel>(PAGE_CHROME_KEY);

  const model = isCardioRoute ? null : new ExerciseTypeDetailModel(exerciseTypeId);
  const cardioModel = getCardioModel();

  let editDialogOpen = $state(false);

  let editedExerciseType = $state({
    name: '',
    targetRepRangeMin: null as number | null,
    targetRepRangeMax: null as number | null,
    targetRepsInReserve: null as number | null
  });
  let editedCardioExerciseType = $state({
    name: '',
    targetDurationMin: null as number | null
  });

  let addExerciseDialogOpen = $state(false);
  let newExercise = $state({
    name: '',
    machineBrand: null as string | null,
    notes: null as string | null,
    targetRepRangeMin: null as number | null,
    targetRepRangeMax: null as number | null,
    targetRepsInReserve: null as number | null
  });
  let newExerciseGymIds: string[] = $state([]);
  let newCardioExerciseName = $state('');

  let cardioExerciseType = $derived(cardioModel.getExerciseTypeById(exerciseTypeId));

  let breadcrumbItems = $derived(
    isCardioRoute
      ? cardioExerciseType
        ? [{ label: 'Exercise Types', href: '/exercise-types' }, { label: cardioExerciseType.name }]
        : [{ label: 'Exercise Types', href: '/exercise-types' }]
      : model?.exerciseType
        ? [{ label: 'Exercise Types', href: '/exercise-types' }, { label: model.exerciseType.name }]
        : []
  );

  $effect(() => {
    chrome.breadcrumbItems = breadcrumbItems;
  });

  function openEditDialog() {
    if (isCardioRoute) {
      editedCardioExerciseType = {
        name: cardioExerciseType?.name ?? '',
        targetDurationMin: cardioExerciseType?.targetDurationMin ?? null
      };
      editDialogOpen = true;
      return;
    }

    editedExerciseType = {
      name: model?.exerciseType?.name || '',
      targetRepRangeMin: model?.exerciseType?.targetRepRange.min ?? null,
      targetRepRangeMax: model?.exerciseType?.targetRepRange.max ?? null,
      targetRepsInReserve: model?.exerciseType?.targetRepsInReserve ?? null
    };
    editDialogOpen = true;
  }

  function updateExerciseType() {
    if (isCardioRoute) {
      if (
        editedCardioExerciseType.name.trim() === '' ||
        !editedCardioExerciseType.targetDurationMin ||
        editedCardioExerciseType.targetDurationMin <= 0
      ) {
        return;
      }
      cardioModel.updateExerciseType(exerciseTypeId, {
        name: editedCardioExerciseType.name.trim(),
        targetDurationMin: editedCardioExerciseType.targetDurationMin
      });
      editDialogOpen = false;
      return;
    }

    if (!model) return;
    // optimistic update
    void model.updateExerciseType({
      name: editedExerciseType.name,
      targetRepRange: {
        min: editedExerciseType.targetRepRangeMin,
        max: editedExerciseType.targetRepRangeMax
      },
      targetRepsInReserve: editedExerciseType.targetRepsInReserve
    });
    editDialogOpen = false;
  }

  async function deleteExerciseType() {
    if (isCardioRoute) {
      cardioModel.deleteExerciseType(exerciseTypeId);
      await goto(resolve('/exercise-types'));
      return;
    }
    await model?.deleteExerciseType();
    await goto(resolve('/exercise-types'));
  }

  function resetNewExercise() {
    newExercise = {
      name: '',
      machineBrand: null,
      notes: null,
      targetRepRangeMin: null,
      targetRepRangeMax: null,
      targetRepsInReserve: null
    };
    newExerciseGymIds = [];
    newCardioExerciseName = '';
  }

  function toggleNewExerciseGym(gymId: string) {
    if (newExerciseGymIds.includes(gymId)) {
      newExerciseGymIds = newExerciseGymIds.filter((id) => id !== gymId);
    } else {
      newExerciseGymIds = [...newExerciseGymIds, gymId];
    }
  }

  async function createExercise() {
    if (isCardioRoute) {
      if (newCardioExerciseName.trim() === '') return;
      cardioModel.createExercise(exerciseTypeId, { name: newCardioExerciseName.trim() });
      resetNewExercise();
      addExerciseDialogOpen = false;
      return;
    }

    await model?.createExercise({
      exerciseTypeId,
      name: newExercise.name,
      machineBrand: newExercise.machineBrand,
      notes: newExercise.notes,
      targetRepRange: {
        min: newExercise.targetRepRangeMin,
        max: newExercise.targetRepRangeMax
      },
      targetRepsInReserve: newExercise.targetRepsInReserve,
      gymIds: newExerciseGymIds
    });
    resetNewExercise();
    addExerciseDialogOpen = false;
  }
</script>

{#if model?.errorMessage}
  <div class="p-4">
    <Alert.Root variant="destructive">
      <Alert.Title>Error</Alert.Title>
      <Alert.Description>{model?.errorMessage}</Alert.Description>
    </Alert.Root>
  </div>
{/if}

{#if model?.isLoading}
  <div class="flex w-full flex-col gap-4 p-4">
    <Spinner class="mx-auto h-8 w-8" />
    {#each [0, 1, 2] as i (i)}
      <Skeleton class="h-[72px] w-full rounded-xl" />
    {/each}
  </div>
{:else if isCardioRoute ? cardioExerciseType : model?.exerciseType}
  <div class="flex w-full flex-col gap-4 p-4">
    {#if isCardioRoute}
      <div class="flex flex-col gap-1">
        <span class="flex items-center gap-1 text-sm text-muted-foreground">
          <HeartPulse class="size-4" /> Cardio
        </span>
        <span>Target Duration: {cardioExerciseType?.targetDurationMin ?? '-'} min</span>
      </div>
    {:else}
      {#if model?.exerciseType?.targetRepRange.min || model?.exerciseType?.targetRepRange.max}
        <div class="flex flex-col gap-1">
          <span class="text-sm text-muted-foreground">Target Rep Range</span>
          <span>{model?.exerciseType?.targetRepRange.min}–{model?.exerciseType?.targetRepRange.max}</span>
        </div>
      {/if}
      {#if model?.exerciseType?.targetRepsInReserve}
        <div class="flex flex-col gap-1">
          <span class="text-sm text-muted-foreground">Reps in Reserve (RIR)</span>
          <span>{model?.exerciseType?.targetRepsInReserve}</span>
        </div>
      {/if}
    {/if}
  </div>

  <div class="px-4">
    <Separator />
  </div>

  <div class="flex w-full flex-col gap-4 p-4">
    {#if isCardioRoute}
      {#each cardioExerciseType?.exercises ?? [] as exercise (exercise.id)}
        <div class="rounded-xl border bg-card p-4 text-card-foreground shadow">
          <span>{exercise.name}</span>
        </div>
      {:else}
        <Empty.Root>
          <Empty.Media>
            <Dumbbell class="size-10 text-muted-foreground" />
          </Empty.Media>
          <Empty.Header>
            <Empty.Title>No exercises found</Empty.Title>
            <Empty.Description>You haven't added any exercises to this type yet.</Empty.Description>
          </Empty.Header>
        </Empty.Root>
      {/each}
    {:else}
      {#each model?.exerciseType?.exercises ?? [] as exercise (exercise.id)}
        <ExerciseCard {exercise} />
      {:else}
        <Empty.Root>
          <Empty.Media>
            <Dumbbell class="size-10 text-muted-foreground" />
          </Empty.Media>
          <Empty.Header>
            <Empty.Title>No exercises found</Empty.Title>
            <Empty.Description>You haven't added any exercises to this type yet.</Empty.Description>
          </Empty.Header>
        </Empty.Root>
      {/each}
    {/if}
  </div>
{/if}

<div class="p-4">
  <ButtonGroup.Root class="w-full gap-1">
    <Dialog.Root
      bind:open={addExerciseDialogOpen}
      onOpenChange={(open) => !open && resetNewExercise()}
    >
      <Dialog.Trigger class="flex-1">
        <Button class="w-full" variant="outline" disabled={!!model?.isActionInProgress}>
          <Plus /> Create exercise
        </Button>
      </Dialog.Trigger>
      <Dialog.Content
        class="flex max-h-[95dvh] flex-col"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <Dialog.Header>
          <Dialog.Title>Create a new exercise</Dialog.Title>
          <Dialog.Description>Add an exercise to this exercise type.</Dialog.Description>
        </Dialog.Header>
        {#if isCardioRoute}
          <div class="grid gap-4 py-2">
            <div class="flex flex-col gap-2">
              <Label for="cardio-exercise-name">Name</Label>
              <Input id="cardio-exercise-name" bind:value={newCardioExerciseName} />
            </div>
          </div>
        {:else}
          <AddEditExercise
            bind:formData={newExercise}
            allGyms={model?.gyms ?? []}
            selectedGymIds={newExerciseGymIds}
            onGymToggle={toggleNewExerciseGym}
          />
        {/if}
        <Dialog.Footer>
          <Button
            class="w-full"
            onclick={createExercise}
            disabled={(isCardioRoute ? newCardioExerciseName.trim() === '' : newExercise.name.trim() === '') ||
              !!model?.isActionInProgress}
          >
            {#if model?.isExerciseCreating}
              <Spinner class="mr-2" />
            {/if}
            Create
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
    <Dialog.Root bind:open={editDialogOpen}>
      <Dialog.Trigger class="flex-1" onclick={openEditDialog}>
        <Button class="w-full" variant="outline" disabled={!!model?.isActionInProgress}>
          <Pencil /> Edit
        </Button>
      </Dialog.Trigger>
      <Dialog.Content onOpenAutoFocus={(e) => e.preventDefault()}>
        <Dialog.Header>
          <Dialog.Title>Edit exercise type</Dialog.Title>
          <Dialog.Description>Change the exercise type name.</Dialog.Description>
        </Dialog.Header>
        {#if isCardioRoute}
          <AddEditCardioExerciseType bind:formData={editedCardioExerciseType} />
        {:else}
          <AddEditExerciseType bind:formData={editedExerciseType} />
        {/if}
        <Dialog.Footer>
          <Button
            class="w-full"
            onclick={updateExerciseType}
            disabled={(isCardioRoute
              ? editedCardioExerciseType.name.trim() === '' ||
                !editedCardioExerciseType.targetDurationMin ||
                editedCardioExerciseType.targetDurationMin <= 0
              : editedExerciseType.name.trim() === '') || !!model?.isActionInProgress}
          >
            {#if model?.isExerciseTypeSaving}
              <Spinner class="mr-2" />
            {/if}
            {isCardioRoute ? 'Save cardio exercise type' : 'Save'}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
    <AlertDialog.Root>
      <AlertDialog.Trigger>
        <Button variant="outline" size="icon" disabled={!!model?.isActionInProgress}>
          <Trash2 />
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Header>
          <AlertDialog.Title>Delete exercise type?</AlertDialog.Title>
          <AlertDialog.Description>
            This will permanently delete this exercise type and all its exercises.
          </AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
          <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
          <AlertDialog.Action onclick={deleteExerciseType}>
              {#if model?.isExerciseTypeDeleting}
              <Spinner class="mr-2" />
            {/if}
            Delete
          </AlertDialog.Action>
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog.Root>
  </ButtonGroup.Root>
</div>
