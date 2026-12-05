import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { BusquedaService } from '../../services/busqueda.service';
import { FavoritosService } from '../../services/favoritos.service';
import { NotificacionesService } from '../../services/notificaciones.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent {
  protected readonly busquedaService = inject(BusquedaService);
  protected readonly favoritosService = inject(FavoritosService);
  protected readonly notificacionesService = inject(NotificacionesService);

  protected onBuscar(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.busquedaService.actualizar(input.value);
  }

  protected limpiarBusqueda(): void {
    this.busquedaService.limpiar();
  }

  protected activarNotificaciones(): void {
    void this.notificacionesService.activarNotificaciones();
  }

  protected enviarPinDelDia(): void {
    void this.notificacionesService.enviarPinDelDia();
  }
}
