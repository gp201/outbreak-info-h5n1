<template>
  <MultiSelectComponent
      :multiple="props.multiple"
      :options="gffFeatures"
      label="Select protein"
      placeholder="Select protein"
      :showButton="props.showButton"
      :modelValue="props.modelValue"
      @buttonClick="gffFeatureSelectedButtonClick"
      @update:modelValue="updateModelValue"
  />
</template>

<script setup>
import { MultiSelectComponent } from 'outbreakInfo';
import {onMounted, ref} from "vue";
import { getCattleGffFeatures, gffFeatureLabel } from "../services/apiHelpers.js";

const props = defineProps({
  multiple: { type: Boolean, default: false },
  showButton: { type: Boolean, default: false },
  modelValue: { type: [Array, Object], default: () => [] },
});

const emit = defineEmits(['gffFeatureSelectedButtonClick', 'update:modelValue']);
const gffFeatures = ref([]);

async function getAllGffFeatures(){
  try {
    return (await getCattleGffFeatures()).map(gffFeature => ({
      label: gffFeatureLabel(gffFeature),
      value: gffFeature
    }));
  } catch (error) {
    console.error(`Error fetching proteins`, error);
    return [];
  }
}

async function loadData() {
  gffFeatures.value = await getAllGffFeatures();
}

async function gffFeatureSelectedButtonClick(selectedGffFeature) {
  emit('gffFeatureSelectedButtonClick', selectedGffFeature);
}

async function updateModelValue(selectedGffFeature) {
  emit('update:modelValue', selectedGffFeature);
}


onMounted(loadData)

</script>



<style scoped>

</style>
