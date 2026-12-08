export const heatWalk=[
 {id:'rack',title:'Read the service side',text:'At the rear, thin green fibers enter the switch, black power leads feed the servers, and paired hoses meet the coolant manifold.',rear:true,distance:4.15},
 {id:'server',title:'Withdraw the inference sled',text:'The cabinet door swings open and the server slides forward. Vents in its steel lid sit above the board.',lid:false},
 {id:'gpu',title:'Look under the lid',text:'Lift the cover. The copper cold plate sits over the accelerator, with memory packages beside it and the host CPU farther down the board.',distance:1.04},
 {id:'plate',title:'Separate the cold plate',text:'The gray thermal interface fills the 2 mm between the chip and copper in this model. In this exploded section the copper base and cover separate, revealing the channels that carry coolant.',plate:true,distance:.64},
 {id:'manifold',title:'Follow the return line',text:'Back in the installed rack, warmed coolant leaves the plate through the return fitting and enters the vertical header.',track:['plate','manifold'],distance:1.9},
 {id:'exchanger',title:'Cross the hall',text:'Follow the overhead return main to the cooling distribution unit. Heat crosses the exchanger plates into a separate facility loop.',track:['manifold','exchanger'],distance:4.7},
 {id:'rejection',title:'Release heat outdoors',text:'Facility coolant reaches the dry cooler. Air drawn through its finned coils carries the heat out of the campus.',track:['exchanger','rejection'],distance:6}
];
