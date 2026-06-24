

// logic.js
function processData(data) {
  const seen = new Set();
  const invalidEntries = [];
  const duplicateEdges = [];
  const validEdges = [];

  // STEP 1: Validate and deduplicate
  for (let raw of data) {
    const entry = raw.trim();
    const regex = /^[A-Z]->[A-Z]$/;

    if (!regex.test(entry)) {
      invalidEntries.push(entry === raw ? entry : raw); // keep original
      continue;
    }

    const [parent, child] = entry.split('->');
    if (parent === child) {
      invalidEntries.push(entry);
      continue;
    }

    if (seen.has(entry)) {
      if (!duplicateEdges.includes(entry)) duplicateEdges.push(entry);
    } else {
      seen.add(entry);
      validEdges.push([parent, child]);
    }
  }

  // STEP 2: Build adjacency & parent tracking
  const children = {};   // parent -> [child]
  const parentOf = {};   // child -> parent (first parent wins)
  const allNodes = new Set();

  for (const [p, c] of validEdges) {
    allNodes.add(p);
    allNodes.add(c);

    if (!children[p]) children[p] = [];

    // Multi-parent rule: first parent wins, discard subsequent
    if (parentOf[c] !== undefined) continue;
    parentOf[c] = p;
    children[p].push(c);
  }

  // STEP 3: Find groups using Union-Find
  const parent = {};
  const find = (x) => {
    if (parent[x] === undefined) parent[x] = x;
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  };
  const union = (a, b) => { parent[find(a)] = find(b); };

  for (const [p, c] of validEdges) union(p, c);
  
  const groups = {};
  for (const node of allNodes) {
    const root = find(node);
    if (!groups[root]) groups[root] = new Set();
    groups[root].add(node);
  }

  // STEP 4: Process each group into a hierarchy
  const hierarchies = [];

  for (const groupNodes of Object.values(groups)) {
    // Find true root: node never appearing as a child
    const roots = [...groupNodes].filter(n => parentOf[n] === undefined);
    const hasCycle = hasCycleInGroup(groupNodes, children);
    
    let root;
    if (roots.length > 0) {
      root = roots.sort()[0]; // lexicographically first
    } else {
      root = [...groupNodes].sort()[0]; // pure cycle fallback
    }

    if (hasCycle) {
      hierarchies.push({ root, tree: {}, has_cycle: true });
    } else {
      const tree = buildTree(root, children);
      const depth = getDepth(root, children);
      hierarchies.push({ root, tree, depth });
    }
  }

  // Sort hierarchies by root for consistency
  hierarchies.sort((a, b) => a.root.localeCompare(b.root));

  // STEP 5: Summary
  const nonCyclic = hierarchies.filter(h => !h.has_cycle);
  let largestRoot = '';
  let maxDepth = -1;
  for (const h of nonCyclic) {
    if (h.depth > maxDepth || (h.depth === maxDepth && h.root < largestRoot)) {
      maxDepth = h.depth;
      largestRoot = h.root;
    }
  }

  return {
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary: {
      total_trees: nonCyclic.length,
      total_cycles: hierarchies.filter(h => h.has_cycle).length,
      largest_tree_root: largestRoot
    }
  };
}

function hasCycleInGroup(nodes, children) {
  const visited = new Set();
  const recStack = new Set();

  const dfs = (node) => {
    visited.add(node);
    recStack.add(node);
    for (const child of (children[node] || [])) {
      if (!visited.has(child) && dfs(child)) return true;
      if (recStack.has(child)) return true;
    }
    recStack.delete(node);
    return false;
  };

  for (const node of nodes) {
    if (!visited.has(node)) {
      if (dfs(node)) return true;
    }
  }
  return false;
}

function buildTree(node, children) {
  const obj = {};
  obj[node] = {};
  for (const child of (children[node] || [])) {
    Object.assign(obj[node], buildTree(child, children));
  }
  return obj;
}

function getDepth(node, children) {
  if (!(children[node]) || children[node].length === 0) return 1;
  return 1 + Math.max(...children[node].map(c => getDepth(c, children)));
}

module.exports = { processData };