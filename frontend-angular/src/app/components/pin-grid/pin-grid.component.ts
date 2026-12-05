import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pin } from '../../models/pin.model';
import { FavoritosService } from '../../services/favoritos.service';
import { PicsumService } from '../../services/picsum.service';

@Component({
  selector: 'app-pin-grid',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './pin-grid.component.html',
  styleUrl: './pin-grid.component.css',
})
export class PinGridComponent {
  readonly pins = input.required<Pin[]>();

  protected readonly picsumService = inject(PicsumService);
  protected readonly favoritosService = inject(FavoritosService);

  protected alternarFavorito(pin: Pin): void {
    this.favoritosService.alternarFavorito(pin);
  }
}
