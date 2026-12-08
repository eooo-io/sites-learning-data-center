# Data Center Observatory

Explore a fictional inference facility from the utility entrance down to a GPU package. The same 42 component records power the architectural cutaway, the searchable equipment inspector and a directional systems map. [Open the Observatory](https://datacenter.eoooio.chatgpt.site)

![Cutaway of the inference hall with an electrical yard to the west and a cooling plant to the east](docs/evidence/campus.png)

## When a rack goes dark

[Run the rack-outage capstone](https://datacenter.eoooio.chatgpt.site/#tour/outage/1). Interrupt a streaming response, advance the health check and follow the next prompt. Compare two warm copies in one rack with the same two copies spread across racks. The simulated gateway can queue a prompt while a spare loads an 8 GiB checkpoint, and a surviving warm worker serves four requests per second. Increase arrivals to overload it, then lower arrivals and watch the queue drain. Each run can be replayed independently.

The clock and workload are illustrative. The gateway and shared storage survive the rack loss. Each worker keeps its own generation state, and an explicit retry starts the original prompt again. The [optional GPU experiment](https://datacenter.eoooio.chatgpt.site/#tour/splitfail/1) contrasts a second replica with a second stage of the same model.

## Load a model and explore the optional branches

[Follow the model](https://datacenter.eoooio.chatgpt.site/#tour/model/1) from a saved checkpoint through the storage fabric, a host staging buffer and GPU memory. Inspect the SSD cutaway, copy the eight illustrative 1 GiB chunks, watch the runtime become ready, then send another request and compare the storage reads. The example uses one fixed checkpoint on a worker that stays online.

From the GPU stop on the data tour, [follow the computation](https://datacenter.eoooio.chatgpt.site/#tour/peer/1) through two groups of layers. Send an example activation over the on-board link to the second device. The four-number calculation illustrates the interface between stages.

At the outdoor cooler on the heat tour, [follow the control signal](https://datacenter.eoooio.chatgpt.site/#tour/feedback/1). Double the load and advance five seconds at a time. Compare return temperature, fan command and the temperature trace. The simplified feedback model assumes fixed ambient conditions, a lumped thermal mass and a 35 °C target.

## Follow the data and power

[Follow the data](https://datacenter.eoooio.chatgpt.site/#tour/signal/1) from the duplex fiber handoff to the GPU and back to the client. Step five opens a pluggable optical transceiver. Identify the ferrules, optical engine and contacts, then reassemble it before following the physical overhead bundle. The return leg reverses the route.

[Follow the power](https://datacenter.eoooio.chatgpt.site/#tour/supply/1) from the utility entrance to the board. Open the transformer, transfer section, UPS battery cabinet, standby engine and server power supply. On the battery-bridge step the active trace begins at the UPS. On standby it begins at the generator. Both the architectural view and the circuit map use the selected source. Internal layouts are simplified teaching sections.

![Exploded spine optic](docs/evidence/optic.png)
![UPS drawer and inverter cutaway](docs/evidence/battery.png)

## Follow the heat

[Enter the service-side rack](https://datacenter.eoooio.chatgpt.site/#tour/journey/1). Compare the optical jumpers, power leads and coolant fittings, then withdraw the sled, lift the lid and separate the cold plate. In the exploded cutaway the interface pad stays over the silicon while the copper base exposes its channels. Step forward to reinstall the hardware and follow the physical return route to the outdoor fan bank. Each stop can be paused, orbited or opened directly by URL.

![Service-side rack and utility connections](docs/evidence/detail-rear.png)
![Exploded cold plate, coolant channels and thermal interface](docs/evidence/detail-plate.png)

## First request to first token

1. Choose **One request** under **Guided explorations**. A prompt enters at the carrier fiber handoff. Step through the serving gateway and rack network.
2. Select **Process the prompt** to inspect the warm worker’s GPU. During this forward pass, attention builds the context cache. At **First token**, the serving software samples a token from the scores. Step onward to repeated decoding and the streamed response.
3. At the GPU, switch among **Data**, **Power** and **Heat**. Swap to **Systems map** for the same selected component. In the 3D view, orbit by dragging or using the arrow keys on the focused canvas, pinch/scroll to zoom and use two fingers or right drag to pan. Use the breadcrumbs or **Reset view** to return.
4. Predict what happens above four requests per second, then change arrivals in the queue experiment. **Backup power** and **Thermal response** offer additional guided investigations. Share a component or tour stop using its URL.

![Detailed inference rack](docs/evidence/rack.png)
![Extracted server with the GPU and its cold plate](docs/evidence/server.png)

## Run and verify

From the repository root, serve the buildless application with `python3 -m http.server 8000 --directory dist`. Open http://localhost:8000. With Node 18 or newer, run `npm test` to check identities, equipment hierarchy, selectable geometry, subsystem interfaces, routes, activity destinations and all eight queue settings. The site uses browser-native modules and bundles Three.js r160, OrbitControls and the Three.js MIT license.

| Source | Responsibility |
| --- | --- |
| `dist/systems/` | Five independent subsystem modules defining geometry, explanations, typed ports, directed links and activities |
| `dist/catalog.js` | Shared component graph and port-to-world coordinates |
| `dist/geometry.js` | Scene assembly, primitive factories, deferred detail allocation and removable shell/sled transforms |
| `dist/view.js`, `dist/project.js` | Three.js camera and ray selection, WebGL rendering, software depth-buffer rendering, directional traces |
| `dist/app.js` | Tour and hash navigation, inspector, graph-derived 2D map, queue controls, theme |
| `dist/systems/network.js` | Deterministic FIFO experiment with one warm worker |
| `docs/evidence/` | Reproducible inspection renders, integration counts and coordination log |

## Model boundaries and references

The dimensions and equipment are illustrative. This facility uses one normal electrical feed with UPS bridging and a standby branch, two separately modeled cooling loops, a separate air-cooled row and one modeled serving path through a leaf/spine fabric. Power meter and thermal lesson values describe independent examples. Extracting a sled is an exploded teaching view. The highlighted connections show its installed relationships.

The queue model starts empty, admits evenly spaced arrivals for ten seconds, and follows every arrival until service starts. Service takes 250 ms, with one worker and no continuous batching. Output measures waiting before service. At eight requests per second the 80 arrivals wait a mean of 4,937.5 ms.

- Rack inlet measurements, aisle containment and heat removal. [US DOE data center design guide](https://www.energy.gov/sites/default/files/2024-07/best-practice-guide-data-center-design.pdf)
- Facility distribution and backup power. [Uptime Institute facility case study](https://journal.uptimeinstitute.com/u-s-bank-upgrades-its-data-center-electrical-distribution/)
- Liquid cooling and equipment interfaces. [Open Compute Project cooling environments](https://www.opencompute.org/projects/cooling-environments/)
- Accelerator hardware and memory. [DGX system architecture example](https://docs.nvidia.com/dgx/dgxh100-user-guide/introduction-to-dgxh100.html)
- Context processing and generation. [TensorRT-LLM serving architecture](https://github.com/NVIDIA/TensorRT-LLM/blob/main/docs/source/features/disagg-serving.md)

The companion learning sites cover [how language models learn](https://llm.eoooio.chatgpt.site) and [what happens inside the transformer](https://transformer.eoooio.chatgpt.site). See the [coordination evidence](docs/evidence/coordination.md) for the five-agent experiment and verification boundaries.
