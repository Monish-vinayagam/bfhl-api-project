const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

app.post("/bfhl", (req, res) => {
    const data = req.body.data || [];

    const user_id = "yourname_ddmmyyyy";   // 🔴 CHANGE THIS
    const email_id = "yourmail@srmist.edu.in"; // 🔴 CHANGE THIS
    const college_roll_number = "YOURROLL"; // 🔴 CHANGE THIS

    const validEdges = [];
    const invalid_entries = [];
    const duplicate_edges = [];

    const seenEdges = new Set();
    const childParentMap = new Map();

    // ✅ VALIDATION
    data.forEach(raw => {
        if (!raw) {
            invalid_entries.push(raw);
            return;
        }

        const entry = raw.trim();

        if (!/^[A-Z]->[A-Z]$/.test(entry)) {
            invalid_entries.push(raw);
            return;
        }

        const [parent, child] = entry.split("->");

        if (parent === child) {
            invalid_entries.push(raw);
            return;
        }

        if (seenEdges.has(entry)) {
            if (!duplicate_edges.includes(entry)) {
                duplicate_edges.push(entry);
            }
            return;
        }

        if (childParentMap.has(child)) return;

        seenEdges.add(entry);
        childParentMap.set(child, parent);
        validEdges.push([parent, child]);
    });

    // ✅ BUILD GRAPH
    const graph = {};
    const allNodes = new Set();

    validEdges.forEach(([p, c]) => {
        if (!graph[p]) graph[p] = [];
        graph[p].push(c);
        allNodes.add(p);
        allNodes.add(c);
    });

    const visited = new Set();
    const hierarchies = [];

    function detectCycle(node, path) {
        if (path.has(node)) return true;
        path.add(node);

        for (let nei of graph[node] || []) {
            if (detectCycle(nei, path)) return true;
        }

        path.delete(node);
        return false;
    }

    function buildTree(node) {
        const obj = {};
        (graph[node] || []).forEach(child => {
            obj[child] = buildTree(child);
        });
        return obj;
    }

    function getDepth(node) {
        if (!graph[node]) return 1;
        let max = 0;
        graph[node].forEach(child => {
            max = Math.max(max, getDepth(child));
        });
        return max + 1;
    }

    const nodesArray = Array.from(allNodes);

    nodesArray.forEach(node => {
        if (visited.has(node)) return;

        const stack = [node];
        const component = new Set();

        while (stack.length) {
            const curr = stack.pop();
            if (component.has(curr)) continue;

            component.add(curr);

            (graph[curr] || []).forEach(n => stack.push(n));

            validEdges.forEach(([p, c]) => {
                if (c === curr) stack.push(p);
            });
        }

        component.forEach(n => visited.add(n));

        const compNodes = Array.from(component);

        const hasCycle = compNodes.some(n => detectCycle(n, new Set()));

        const children = new Set(validEdges.map(e => e[1]));
        const roots = compNodes.filter(n => !children.has(n));

        let root = roots.length ? roots.sort()[0] : compNodes.sort()[0];

        if (hasCycle) {
            hierarchies.push({
                root,
                tree: {},
                has_cycle: true
            });
        } else {
            hierarchies.push({
                root,
                tree: { [root]: buildTree(root) },
                depth: getDepth(root)
            });
        }
    });

    // ✅ SUMMARY
    let total_trees = 0;
    let total_cycles = 0;
    let maxDepth = 0;
    let largest_tree_root = "";

    hierarchies.forEach(h => {
        if (h.has_cycle) {
            total_cycles++;
        } else {
            total_trees++;
            if (
                h.depth > maxDepth ||
                (h.depth === maxDepth && h.root < largest_tree_root)
            ) {
                maxDepth = h.depth;
                largest_tree_root = h.root;
            }
        }
    });

    res.json({
        user_id,
        email_id,
        college_roll_number,
        hierarchies,
        invalid_entries,
        duplicate_edges,
        summary: {
            total_trees,
            total_cycles,
            largest_tree_root
        }
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});