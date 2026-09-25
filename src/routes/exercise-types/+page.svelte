<script lang="ts">
  import { getContext } from 'svelte';
  import { Plus, PersonStanding, HeartPulse } from 'lucide-svelte';
  import { PAGE_CHROME_KEY } from '$lib/context';
  import { getCardioModel } from '$lib/models/cardio.svelte';
  import { ExerciseTypeListModel } from '$lib/models/exercise-type-list.svelte';
  import type { PageChromeModel } from '$lib/models/page-chrome.svelte';

  import * as Dialog from '$lib/components/ui/dialog/index.js';
  import * as Alert from '$lib/components/ui/alert/index.js';
  import * as Empty from '$lib/components/ui/empty/index.js';
  import { Spinner } from '$lib/components/ui/spinner/index.js';
  import Skeleton from '$lib/components/ui/skeleton/skeleton.svelte';
  import Separator from '$lib/components/ui/separator/separator.svelte';
  import * as ButtonGroup from '$lib/components/ui/button-group/index.js';

  import Button from '$lib/components/ui/button/button.svelte';
  import AddEditExerciseType from '$lib/components/AddEditExerciseType.svelte';
  import AddEditCardioExerciseType from '$lib/components/AddEditCardioExerciseType.svelte';
  import ExerciseTypeCard from '$lib/components/ExerciseTypeCard.svelte';

  const chrome = getContext<PageChromeModel>(PAGE_CHROME_KEY);

  const model = new ExerciseTypeListModel();
  const cardioModel = getCardioModel();

  let dialogOpen = $state(false);
  let cardioDialogOpen = $state(false);
  let newExerciseType = $state({
    name: '',
    targetRepRangeMin: null as number | null,
    targetRepRangeMax: null as number | null,
    targetRepsInReserve: null as number | null
  });
  let newCardioExerciseType = $state({
    name: '',
    targetDurationMin: null as number | null
  });

  chrome.setBreadcrumbItems([{ label: 'Exercise Types', href: '/exercise-types' }]);

  let allExerciseTypes = $derived([
    ...cardioModel.listExerciseTypes().map((exerciseType) => ({
      id: exerciseType.id,
      name: exerciseType.name,
      exerciseCount: exerciseType.exercises.length,
      targetRepRange: null,
      targetRepsInReserve: null,
      category: exerciseType.category,
      targetDurationMin: exerciseType.targetDurationMin
    })),
    ...model.exerciseTypes
  ]);

  async function createExerciseType() {
    await model.createExerciseType({
      name: newExerciseType.name,
      targetRepRange: {
        min: newExerciseType.targetRepRangeMin,
        max: newExerciseType.targetRepRangeMax
      },
      targetRepsInReserve: newExerciseType.targetRepsInReserve
    });

    newExerciseType = {
      name: '',
      targetRepRangeMin: null,
      targetRepRangeMax: null,
      targetRepsInReserve: null
    };
    dialogOpen = false;
  }

  function createCardioExerciseType() {
    if (!newCardioExerciseType.targetDurationMin || newCardioExerciseType.targetDurationMin <= 0) return;

    cardioModel.createExerciseType({
      name: newCardioExerciseType.name.trim(),
      targetDurationMin: newCardioExerciseType.targetDurationMin
    });

    newCardioExerciseType = {
      name: '',
      targetDurationMin: null
    };
    cardioDialogOpen = false;
  }
</script>

{#if model.errorMessage}
  <div class="p-4">
    <Alert.Root variant="destructive">
      <Alert.Title>Error</Alert.Title>
      <Alert.Description>{model.errorMessage}</Alert.Description>
    </Alert.Root>
  </div>
{/if}

{#if model.isLoading}
  <div class="flex w-full flex-col gap-4 p-4">
    <Spinner class="mx-auto h-8 w-8" />
    {#each [0, 1, 2] as i (i)}
      <Skeleton class="h-[72px] w-full rounded-xl" />
    {/each}
  </div>
{:else}
  <div class="flex w-full flex-col gap-4 p-4">
    {#each allExerciseTypes as exerciseType (exerciseType.id)}
      <ExerciseTypeCard {exerciseType} />
    {:else}
      <Empty.Root>
        <Empty.Media>
          <PersonStanding class="size-10 text-muted-foreground" />
        </Empty.Media>
        <Empty.Header>
          <Empty.Title>No exercise types found</Empty.Title>
          <Empty.Description>You haven't created any exercise types yet.</Empty.Description>
        </Empty.Header>
      </Empty.Root>
    {/each}
  </div>
{/if}

<div class="p-4">
  <Separator />
</div>

<div class="p-4">
  <ButtonGroup.Root class="w-full gap-1">
    <Dialog.Root bind:open={dialogOpen}>
      <Dialog.Trigger class="flex-1">
        <Button class="w-full" variant="outline" disabled={model.isActionInProgress}>
          <Plus /> Create strength exercise type
        </Button>
      </Dialog.Trigger>
      <Dialog.Content onOpenAutoFocus={(e) => e.preventDefault()}>
        <Dialog.Header>
          <Dialog.Title>Create a new exercise type</Dialog.Title>
          <Dialog.Description>Enter a name for your new exercise type.</Dialog.Description>
        </Dialog.Header>
        <AddEditExerciseType bind:formData={newExerciseType} />
        <Dialog.Footer>
          <Button
            class="w-full"
            onclick={createExerciseType}
            disabled={newExerciseType.name.trim() === '' || model.isActionInProgress}
          >
            {#if model.isCreating}
              <Spinner class="mr-2" />
            {/if}
            Create
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>

    <Dialog.Root bind:open={cardioDialogOpen}>
      <Dialog.Trigger class="flex-1">
        <Button class="w-full" variant="outline">
          <HeartPulse /> Create cardio exercise type
        </Button>
      </Dialog.Trigger>
      <Dialog.Content onOpenAutoFocus={(e) => e.preventDefault()}>
        <Dialog.Header>
          <Dialog.Title>Create cardio exercise type</Dialog.Title>
          <Dialog.Description>Set up a cardio type with a target duration.</Dialog.Description>
        </Dialog.Header>
        <AddEditCardioExerciseType bind:formData={newCardioExerciseType} />
        <Dialog.Footer>
          <Button
            class="w-full"
            onclick={createCardioExerciseType}
            disabled={newCardioExerciseType.name.trim() === '' ||
              !newCardioExerciseType.targetDurationMin ||
              newCardioExerciseType.targetDurationMin <= 0}
          >
            Save cardio exercise type
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  </ButtonGroup.Root>
</div>
