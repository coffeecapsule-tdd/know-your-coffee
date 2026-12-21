(() => {
  const origins = {
    Joyeux: [
      { name: "China (Yunnan)", coordinates: [102, 25] },
      { name: "Uganda", coordinates: [32, 1] }
    ],

    Colombia: [
      { name: "Colombia", coordinates: [-75, 5] }
    ],

    Stockholm: [
      { name: "Colombia", coordinates: [-74, 4] },
      { name: "India", coordinates: [76, 12] }
    ],

    Tokyo: [
      { name: "Ethiopia", coordinates: [39, 8] },
      { name: "Mexico", coordinates: [-102, 23] }
    ],

    Napoli: [
      { name: "Uganda", coordinates: [32, 1] },
      { name: "India", coordinates: [79, 22] }
    ],

   Ristretto: [
  { name: "Brazil", coordinates: [-52, -12] },
  { name: "Southern India", coordinates: [78, 13] },
  { name: "East Africa", coordinates: [36, 0] }
]
  };

  let worldPromise;
  let renderVersion = 0;

  async function loadWorld() {
    if (!worldPromise) {
      worldPromise = fetch(
        "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"
      )
        .then(response => {
          if (!response.ok) {
            throw new Error("Map data unavailable");
          }
          return response.json();
        })
        .catch(error => {
          worldPromise = null;
          throw error;
        });
    }

    return worldPromise;
  }

  window.showOriginGlobe = async function(className) {
    const host = document.getElementById("origin-globe");
    const points = origins[className];
    const version = ++renderVersion;

    if (!host) return;

    host.hidden = true;
    host.replaceChildren();

    if (!points || !window.d3 || !window.topojson) return;

    try {
      const world = await loadWorld();

      if (version !== renderVersion) return;

      const land = topojson.feature(world, world.objects.land);

      const center = d3.geoCentroid({
        type: "MultiPoint",
        coordinates: points.map(point => point.coordinates)
      });

      const projection = d3.geoOrthographic()
        .scale(130)
        .translate([160, 150])
        .clipAngle(90)
        .rotate([-center[0], -center[1], 0]);

      const path = d3.geoPath(projection);

      const svg = d3.select(host)
        .append("svg")
        .attr("viewBox", "0 0 320 300")
        .attr("class", "origin-globe-svg")
        .attr("role", "img")
        .attr("aria-label", "Rotatable globe showing coffee origins")
        .attr("tabindex", 0);

      svg.append("path")
        .datum({ type: "Sphere" })
        .attr("fill", "#f7f1e7")
        .attr("stroke", "#d9ccb7")
        .attr("d", path);

      const landPath = svg.append("path")
        .datum(land)
        .attr("fill", "#cdbb9e");

      const gridPath = svg.append("path")
        .datum(d3.geoGraticule10())
        .attr("fill", "none")
        .attr("stroke", "#886C43")
        .attr("stroke-opacity", 0)
        .attr("stroke-width", 0.6);

      const markers = svg.append("g")
        .selectAll("g")
        .data(points)
        .join("g");

      markers.append("circle")
        .attr("r", 5)
        .attr("fill", "#886C43")
        .attr("stroke", "#fffcf7")
        .attr("stroke-width", 2);

      markers.append("text")
        .text(point => point.name)
        .attr("dy", "-10")
        .attr("font-size", "11")
        .attr("font-weight", "600")
        .attr("fill", "#221e1b")
        .attr("stroke", "#fffcf7")
        .attr("stroke-width", 3)
        .attr("paint-order", "stroke");

      function draw() {
        landPath.attr("d", path);
        gridPath.attr("d", path);

        const visibleCenter = projection.invert([160, 150]);

        markers
          .attr("display", point =>
            d3.geoDistance(visibleCenter, point.coordinates)
              < Math.PI / 2 ? null : "none"
          )
          .attr("transform", point => {
            const position = projection(point.coordinates);
            return `translate(${position[0]},${position[1]})`;
          });

        markers.select("text")
          .attr("text-anchor", point =>
            projection(point.coordinates)[0] > 160 ? "end" : "start"
          )
          .attr("x", point =>
            projection(point.coordinates)[0] > 160 ? -7 : 7
          );
      }

      let drag = null;

      svg.on("pointerdown", function(event) {
        drag = {
          x: event.clientX,
          rotation: projection.rotate(),
          id: event.pointerId
        };

        this.setPointerCapture(event.pointerId);
      });

      svg.on("pointermove", function(event) {
        if (!drag || drag.id !== event.pointerId) return;

        const movement = event.clientX - drag.x;

        projection.rotate([
          drag.rotation[0] + movement * 0.7,
          drag.rotation[1],
          0
        ]);

        draw();
      });

      svg.on("pointerup pointercancel lostpointercapture", () => {
        drag = null;
      });

      svg.on("keydown", event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
          return;
        }

        event.preventDefault();

        const rotation = projection.rotate();

        projection.rotate([
          rotation[0] + (event.key === "ArrowRight" ? 15 : -15),
          rotation[1],
          0
        ]);

        draw();
      });

      draw();

      d3.select(host)
        .append("p")
        .attr("class", "globe-hint")
        .text("Swipe to rotate · Approximate origins");

      host.hidden = false;

    } catch (error) {
      console.warn("Origin globe unavailable:", error);

      if (version === renderVersion) {
        host.hidden = true;
      }
    }
  };
})();
