<template>
  <div class="container-fluid">
    <LineageMultiSelect :multiple="false" :showButton="false" v-model="selectedLineageObject" />
    <div v-if="isLoading" class="loading">
      <LoadingSpinner />
    </div>
    <div v-else-if="error">
      {{ error }}
    </div>
    <div v-else-if="Object.keys(chartData).length === 0">
      {{ selectedLineage ? "No data for this lineage." : "Select a lineage." }}
    </div>
    <div v-else>
      <div class="row">
        <div v-for="(data, gffFeature) in chartData" :key="gffFeature" class="col-xl-6 col-lg-6 col-md-6 mb-6">
          <div class="card shadow-sm h-100 border-light bg-transparent">
            <div class="card-header border-light">
              <h4 class="card-title text-end fw-bold text-right mb-0">
                <small class="text-muted">Segment: {{ parseGffFeature(gffFeature).segment }}</small>
                <br>
                <span>Protein: <a target="_blank" :href="`https://www.ncbi.nlm.nih.gov/protein/${encodeURIComponent(parseGffFeature(gffFeature).accession)}`">{{ parseGffFeature(gffFeature).accession }}</a></span>
              </h4>
            </div>

            <div class="card-body bg-none p-4 d-flex justify-content-center">
              <DumbbellChart
                  :data="data"
                  :width="800"
                  :height="800"
                  categoryKey="mut"
                  time1Key="variants_start_date"
                  time2Key="mutations_start_date"
                  time1Label="Variants"
                  time2Label="Mutations"
                  xLabel="Time"
                  yLabel="Mutations"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

</template>

<script setup>
import {ref, onMounted, watch, computed} from 'vue';
import { DumbbellChart, LoadingSpinner } from 'outbreakInfo';
import { api } from "../services/apiClient.js";
import { isCattleReference, isRealChange, parseGffFeature } from "../services/apiHelpers.js";
import LineageMultiSelect from "./LineageMultiSelect.vue";

const chartData = ref({});
const isLoading = ref(false);
const error = ref(null);
const selectedLineageObject = ref({
  label: 'B3.13',
  value: {
    lineage_name: "B3.13",
    lineage_system_name: "usda_genoflu"
  }
})
const selectedLineage = computed(() => {
  if (selectedLineageObject.value.value === null)
    return null;
  return selectedLineageObject.value.value;
});

// The changes a lineage carried as host-level variants before they became consensus mutations, keyed by GFF feature.
// Keeps the cattle-reference proteins only, so the DMS references don't add duplicate HA and PB2 panels.
async function getVariantMutationLag(lineage, lineageSystemName) {
  const data = await api.variants.mutationLag({ lineage, lineageSystemName });
  return Object.fromEntries(
      Object.entries(data)
          .filter(([gffFeature]) => isCattleReference(gffFeature))
          .map(([gffFeature, rows]) => [
            gffFeature,
            rows.filter(row => isRealChange(row.ref, row.alt)).map(row => ({
              ...row,
              variants_start_date: new Date(row.variants_start_date),
              mutations_start_date: new Date(row.mutations_start_date),
              lineage,
              mut: row.ref + row.pos + row.alt
            })).sort((a, b) => b.lag - a.lag)
          ])
          // B3.2's MP and NS carry only synonymous changes, and an empty panel is just a blank card.
          .filter(([, rows]) => rows.length > 0)
  );
}

async function renderCharts() {
  error.value = null;
  chartData.value = {};
  if(selectedLineage.value === null) {
    return;
  }
  isLoading.value = true;
  try{
    chartData.value = await getVariantMutationLag(selectedLineage.value.lineage_name, selectedLineage.value.lineage_system_name);
  } catch (err) {
    console.error('Error getting variant mutation lag:', err);
    error.value = "Failed to load data. Please try again later.";
  } finally {
    isLoading.value = false;
  }
}

onMounted(renderCharts);

watch(selectedLineage, () => {
  renderCharts();
}, {deep: true});
</script>

<style scoped>

</style>