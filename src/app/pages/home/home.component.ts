import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NnsCardComponent, NnsEyebrowComponent, NnsGridComponent } from '@cicco94/nextnstream-ui';
import { PRODUCTS } from './products';
import { ProductShowcaseComponent } from './product-showcase/product-showcase.component';
import { FlowDiagramComponent } from './flow-diagram/flow-diagram.component';
import { AgentDiagramComponent } from './agent-diagram/agent-diagram.component';

@Component({
  selector: 'nns-home',
  imports: [RouterLink, ProductShowcaseComponent, FlowDiagramComponent, AgentDiagramComponent, NnsGridComponent, NnsCardComponent, NnsEyebrowComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  readonly products = PRODUCTS;
}
