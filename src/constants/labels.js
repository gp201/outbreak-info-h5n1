// TODO: Generalize the storage of these labels
// Only the metrics listed here appear in the phenotype dropdown, so a metric the API adds stays hidden until it is
// given a label. The prefix is the segment the metric was measured on, HA or PB2 (see DMS_GFF_FEATURE).
export const phenotypeMetricLabels = {
    "sa26_usage_increase": "HA: Increase in a2,6 sialic acid usage",
    "sa26_usage_increase_new": "HA: Increase in a2,6 sialic acid usage (new)",
    "neugc_usage_increase": "HA: Increase in Neu5Gc usage",
    "entry_in_293t_cells": "HA: Entry in 293T cells",
    "entry_in_sa26_293t_cells": "HA: Entry in a2,6 sialic acid 293T cells",
    "entry_in_sa23_293t_cells": "HA: Entry in a2,3 sialic acid 293T cells",
    "entry_in_sa26_and_sa23_293t_cells": "HA: Entry in a2,6 and 2,3 sialic acid 293T cells",
    "entry_in_neuac": "HA: Entry in Neu5Ac",
    "entry_in_neugc": "HA: Entry in Neu5Gc",
    "mouse_sera_escape": "HA: Neutralization escape cause for mouse sera",
    "ferret_sera_escape": "HA: Neutralization escape cause for ferret sera",
    "stability": "HA: stability",
    "evescape_sigmoid": "HA: EVE",
    "mutdiffsel": "PB2: Mutational differential selection"
}

export const phenotypeMetricAxesLabels = {
    "entry_in_293t_cells": {
        minXLabel: "Impaired entry in 293T cells",
        maxXLabel: "Improved entry in 293T cells",
        showMinMaxXLabels: true,
    },
    "entry_in_sa26_293t_cells": {
        minXLabel: "Impaired entry in a2,6 sialic acid 293T cells",
        maxXLabel: "Improved entry in a2,6 sialic acid 293T cells",
        showMinMaxXLabels: true,
    },
    "entry_in_sa23_293t_cells": {
        minXLabel: "Impaired entry in a2,3 sialic acid 293T cells",
        maxXLabel: "Improved entry in a2,3 sialic acid 293T cells",
        showMinMaxXLabels: true,
    },
    "entry_in_sa26_and_sa23_293t_cells": {
        minXLabel: "Impaired entry in a2,6 and 2,3 sialic acid 293T cells",
        maxXLabel: "Improved entry in a2,6 and 2,3 sialic acid 293T cells",
        showMinMaxXLabels: true,
    },
    "entry_in_neuac": {
        minXLabel: "Impaired entry in Neu5Ac",
        maxXLabel: "Improved entry in Neu5Ac",
        showMinMaxXLabels: true,
    },
    "entry_in_neugc": {
        minXLabel: "Impaired entry in Neu5Gc",
        maxXLabel: "Improved entry in Neu5Gc",
        showMinMaxXLabels: true,
    },
    "sa26_usage_increase": {
        showMinMaxXLabels: false,
        xLabel: "Increase in a2,6 sialic acid usage"
    },
    "sa26_usage_increase_new": {
        showMinMaxXLabels: false,
        xLabel: "Increase in a2,6 sialic acid usage"
    },
    "neugc_usage_increase": {
        showMinMaxXLabels: false,
        xLabel: "Increase in Neu5Gc usage"
    },
    "stability": {
        showMinMaxXLabels: false,
        xLabel: "Increase in HA stability"
    },
    "mouse_sera_escape": {
        showMinMaxXLabels: false,
        xLabel: "Increase in neutralization escape for mouse sera"
    },
    "ferret_sera_escape": {
        showMinMaxXLabels: false,
        xLabel: "Increase in neutralization escape for ferret sera"
    },
    "evescape_sigmoid": {
        showMinMaxXLabels: false,
        xLabel: "Increase in predicted fitness"
    },
    "mutdiffsel": {
        showMinMaxXLabels: false,
        xLabel: "PB2 Mutational differential selection"
    }
}

export const defaultValues = {
    effectDetail: {
        label: "Increased virus binding to α2-6",
        value: "Increased virus binding to α2-6"
    },
    // Both Muninn servers have this metric; sa26_usage_increase_new is only on the live one.
    phenotypeScore: {
        label: "HA: Increase in a2,6 sialic acid usage",
        value: "sa26_usage_increase"
    }
}
