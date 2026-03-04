// change this to reference the dataset you chose to work with.
import { bikeShare as bike_share_data } from './data/bikeShare.js';
import { climateData as climate_data } from './data/climateData.js';
import { gameSales as game_sales_data } from './data/gameSales.js';

// --- DOM helpers ---
const x_axis_select = document.getElementById('monthSelect');
const y_axis_select = document.getElementById('hoodSelect');
const metric_select = document.getElementById('metricSelect');
const chart_type_select = document.getElementById('chartType');
const data_preview = document.getElementById('dataPreview');
const canvas = document.getElementById('chartCanvas');
const data_set_select = document.querySelector('#dataset-select');
const header = document.querySelector('h1');

const datasets = /** @type {const} */ ({
    'climate data': {
        name: 'Climate',
        dataset: climate_data,
        x_axis: 'month',
        y_axis: 'city',
        metrics: /** @type {Array<keyof typeof climate_data[number]>} */ (
            Object.keys(climate_data[0])
        ).filter(key => typeof climate_data[0][key] === 'number')
    },
    'game sales': {
        name: 'Game Sales',
        dataset: game_sales_data,
        x_axis: 'publisher',
        y_axis: 'title',
        metrics: /** @type {Array<keyof typeof game_sales_data[number]>} */ (
            Object.keys(game_sales_data[0])
        ).filter(key => typeof game_sales_data[0][key] === 'number')
    },
    'bike share': {
        name: 'BikeShare',
        dataset: bike_share_data,
        x_axis: 'month',
        y_axis: 'hood',
        metrics: /** @type {Array<keyof typeof bike_share_data[number]>} */ (
            Object.keys(bike_share_data[0])
        ).filter(key => typeof bike_share_data[0][key] === 'number')
    }
});

/**
 * @param {string} name
 */
function prettify(name) {
    return name
        .replace(/[a-z][A-Z]/g, m => m.split('').join(' '))
        .replace(/(^|\s)[a-z]/g, m => m.toUpperCase());
}

/** @type {(typeof datasets[keyof typeof datasets])} */
let current_dataset = datasets['bike share'];

data_set_select.addEventListener('input', () => {
    ({
        dataset: chart_data,
        x_axis,
        y_axis,
        metrics: line_metrics
    } = current_dataset = datasets[data_set_select.value]);
    header.textContent = `${current_dataset.name} Data Dashboard`;
    const x_axis_label = /** @type {HTMLLabelElement} */ (
        x_axis_select.previousElementSibling
    );
    x_axis_label.textContent = prettify(current_dataset.x_axis);
    x_axis_select.replaceChildren();
    const options = [];
    for (const entry of chart_data) {
        if (options.includes(entry[current_dataset.x_axis])) {
            continue;
        }
        x_axis_select.add(
            new Option(
                entry[current_dataset.x_axis],
                entry[current_dataset.x_axis]
            )
        );
        options.push(entry[current_dataset.x_axis]);
    }
    options.length = 0;
    const y_axis_label = /** @type {HTMLLabelElement} */ (
        y_axis_select.previousElementSibling
    );
    y_axis_label.textContent = prettify(current_dataset.y_axis);
    y_axis_select.replaceChildren();
    for (const entry of chart_data) {
        if (options.includes(entry[current_dataset.y_axis])) {
            continue;
        }
        y_axis_select.add(
            new Option(
                entry[current_dataset.y_axis],
                entry[current_dataset.y_axis]
            )
        );
        options.push(entry[current_dataset.y_axis]);
    }
    options.length = 0;
    metric_select.replaceChildren(
        ...current_dataset.metrics.map(
            metric => new Option(prettify(metric), metric)
        )
    );
    data_preview.innerHTML = syntax_highlight(chart_data.slice(0, 6));
});

let {
    dataset: chart_data,
    x_axis,
    y_axis,
    metrics: line_metrics
} = datasets['bike share'];

let current_chart = null;

// --- Populate dropdowns from data ---
const x_data = [...new Set(chart_data.map(r => r[x_axis]))];
const y_data = [...new Set(chart_data.map(r => r[y_axis]))];

x_data.forEach(m => x_axis_select.add(new Option(m, m)));
y_data.forEach(h => y_axis_select.add(new Option(h, h)));

x_axis_select.value = x_data[0];
y_axis_select.value = y_data[0];

/**
 * @param {string} data
 */
