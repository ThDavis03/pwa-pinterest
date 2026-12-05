import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PinGridComponent } from '../../components/pin-grid/pin-grid.component';
import { BusquedaService } from '../../services/busqueda.service';
import { FavoritosService } from '../../services/favoritos.service';

@Component({
  selector: 'app-mis-pines',
  standalone: true,
  imports: [RouterLink, PinGridComponent],
  templateUrl: './mis-pines.component.html',
  styleUrl: './mis-pines.component.css',
})
export class MisPinesComponent {
  protected readonly favoritosService = inject(FavoritosService);
  protected readonly busquedaService = inject(BusquedaService);

  protected readonly pinesFiltrados = computed(() => {
    const termino = this.busquedaService.termino().trim().toLowerCase();
    const guardados = this.favoritosService.favoritos();
    if (!termino) {
      return guardados;
    }
    return guardados.filter((pin) => pin.author.toLowerCase().includes(termino));
  });
}
