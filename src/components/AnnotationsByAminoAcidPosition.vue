<template>
  <h5>Literature annotations by amino acid position</h5>
  <InfoComponent :embedded="true" class="mb-3">
    <span v-html="helpText.literatureSurveillance.literatureAnnotationsByAminoAcidPosition"></span>
  </InfoComponent>
  <div v-if="isLoading" class="loading">
    <LoadingSpinner />
  </div>
  <div v-else-if="error" class="error-message">
    {{ error }}
  </div>
  <div v-else-if="selectedEffectDetail && Object.keys(chartData).length === 0">
    No data for the selected filters.
  </div>
  <div class="row" v-else>
    <div v-for="(data, gff_feature) in chartData" :key="gff_feature" class="col-xl-6 col-lg-6 col-md-6 mb-6">
      <div class="card shadow-sm h-100 border-light bg-transparent">
        <div class="card-header border-light">
          <h4 class="card-title text-end fw-bold text-right mb-0">
            Segment: {{ gffFeatureLabel(gff_feature) }}
          </h4>
        </div>

        <!-- TODO: Fix if horizontal fix xkey and ykey in js-outbreak -->
        <div class="card-body bg-none p-4 d-flex justify-content-center">
          <BarChart
              :data="data"
              :horizontal="false"
              xKey="count"
              yKey="position_aa"
              xLabel="Amino acid position"
              yLabel="Count"
              barColor="Amino acid change"
              :height="500"
              :marginLeft="180"
              :barColor="outbreakInfoColorPalette.primary"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {ref, onMounted, watch} from 'vue';
import { LoadingSpinner, InfoComponent, outbreakInfoColorPalette, BarChart } from 'outbreakInfo';
import { api } from '../services/apiClient.js';
import { buildFilter, gffFeatureLabel, isCattleReference } from '../services/apiHelpers.js';
import helpText from "../helpInfo/helpInfoText.json";

const chartData = ref({});
const isLoading = ref(false);
const error = ref(null);

const props = defineProps({
  dataField: { type: String, default: "variants" },
  selectedHost: { type: Object, default: null },
  selectedIsolationSource: { type: Object, default: null },
  selectedLineage: { type: Object, default: null },
  selectedEffectDetail: { type: String, default: "" }
})

// Keeps the cattle-reference proteins only, so the DMS references don't add duplicate HA and PB2 panels.
function reformatAnnotationsByAminoAcidPosition(data) {
  return Object.fromEntries(
      Object.entries(data).filter(([gffFeature]) => isCattleReference(gffFeature)).map(([gffFeature, siteCounts]) => [
        gffFeature,
        siteCounts.map(
            d => ({
              ...d,
              "Amino acid change": d.ref_aa + " > " + d.alt_aa,
              position_aa: parseInt(d.position_aa)
            })
        )
      ])
  );
}

async function renderChart() {
  error.value = null;
  chartData.value = {};
  if (!props.selectedEffectDetail) return;

  isLoading.value = true;
  try {
    const filter = buildFilter([
      { field: "host", value: props.selectedHost.key },
      { field: "isolation_source", value: props.selectedIsolationSource.key },
      { field: "lineage_name", value: props.selectedLineage.key },
    ]);
    const byAminoAcidPosition = props.dataField === "variants"
        ? api.annotations.byVariantsAndAminoAcidPosition
        : api.annotations.byMutationsAndAminoAcidPosition;
    const resp = await byAminoAcidPosition({ effectDetail: props.selectedEffectDetail, filter });
    chartData.value = reformatAnnotationsByAminoAcidPosition(resp);
  } catch (err) {
    console.error('Error loading annotations by amino acid position:', err);
    error.value = 'Failed to load data. Please try again later.';
  } finally {
    isLoading.value = false;
  }
}

onMounted(renderChart);

watch(() => props.selectedHost, () => {
  renderChart();
}, { deep: true });

watch(() => props.selectedIsolationSource, () => {
  renderChart();
}, { deep: true });

watch(() => props.selectedLineage, () => {
  renderChart();
}, { deep: true });

watch(() => props.selectedEffectDetail, () => {
  renderChart();
}, { deep: true });

</script>

<style scoped>

</style>
