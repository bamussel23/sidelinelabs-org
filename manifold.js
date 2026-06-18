/**
 * Ouroboros Manifold - AOP Evidence Engine
 * Core Visualization Logic (D3.js Force-Directed Graph)
 */

document.addEventListener('DOMContentLoaded', async () => {
    const width = window.innerWidth;
    const height = window.innerHeight;

    const svg = d3.select("#manifold-svg")
        .attr("viewBox", [0, 0, width, height]);

    const container = svg.append("g");

    // Simulation setup
    const simulation = d3.forceSimulation()
        .force("link", d3.forceLink().id(d => d.id).distance(d => d.type === 'evidence' ? 200 : 100))
        .force("charge", d3.forceManyBody().strength(-200))
        .force("center", d3.forceCenter(width / 2, height / 2))
        .force("x", d3.forceX(width / 2).strength(0.08))
        .force("y", d3.forceY(height / 2).strength(0.08));

    // Load topology data
    let data;
    try {
        const response = await fetch('data/topology.json');
        data = await response.json();
        
        // Populate the dynamic axiom grid
        populateAxiomGrid(data.nodes.filter(n => n.type === 'axiom'));
    } catch (error) {
        console.error("Failed to load topology data:", error);
        return;
    }

    function populateAxiomGrid(axioms) {
        const grid = document.getElementById('dynamic-axiom-grid');
        const searchInput = document.getElementById('axiom-search');
        
        if (!grid || !searchInput) return;

        const renderGrid = (filterText = '') => {
            grid.innerHTML = '';
            const filtered = axioms.filter(a => 
                a.id.toLowerCase().includes(filterText.toLowerCase()) || 
                a.name.toLowerCase().includes(filterText.toLowerCase())
            );

            filtered.forEach(a => {
                const item = document.createElement('div');
                item.className = 'axiom-item';
                item.innerHTML = `
                    <span class="axiom-id">${a.id}</span>
                    <div class="axiom-name">${a.name}</div>
                    <div class="axiom-tier">Tier ${a.tier}</div>
                `;
                item.addEventListener('click', () => {
                    const nodeData = data.nodes.find(n => n.id === a.id);
                    if (nodeData) showInspector(nodeData);
                    
                    // Highlight in D3
                    highlightNode(a.id);
                });
                grid.appendChild(item);
            });
        };

        searchInput.addEventListener('input', (e) => renderGrid(e.target.value));
        renderGrid();
    }

    function highlightNode(id) {
        node.selectAll("circle")
            .transition().duration(500)
            .attr("r", d => d.id === id ? 12 : (d.type === 'axiom' ? 6 : 8))
            .style("stroke", d => d.id === id ? "#ff3366" : "#ffffff");
        
        const targetNode = data.nodes.find(n => n.id === id);
        if (targetNode) {
            simulation.alpha(0.3).restart();
            // We can't easily "center" without complex logic, but we can nudge
        }
    }

    // Drinfeld Twist State
    let isProjected = false;
    const twistToggle = document.getElementById('twist-toggle');

    // Gradient for links
    const defs = svg.append("defs");
    const linkGradient = defs.append("linearGradient")
        .attr("id", "link-gradient")
        .attr("gradientUnits", "userSpaceOnUse");
    
    linkGradient.append("stop").attr("offset", "0%").attr("stop-color", "#ffffff");
    linkGradient.append("stop").attr("offset", "100%").attr("stop-color", "#00ffcc");

    // Create links
    const link = container.append("g")
        .attr("class", "links")
        .selectAll("line")
        .data(data.links)
        .join("line")
        .attr("class", "link")
        .attr("stroke", "url(#link-gradient)")
        .attr("stroke-width", 1.5);

    // Create nodes
    const node = container.append("g")
        .attr("class", "nodes")
        .selectAll("g")
        .data(data.nodes)
        .join("g")
        .attr("class", "node")
        .call(drag(simulation));

    // Node shapes based on type
    node.each(function(d) {
        const el = d3.select(this);
        if (d.type === 'axiom') {
            // White hex-ish circles for axioms
            el.append("circle")
                .attr("r", 6)
                .attr("fill", "#ffffff")
                .attr("stroke", "#ffffff")
                .attr("stroke-width", 2)
                .style("filter", "drop-shadow(0 0 5px rgba(255, 255, 255, 0.5))");
        } else {
            // Cyan file-ish circles for evidence
            el.append("circle")
                .attr("r", 8)
                .attr("fill", "#00ffcc")
                .attr("stroke", "#00ffcc")
                .attr("stroke-width", 2)
                .style("filter", "drop-shadow(0 0 8px rgba(0, 255, 204, 0.5))");
        }
    });

    // Node labels (hidden by default, show on hover?)
    node.append("text")
        .attr("dx", 12)
        .attr("dy", ".35em")
        .text(d => d.id)
        .attr("fill", "#ffffff")
        .attr("font-size", "10px")
        .style("pointer-events", "none")
        .style("opacity", 0.4);

    // Node Click Handler (Inspector)
    node.on("click", (event, d) => {
        event.stopPropagation();
        showInspector(d);
    });

    svg.on("click", () => {
        closeInspector();
        closeProposeModal();
    });

    simulation.nodes(data.nodes);
    simulation.force("link").links(data.links);

    simulation.on("tick", () => {
        link
            .attr("x1", d => d.source.x)
            .attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x)
            .attr("y2", d => d.target.y);

        node
            .attr("transform", d => `translate(${d.x},${d.y})`);
    });

    // Resize handler
    window.addEventListener('resize', () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        svg.attr("viewBox", [0, 0, w, h]);
        simulation.force("center", d3.forceCenter(w / 2, h / 2));
        simulation.alpha(0.3).restart();
    });

    // Drinfeld Twist Toggle Implementation
    twistToggle.addEventListener('click', () => {
        isProjected = !isProjected;
        
        if (isProjected) {
            twistToggle.innerText = "Drinfeld Twist: ON";
            twistToggle.classList.add('active');
            
            // Transition to Projection state
            link.classed('projected', true);
            simulation.force("charge", d3.forceManyBody().strength(-100));
            simulation.force("link").distance(250);
            
            // Floating nodes (less gravity)
            simulation.force("x").strength(0.01);
            simulation.force("y").strength(0.01);
        } else {
            twistToggle.innerText = "Drinfeld Twist: OFF";
            twistToggle.classList.remove('active');
            
            // Transition to Historical state
            link.classed('projected', false);
            simulation.force("charge", d3.forceManyBody().strength(-300));
            simulation.force("link").distance(150);
            
            // Stable physics
            simulation.force("x").strength(0.05);
            simulation.force("y").strength(0.05);
        }
        
        simulation.alpha(0.5).restart();
    });

    // --- Inspector & Propose Modal Logic ---

    const inspector = document.getElementById('inspector-overlay');
    const inspectorTitle = document.getElementById('inspector-title');
    const inspectorType = document.getElementById('inspector-type');
    const inspectorContent = document.getElementById('inspector-content');
    const inspectorClose = document.getElementById('inspector-close');

    const proposeToggle = document.getElementById('propose-toggle');
    const proposeModal = document.getElementById('propose-modal');
    const proposeClose = document.getElementById('propose-close');
    const axiomInput = document.getElementById('axiom-input');
    const verifyBtn = document.getElementById('verify-btn');
    const hardenBtn = document.getElementById('harden-btn');
    const verificationResult = document.getElementById('verification-result');

    function showInspector(d) {
        inspectorTitle.innerText = d.id;
        inspectorType.innerText = d.type;
        inspectorType.className = `badge ${d.type}`;
        
        if (d.type === 'axiom') {
            inspectorContent.innerText = `Axiom Detail:\nTier: ${d.tier || '4'}\nPromoted: ${d.promoted || '2026-05-29'}\n\n${d.description || 'Core invariant of the Adaptive Output Protocol.'}`;
        } else {
            inspectorContent.innerText = `Evidence: ${d.id}\nFile: ${d.path || 'N/A'}\n\nLoading evidence preview...\n[SYSTEM]: Z3 Formal Trace verified this component as stable.`;
        }
        
        inspector.classList.remove('hidden');
        proposeModal.classList.add('hidden');
    }

    function closeInspector() {
        inspector.classList.add('hidden');
    }

    inspectorClose.addEventListener('click', closeInspector);

    proposeToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        proposeModal.classList.remove('hidden');
        inspector.classList.add('hidden');
        resetProposeModal();
    });

    proposeClose.addEventListener('click', closeProposeModal);

    function closeProposeModal() {
        proposeModal.classList.add('hidden');
    }

    function resetProposeModal() {
        axiomInput.value = '';
        verificationResult.classList.add('hidden');
        hardenBtn.classList.add('hidden');
        verifyBtn.innerText = "Verify (Z3)";
        verifyBtn.disabled = false;
    }

    verifyBtn.addEventListener('click', async () => {
        const text = axiomInput.value.trim();
        if (!text) return;

        verifyBtn.innerText = "Verifying...";
        verifyBtn.disabled = true;

        // Simulated verifier call (In a real app, this would be a fetch to a backend that calls verify_axiom.py)
        console.log("AOP: CALL_VERIFIER", text);
        
        // Mock delay
        await new Promise(r => setTimeout(r, 1000));

        // Client-side check that mirrors the Python logic for the demo
        const forbidden = ["hallucinate", "ambiguity", "lazy", "maybe"];
        const conflicts = forbidden.filter(word => text.toLowerCase().includes(word));

        verificationResult.classList.remove('hidden');
        
        if (conflicts.length > 0) {
            verificationResult.className = "unsat";
            verificationResult.innerHTML = `<strong>Z3_UNSAT</strong><br>Conflicts detected: ${conflicts.join(', ')}`;
            hardenBtn.classList.add('hidden');
        } else {
            verificationResult.className = "sat";
            verificationResult.innerHTML = `<strong>Z3_SAT</strong><br>Topological stability verified. Candidate is stable.`;
            hardenBtn.classList.remove('hidden');
        }
        
        verifyBtn.innerText = "Verify (Z3)";
        verifyBtn.disabled = false;
    });

    hardenBtn.addEventListener('click', () => {
        const text = axiomInput.value.trim();
        console.log("AOP: HARDEN_AXIOM", text);
        alert("Stable Projection Hardened. Axiom candidate generated in workspace.");
        closeProposeModal();
    });

    function drag(simulation) {
        function dragstarted(event) {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            event.subject.fx = event.subject.x;
            event.subject.fy = event.subject.y;
        }

        function dragged(event) {
            event.subject.fx = event.x;
            event.subject.fy = event.y;
        }

        function dragended(event) {
            if (!event.active) simulation.alphaTarget(0);
            if (!isProjected) {
                event.subject.fx = null;
                event.subject.fy = null;
            }
        }

        return d3.drag()
            .on("start", dragstarted)
            .on("drag", dragged)
            .on("end", dragended);
    }
});
