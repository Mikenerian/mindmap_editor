import { XMLParser, XMLBuilder } from 'fast-xml-parser';

/**
 * Parses OPML string into React Flow nodes and edges.
 */
export function parseOPML(opmlString) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_"
  });

  let jsonObj;
  try {
    jsonObj = parser.parse(opmlString);
  } catch (e) {
    console.error("Error parsing OPML:", e);
    return { nodes: [], edges: [] };
  }

  const nodes = [];
  const edges = [];
  let idCounter = 1;

  const processOutline = (outline, parentId, depth = 0, siblingIndex = 0, totalSiblings = 1) => {
    if (!outline) return;

    // fast-xml-parser returns single object if one child, array if multiple
    const children = Array.isArray(outline) ? outline : [outline];

    children.forEach((child, index) => {
      const id = child["@_id"] || `node_${idCounter++}`;
      const text = child["@_text"] || "Untitled Node";

      // Basic layout calculation if x/y are missing
      let x = child["@__x"] ? parseFloat(child["@__x"]) : (depth * 250);
      let y = child["@__y"] ? parseFloat(child["@__y"]) : (parentId ? siblingIndex * 100 + (index * 80) : 0);

      nodes.push({
        id,
        type: 'mindmapNode',
        position: { x, y },
        data: { label: text },
      });

      if (parentId) {
        edges.push({
          id: `e_${parentId}-${id}`,
          source: parentId,
          target: id,
          type: 'smoothstep',
          animated: false,
        });
      }

      if (child.outline) {
        processOutline(child.outline, id, depth + 1, index, children.length);
      }
    });
  };

  if (jsonObj?.opml?.body?.outline) {
    processOutline(jsonObj.opml.body.outline, null);
  } else {
    // Empty mindmap
    nodes.push({
      id: 'root',
      type: 'mindmapNode',
      position: { x: 250, y: 250 },
      data: { label: 'Root Node' }
    });
  }

  return { nodes, edges };
}

/**
 * Serializes React Flow nodes and edges back into OPML string.
 */
export function buildOPML(nodes, edges, title = "Mind Map") {
  // Build a tree from nodes and edges
  const rootNodes = nodes.filter(n => !edges.find(e => e.target === n.id));

  const buildTree = (nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return null;

    const childrenEdges = edges.filter(e => e.source === nodeId);
    const children = childrenEdges.map(e => buildTree(e.target)).filter(Boolean);

    const outlineObj = {
      "@_text": node.data.label,
      "@_id": node.id,
      "@__x": Math.round(node.position.x),
      "@__y": Math.round(node.position.y),
    };

    if (children.length > 0) {
      outlineObj.outline = children;
    }

    return outlineObj;
  };

  const outlines = rootNodes.map(root => buildTree(root.id)).filter(Boolean);

  const opmlObj = {
    opml: {
      "@_version": "2.0",
      head: {
        title: title
      },
      body: {
        outline: outlines
      }
    }
  };

  const builder = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    format: true,
  });

  return builder.build(opmlObj);
}
