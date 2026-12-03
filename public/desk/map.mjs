// Each short address is a case asset identifier. Server controls change the
// paths' visual state while preserving the topology for incident comparison.
const palettes = {
  alert: { top: "#ffbc96", face: "#dc866a", side: "#af604f", line: "#ffdfbb" },
  sage: { top: "#cfe7aa", face: "#9dbb81", side: "#78966a", line: "#e7fad5" },
  cyan: { top: "#a3d7cf", face: "#6fa99f", side: "#56897e", line: "#d3f7e8" },
  slate: { top: "#9ebbbb", face: "#779995", side: "#5d7e7e", line: "#dae8db" },
};
const escape = value => String(value ?? "").replace(/[&<>"']/g, character =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]
);

function plate(x, y, size, color) {
  const depth = size / 2;
  return `<g transform="translate(${x} ${y})">
    <path d="M0 -${depth + 5} L${size + 10} 0 0 ${depth + 5} -${size + 10} 0Z" fill="${color}" fill-opacity=".055" stroke="${color}" stroke-opacity=".22"/>
    <path d="M0 -${depth} L${size} 0 0 ${depth} -${size} 0Z" fill="#243d39" stroke="${color}" stroke-opacity=".55"/>
  </g>`;
}
function rack(width, layers, p) {
  const depth = width * .48;
  const height = width * .26;
  const boxes = [];
  for (let index = 0; index < layers; index++) {
    const y = -index * (height + 2.2);
    boxes.push(`<g transform="translate(0 ${y})" stroke="#244039" stroke-width="1">
      <path fill="${p.side}" d="M-${width} 0 0 ${depth}v${height}l-${width} -${depth}z"/>
      <path fill="${p.face}" d="M0 ${depth} ${width} 0v${height}l-${width} ${depth}z"/>
      <path fill="${p.top}" d="M0 -${depth} ${width} 0 0 ${depth} -${width} 0z"/>
      <path d="M${width * .22} ${depth * .78 + height * .50}l${width * .52} -${depth * .52}" stroke="${p.line}" stroke-width="1.4"/>
      <path d="M-${width * .79} ${depth * .21 + height * .50}l${width * .13} ${depth * .13}m2.8 1.4 1.2 .6" stroke="${p.line}" stroke-linecap="round" stroke-width="1.8"/>
    </g>`);
  }
  return boxes.join("");
}
function keyDevice(p) {
  return `${rack(20, 1, p)}<g transform="translate(-1,-10)">
    <path d="m0 -22 13 6v10C13 2 7 8 0 11 -7 7 -13 2 -13 -6v-10Z" fill="${p.side}" stroke="#284238"/>
    <path d="m2 -22 13 6v10C15 2 9 8 2 11 -5 7 -11 2 -11 -6v-10Z" fill="${p.top}" stroke="#4e775a"/>
    <path d="m-4 -5 4 4 8 -9" fill="none" stroke="#48674d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}
function recordDevice(p) {
  return `${rack(20, 1, p)}
    <g transform="translate(0,-12)"><path d="m-10 -17 8 -4 14 7v25l-7 4-15-7z" fill="${p.side}" stroke="#34544b"/>
    <path d="m-10 -17 15 7v25l-15-7z" fill="${p.top}" stroke="#426650"/>
    <path d="m-7 -9 8 4m-8 1 8 4m-8 1 5 2.5" stroke="#67825e" stroke-width="1.5"/></g>`;
}
function vault(p) {
  return `<g transform="translate(0,-1)">
    <path d="M-19 -21v24c0 12 38 12 38 0v-24" fill="${p.face}" stroke="#354e4b"/>
    <ellipse cy="-21" rx="19" ry="8" fill="${p.top}" stroke="#354e4b"/>
    <path d="M-18.5 -12c1 10 36 10 37 0m-37 9c1 10 36 10 37 0" fill="none" stroke="${p.line}" opacity=".7"/>
    <path d="M12 -14v18" stroke="${p.side}" stroke-width="4" opacity=".55"/></g>`;
}
function asset(node, index, x, y, size, glyph, palette, labelY) {
  const fullID = String(node.id);
  const label = fullID.length > 22 ? fullID.slice(0, 20) + "…" : fullID;
  const width = Math.max(86, 13 + label.length * 7.7);
  return `<g class="sw-asset" data-node="${index}" tabindex="0" role="button" aria-label="Inspect ${escape(node.name)}">
    <title>${escape(node.name)} · ${escape(fullID)}</title>
    <rect x="${x - Math.max(size + 8, width / 2)}" y="${y - 56}" width="${Math.max(size * 2 + 16, width)}" height="${labelY - y + 72}" fill="transparent"/>
    ${plate(x, y + 8, size, palette.top)}
    <g transform="translate(${x} ${y})">${glyph}</g>
    <g transform="translate(${x} ${labelY})"><rect x="${-width / 2}" y="-11" width="${width}" height="22" rx="4" fill="#122b2b" stroke="${palette.top}" stroke-opacity=".45"/>
    <text text-anchor="middle" y="4.2" fill="${palette.line}" font-family="ui-monospace,Consolas,monospace" font-size="12.8">${escape(label)}</text></g>
  </g>`;
}
function path(d, color, dashed) {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.75" stroke-linejoin="round" ${dashed ? 'stroke-dasharray="5 5"' : ""}/>`;
}
export function topology(c) {
  const applied = new Set(c.applied);
  const center = applied.has("writes") ? palettes.cyan : palettes.alert;
  const replica = applied.has("replica") ? palettes.cyan : palettes.slate;
  const crossing = applied.has("segment") || applied.has("replica");
  return `<svg class="topology" style="width:100%;height:auto;display:block" viewBox="0 0 620 254" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Interactive infrastructure topology">
    <defs><pattern id="sw-iso-grid" width="48" height="24" patternUnits="userSpaceOnUse"><path d="m0 0 48 24M48 0 0 24" fill="none" stroke="#92b8ac" stroke-width=".65" opacity=".12"/></pattern>
    <radialGradient id="sw-map-glow"><stop stop-color="#486252" stop-opacity=".36"/><stop offset="1" stop-color="#162f2e" stop-opacity="0"/></radialGradient></defs>
    <style>.sw-asset{cursor:pointer}.sw-asset:hover,.sw-asset:focus-visible{filter:brightness(1.25)}.sw-asset:focus-visible{outline:1.5px solid #cce9aa;outline-offset:3px}</style>
    <rect width="620" height="254" fill="#172f2e"/><ellipse cx="308" cy="130" rx="290" ry="125" fill="url(#sw-map-glow)"/><rect width="620" height="254" fill="url(#sw-iso-grid)"/>
    ${path("M112 76 184 40 311 104", "#b4d695", false)}
    ${path("M314 117 417 65 447 80 498 55", "#b4d695", false)}
    ${path("M342 139 398 167 428 152 498 187", crossing ? "#87c9b5" : "#ed9d77", true)}
    ${path("M282 143 223 173 197 160 120 199", "#93adaa", true)}
    ${asset(c.nodes[1], 1, 112, 78, 29, keyDevice(palettes.sage), palettes.sage, 119)}
    ${asset(c.nodes[2], 2, 500, 72, 29, recordDevice(palettes.sage), palettes.sage, 113)}
    ${asset(c.nodes[0], 0, 311, 146, 47, rack(35, 3, center), center, 197)}
    ${asset(c.nodes[4], 4, 120, 195, 28, vault(palettes.slate), palettes.slate, 234)}
    ${asset(c.nodes[3], 3, 500, 191, 30, rack(22, 2, replica), replica, 231)}
  </svg>`;
}
