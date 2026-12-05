import { Location } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, catchError, of, switchMap, tap } from 'rxjs';
import { Pin } from '../../models/pin.model';
import { FavoritosService } from '../../services/favoritos.service';
import { PicsumService } from '../../services/picsum.service';

@Component({
  selector: 'app-pin-detalle',
  standalone: true,
  templateUrl: './pin-detalle.component.html',
  styleUrl: './pin-detalle.component.css',
})
export class PinDetalleComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly picsumService = inject(PicsumService);
  protected readonly favoritosService = inject(FavoritosService);

  protected readonly pin = signal<Pin | null>(null);
  protected readonly cargando = signal<boolean>(true);
  protected readonly error = signal<string | null>(null);
  protected readonly idActual = signal<string>('');

  private readonly solicitud$ = new Subject<string>();

  ngOnInit(): void {
    this.solicitud$
      .pipe(
        tap((id) => {
          this.idActual.set(id);
          this.cargando.set(true);
          this.error.set(null);
          this.pin.set(null);
        }),
        switchMap((id) =>
          this.picsumService.obtenerDetallePin(id).pipe(
            catchError(() => {
              this.error.set(
                'No se pudo cargar la información del pin. Verifica tu conexión o el ID solicitado.'
              );
              return of(null);
            })
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((resultado) => {
        if (resultado) {
          this.pin.set(resultado);
        }
        this.cargando.set(false);
      });

    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const id = params.get('id');
        if (!id) {
          this.error.set('Identificador de pin no válido.');
          this.cargando.set(false);
          return;
        }
        this.solicitud$.next(id);
      });
  }

  protected volver(): void {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      this.location.back();
    } else {
      void this.router.navigate(['/']);
    }
  }

  protected reintentar(): void {
    const id = this.idActual();
    if (id) {
      this.solicitud$.next(id);
    }
  }

  protected alternarFavorito(pin: Pin): void {
    this.favoritosService.alternarFavorito(pin);
  }
}
