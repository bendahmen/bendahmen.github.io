// Turns plain Markdown output into the bd- design system's markup, without touching any text:
// - each <h2> section becomes a side-label `bd-section`
// - a paragraph holding only an image becomes a captioned `bd-figure` (caption = the image's alt text, as Quarto did)
// - tables are wrapped in `bd-table-wrap`; a <caption> moves below as a `bd-table__note`
// - h3/h4 get the heading classes
const el = (tagName, className, children = [], props = {}) => ({
  type: 'element', tagName, properties: { ...(className ? { className: className.split(' ') } : {}), ...props }, children,
});
const isWs = (n) => n.type === 'text' && !n.value.trim();

function figureFrom(img) {
  const alt = img.properties.alt || '';
  return el('figure', 'bd-figure', [
    el('div', 'bd-figure__frame', [img]),
    el('figcaption', 'bd-figure__caption', [el('span', 'bd-figure__label', [{ type: 'text', value: alt }])]),
  ]);
}

function transform(nodes) {
  return nodes.flatMap((n) => {
    if (n.type !== 'element') return [n];
    if (n.tagName === 'p') {
      const kids = n.children.filter((c) => !isWs(c));
      if (kids.length === 1 && kids[0].type === 'element' && kids[0].tagName === 'img') return [figureFrom(kids[0])];
    }
    if (n.tagName === 'table') {
      const capIdx = n.children.findIndex((c) => c.type === 'element' && c.tagName === 'caption');
      let note = [];
      if (capIdx >= 0) {
        note = [el('p', 'bd-table__note', n.children[capIdx].children)];
        n.children.splice(capIdx, 1);
      }
      n.properties.className = ['bd-table'];
      return [el('div', 'bd-table-wrap', [n]), ...note];
    }
    if (n.tagName === 'h3') n.properties.className = ['bd-h3'];
    if (n.tagName === 'h4') n.properties.className = ['bd-h4'];
    return [n];
  });
}

export default function rehypeBd() {
  return (tree) => {
    const out = [];
    let section = null;
    for (const n of transform(tree.children)) {
      if (n.type === 'element' && n.tagName === 'h2') {
        n.properties.className = ['bd-section__label'];
        section = el('section', 'bd-section', [n, el('div', 'bd-section__body')]);
        out.push(section);
      } else if (section) {
        section.children[1].children.push(n);
      } else {
        out.push(n);
      }
    }
    tree.children = out;
  };
}