function escape(data) {
    return data.replace(/[<>"&]/g, m =>
        m === '<' ? '&lt;' : m === '>' ? '&gt;' : m === '"' ? '&quot;' : '&amp;'
    );
}

/**
 * @param {object} json
 */
function syntax_highlight(json) {
    if (Array.isArray(json)) {
        return `<span style="color: #cc99ee">[</span><br />  ${json
            .map(syntax_highlight)
            .join(',<br />')
            .split('<br />')
            .join('<br />  ')}<br /><span style="color: #cc99ee">]</span>`;
    }
    if (typeof json !== 'object' || json === null) {
        if (json === null) {
            return `<b style="color: blue">null</b>`;
        }
        if (typeof json === 'number') {
            return `<span style="color: #aaffaa">${JSON.stringify(
                json
            )}</span>`;
        }
        if (typeof json === 'string') {
            return `<b style="color: #cc8833">${escape(
                JSON.stringify(json)
            )}</b>`;
        }
        return escape(JSON.stringify(json));
    }
    return `<span style="color: #99ccff">{</span><br />  ${Object.entries(json)
        .map(([key, value]) => {
            return `<b style="color: #cc8833">${escape(
                JSON.stringify(key)
            )}</b>: ${syntax_highlight(value)}`;
        })
        .join(',<br />  ')}</br>  <span style="color: #99ccff">}</span>`;
}

// Preview first 6 rows
data_preview.innerHTML = syntax_highlight(chart_data.slice(0, 6));

const animation_config = {
    resize: {
        properties: ['x', 'y', 'width', 'height'],
        duration: 400,
        easing: 'linear',
        loop: context => context.active
    }
};

/**
 * @template A, B
 * @param {A} prev
 * @param {B} curr
 * @returns {asserts prev is A & B}
 */
function diff_and_patch(prev, curr) {
    if (Array.isArray(prev) && Array.isArray(curr)) {
        for (let i = 0; i < curr.length; i++) {
            if (
                !Reflect.has(prev, i) ||
                typeof curr[i] !== 'object' ||
                curr[i] === null ||
                typeof prev[i] !== 'object' ||
                prev[i] === null
            ) {
                prev[i] = curr[i];
            } else {
                diff_and_patch(prev[i], curr[i]);
            }
        }
        if (prev.length !== curr.length) {
            prev.length = curr.length;
        }
        return;
    }
    console.log(prev, curr);
    for (const key of Object.keys(curr)) {
        console.log(key, prev[key], curr[key]);
        if (prev[key] !== curr[key]) {
            if (
                !Reflect.has(prev, key) ||
                typeof curr[key] !== 'object' ||
                curr[key] === null ||
                typeof prev[key] !== 'object' ||
                prev[key] === null
            ) {
                prev[key] = curr[key];
            } else {
                diff_and_patch(prev[key], curr[key]);
            }
        }
    }
    for (const key of Object.keys(prev)) {
        if (!Reflect.has(curr, key)) {
            delete prev[key];
        }
    }
}

function render() {
    const chart_type = chart_type_select.value;
    const x_axis = x_axis_select.value;
    const y_axis = y_axis_select.value;
    const metric = metric_select.value;

    // Build chart config based on type
    const config = build_config(chart_type, { x_axis, y_axis, metric });
    console.log(config, current_chart);
    if (current_chart === null || current_chart.config.type !== config.type) {
        // Destroy old chart if it exists (common Chart.js gotcha)
        if (current_chart) current_chart.destroy();

        current_chart = new Chart(canvas, config);
        return;
    }
    diff_and_patch(current_chart.options, config.options);
    diff_and_patch(current_chart.data, config.data);
    console.log(current_chart);
    current_chart.update('resize');
    // current_chart = new Chart(canvas, config);
}

document.body.addEventListener('input', render);
render();

// --- Students: you’ll edit / extend these functions ---
/**
 * @param {'bar' | 'line' | 'scatter' | 'doughnut' | 'radar'} type
 */
function build_config(type, { x_axis, y_axis, metric }) {
    switch (type) {
        case 'bar': {
            return bar_by_neighborhood(x_axis, metric);
        }
        case 'line': {
            return line_over_time(
                y_axis,
                line_metrics.slice(
                    line_metrics.indexOf(metric_select.value),
                    line_metrics.indexOf(metric_select.value) + 2
                )
            );
        }
        case 'scatter': {
            return scatter_trips_vs_temp(y_axis);
        }
        case 'doughnut': {
            return doughnut_member_vs_casual(x_axis, y_axis);
        }
        case 'radar': {
            return radar_compare_neighborhoods(x_axis);
        }
    }
}

// Task A: BAR — compare neighborhoods for a given month
function bar_by_neighborhood(month, metric) {
    const rows = chart_data.filter(r => r[x_axis] === month);

    const labels = rows.map(r => r[y_axis]);
    const values = rows.map(r => r[metric]);

    return {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: `${prettify(metric)} in ${month}`,
                    data: values
                }
            ]
        },
        options: {
            animation: true,
            transitions: animation_config,
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: `Neighborhood comparison (${month})`
                }
            },
            scales: {
                y: { title: { display: true, text: metric } },
                x: { title: { display: true, text: 'Neighborhood' } }
            }
        }
    };
}

