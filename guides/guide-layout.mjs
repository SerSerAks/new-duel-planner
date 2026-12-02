export function create(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function catalogueTable(label, headers, rows, { rowHeaders = false } = {}) {
  const container = create('div', 'roadmap-scroll guide-table');
  container.tabIndex = 0;
  container.setAttribute('role', 'region');
  container.setAttribute('aria-label', label);
  const table = create('table', 'roadmap-table');
  table.createCaption().textContent = label;
  const head = table.createTHead().insertRow();
  for (const header of headers) {
    const cell = create('th', '', header);
    cell.scope = 'col';
    head.append(cell);
  }
  const body = table.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const [index, value] of values.entries()) {
      const cell = create(rowHeaders && index === 0 ? 'th' : 'td');
      if (cell.tagName === 'TH') cell.scope = 'row';
      row.append(cell);
      if (value?.route) {
        const link = create('a', '', value.text);
        link.href = '#/' + value.route;
        cell.append(link);
      } else {
        cell.textContent = value?.text ?? value;
      }
    }
  }
  container.append(table);
  return container;
}
