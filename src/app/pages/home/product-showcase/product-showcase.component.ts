import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NnsButtonComponent, NnsCardComponent, NnsEyebrowComponent } from '@cicco94/nextnstream-ui';
import { Product } from '../products';

/** Preview of one product on the home page: what it does and the technology behind it. */
@Component({
  selector: 'nns-product-showcase',
  imports: [RouterLink, NnsCardComponent, NnsEyebrowComponent, NnsButtonComponent],
  templateUrl: './product-showcase.component.html',
  styleUrl: './product-showcase.component.css',
})
export class ProductShowcaseComponent {
  readonly product = input.required<Product>();
}
