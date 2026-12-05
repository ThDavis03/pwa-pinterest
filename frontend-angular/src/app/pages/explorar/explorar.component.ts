import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PinGridComponent } from '../../components/pin-grid/pin-grid.component';
import { Pin } from '../../models/pin.model';
import { BusquedaService } from '../../services/busqueda.service';
import { PicsumService } from '../../services/picsum.service';

@Component({
  selector: 'app-explorar',
  standalone: true,
  imports: [PinGridComponent],
  templateUrl: './explorar.component.html',
  styleUrl: './explorar.component.css',
})
export class ExplorarComponent implements OnInit {
  private readonly picsumService = inject(PicsumService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly busquedaService = inject(BusquedaService);

  protected readonly limite = 30;
  protected readonly pines = signal<Pin[]>([]);
  protected readonly paginaActual = signal<number>(1);
  protected readonly cargandoInicial = signal<boolean>(false);
  protected readonly cargandoMas = signal<boolean>(false);
  protected readonly error = signal<string | null>(null);
  protected readonly hayMas = signal<boolean>(true);

  private paginaFallida = 1;

  protected readonly pinesFiltrados = computed(() => {
    const termino = this.busquedaService.termino().trim().toLowerCase();
    const lista = this.pines();
    if (!termino) {
      return lista;
    }
    return lista.filter((pin) => pin.author.toLowerCase().includes(termino));
  });

  ngOnInit(): void {
    this.cargarPagina(1, false);
  }

  protected cargarMas(): void {
    if (this.cargandoInicial() || this.cargandoMas() || !this.hayMas()) {
      return;
    }
    this.cargarPagina(this.paginaActual() + 1, true);
  }

  protected reintentar(): void {
    const agregar = this.pines().length > 0;
    this.cargarPagina(this.paginaFallida, agregar);
  }

  private cargarPagina(pagina: number, agregar: boolean): void {
    this.error.set(null);
    if (agregar) {
      this.cargandoMas.set(true);
    } else {
      this.cargandoInicial.set(true);
    }

    this.picsumService
      .obtenerPines(pagina, this.limite)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (nuevos) => {
          this.paginaActual.set(pagina);
          this.hayMas.set(nuevos.length === this.limite);

          if (agregar) {
            this.pines.update((actuales) => {
              const existentes = new Set(actuales.map((p) => p.id));
              const sinDuplicados = nuevos.filter((p) => !existentes.has(p.id));
              return [...actuales, ...sinDuplicados];
            });
          } else {
            this.pines.set(nuevos);
          }

          this.cargandoInicial.set(false);
          this.cargandoMas.set(false);
        },
        error: () => {
          this.paginaFallida = pagina;
          this.error.set(
            'No se pudieron cargar los pines. Verifica tu conexión e intenta de nuevo.'
          );
          this.cargandoInicial.set(false);
          this.cargandoMas.set(false);
        },
      });
  }
}