// Task B: LINE — trend over time for one neighborhood (2 datasets)
function line_over_time(hood, metrics) {
    const rows = chart_data.filter(r => r[y_axis] === hood);

    const labels = rows.map(r => r[x_axis]);

    const datasets = metrics.map(m => ({
        label: prettify(m),
        data: rows.map(r => r[m])
    }));

    return {
        type: 'line',
        data: { labels, datasets },
        options: {
            animation: true,
            transitions: animation_config,
            responsive: true,
            plugins: {
                title: { display: true, text: `Trends over time: ${hood}` }
            },
            scales: {
                y: { title: { display: true, text: 'Value' } },
                x: { title: { display: true, text: 'Month' } }
            }
        }
    };
}

// SCATTER — relationship between temperature and trips
function scatter_trips_vs_temp(hood) {
    const rows = chart_data.filter(r => r[y_axis] === hood);

    const metric = current_dataset.metrics
        .filter(metric => metric_select.value !== metric)
        .at(-2);

    const points = rows.map(r => ({ x: r[metric], y: r[metric_select.value] }));

    return {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: `${prettify(metric_select.value)} vs ${prettify(
                        metric
                    )} (${hood})`,
                    data: points
                }
            ]
        },
        options: {
            animation: true,
            transitions: animation_config,
            plugins: {
                title: {
                    display: true,
                    text: `Does ${prettify(metric)} affect ${prettify(
                        metric_select.value
                    )}? (${hood})`
                }
            },
            scales: {
                x: { title: { display: true, text: prettify(metric) } },
                y: {
                    title: {
                        display: true,
                        text: prettify(metric_select.value)
                    }
                }
            }
        }
    };
}

// DOUGHNUT — member vs casual share for one hood + month
function doughnut_member_vs_casual(month, hood) {
    const row = chart_data.find(r => r[x_axis] === month && r[y_axis] === hood);
    if (current_dataset.name === 'BikeShare') {
        return {
            type: 'doughnut',
            data: {
                labels: ['Members (%)', 'Casual (%)'],
                datasets: [
                    {
                        label: 'Rider mix',
                        data: [
                            (row.memberShare * 100) | 0,
                            100 - ((row.memberShare * 100) | 0)
                        ]
                    }
                ]
            },
            options: {
                animation: true,
                transitions: animation_config,
                plugins: {
                    title: {
                        display: true,
                        text: `Rider mix: ${hood} (${month})`
                    }
                }
            }
        };
    }

    /**
     * @template T, U
     * @param {Array<[T, U]>} entries
     * @returns {[T[], U[]]}
     */
    function split_entries(entries) {
        const res = [[], []];
        for (const [a, b] of entries) {
            res[0].push(a);
            res[1].push(b);
        }
        return res;
    }

    const [labels, data] = split_entries(
        current_dataset.name === 'Game Sales'
            ? current_dataset.dataset
                  .filter(({ publisher: m }) => m === month)
                  .map(({ region, [metric_select.value]: metric }) => [
                      region,
                      metric
                  ])
            : current_dataset.dataset
                  .filter(({ month: m }) => m === month)
                  .map(({ city, [metric_select.value]: metric }) => [
                      city,
                      metric
                  ])
    );

    return {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{ label: prettify(metric_select.value), data: data }]
        },
        options: {
            animation: true,
            transitions: animation_config,
            plugins: {
                title: {
                    display: true,
                    text: `${prettify(metric_select.value)}: ${hood} (${month})`
                }
            }
        }
    };
}

// RADAR — compare neighborhoods across multiple metrics for one month
function radar_compare_neighborhoods(month) {
    const rows = chart_data.filter(r => r[x_axis] === month);

    const metrics = current_dataset.metrics;
    const labels = metrics.map(label => prettify(label));

    const datasets = rows.map(r => ({
        label: r[y_axis],
        data: metrics.map(m => r[m])
    }));

    return {
        type: 'radar',
        data: { labels, datasets },
        options: {
            animation: true,
            transitions: animation_config,
            plugins: {
                title: {
                    display: true,
                    text: `Multi-metric comparison (${month})`
                }
            }
        }
    };
}
