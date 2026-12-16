// Checks every architecture diagram against the rules in diagram-rules.ts.
// Usage: npm run check:diagrams   (Node 23.6+ runs the TypeScript directly)
import { checkDiagram } from "../components/portfolio/diagram-rules.ts";
import { diagramSpecs } from "../components/portfolio/diagram-specs.ts";

const problems = Object.entries(diagramSpecs).flatMap(([name, spec]) => checkDiagram(name, spec));
if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`ok: ${Object.keys(diagramSpecs).length} diagrams pass`);
