import { Component } from '@angular/core';

/**
 * Architecture of the leaderboard AI agent (score-agent), as in its README:
 * chat → score-agent (Spring AI) → score-manager REST API → MongoDB, with the model running on
 * Ollama locally and on the Anthropic API (Claude Haiku) in the cloud, memory in MongoDB Atlas
 * and metrics in Grafana Cloud.
 */
@Component({
  selector: 'nns-agent-diagram',
  templateUrl: './agent-diagram.component.html',
  styleUrl: './agent-diagram.component.css',
})
export class AgentDiagramComponent {}
