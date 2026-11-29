export function create(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function catalogueTable(label, headers, rows) {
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
    for (const value of values) {
      const cell = row.insertCell();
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
