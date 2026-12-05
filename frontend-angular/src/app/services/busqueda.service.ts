import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class BusquedaService {
  private readonly terminoSignal = signal<string>('');

  readonly termino = this.terminoSignal.asReadonly();

  actualizar(valor: string): void {
    this.terminoSignal.set(valor);
  }

  limpiar(): void {
    this.terminoSignal.set('');
  }
}
